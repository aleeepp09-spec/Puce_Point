# Criterio 3 · Registro de la primera iteración ADD

> Convención de lectura: **[Hecho]** = comprobado en mis entregas anteriores (C1, C2, C1P2) o en el código del repositorio; **[Supuesto]** = pendiente de validar; **[Propuesta]** = decisión de diseño de esta iteración.

## Datos 

- **Proyecto:** Sistema de gestión de pedidos, filas y mesas del bar de la PUCE (PUCE-Point)
- **Integrante:** Lorena Alejandra Párraga Piguave 
- **Repositorio y rama/commit:** https://github.com/aleeepp09-spec/Puce_Point.git — commit: `02607443cc9ff299b8e6b3288c97816be86c78dc`
- **Fecha:** 2026-12-15
- **Iteración:** 1
- **Módulo o elemento seleccionado:** Caso de uso `ReservarMesa` (capa de aplicación) y su colaboración con `PostgresReservaRepository`, del cual se extrae el módulo **Reservas con Validación de Capacidad**

## 1. Propósito y alcance de esta iteración

Esta iteración atiende un problema de diseño concreto: **¿dónde y cómo se garantiza que una mesa nunca quede asignada a un grupo más grande que su capacidad?** Hoy la regla existe, pero está escrita dentro de casos de uso individuales, se evalúa con un dato leído fuera de la transacción de escritura y se informa con un error genérico. Además, el segundo camino por el que la regla puede violarse (la asignación presencial del empleado, CU-04) todavía no está implementado, y conviene diseñarlo para que nazca usando la misma regla.

- **Dentro de la iteración:** descomposición del caso de uso de reserva; política de capacidad; momento de lectura de la capacidad; contrato de error; forma de verificar el cumplimiento.
- **Fuera de la iteración:** verificación formal de reservas duplicadas por concurrencia (R-01 / QA-04), pedidos y cola, seguridad de roles (QA-06), unión de mesas para grupos muy grandes, e implementación del diseño (la consigna no exige implementar el módulo: el código actual se toma como línea base y solo se agrega una prueba que lo verifica).

## 2. Driver arquitectónico que guiará la iteración

- **ID y nombre del driver:** **R-02** — La cantidad de personas no puede superar la capacidad de la mesa. Operacionalizada por el escenario **QA-05 (Integridad)**.
- **Tipo:** Restricción de negocio (con escenario de calidad asociado de Integridad).
- **Fuente:** [Hecho] Documento de la parte 1 del proyecto; formalizada en el documento C1P2 (sección 1.1 y escenario QA-05). Interesados: estudiantes y personal del bar. Casos de uso afectados: CU-03 y CU-04.
- **Prioridad e importancia:** [Hecho] En el árbol de utilidad de C1P2, QA-05 tiene importancia de negocio 5, riesgo técnico 3 y B×R = 15, prioridad **Alta**. Una asignación que supera la capacidad genera conflictos directos entre grupos y con el personal.
- **Riesgo o incertidumbre:** [Supuesto S-03] Las capacidades reales de las mesas aún no se han levantado con observación directa. Riesgo técnico: que la regla se evalúe con una capacidad desactualizada, que se repita de forma inconsistente en distintos archivos o que un camino de entrada la omita.

### 2.1 Escenario de calidad asociado (QA-05)

| Parte | Descripción |
|---|---|
| Fuente del estímulo | Estudiante o personal del bar |
| Estímulo | Intenta reservar o asignar una mesa para más personas que su capacidad |
| Artefacto | Validación de reserva y datos de capacidad de mesas (módulo Reservas) |
| Entorno | Mesa con capacidad registrada; se introduce una cantidad superior a ella |
| Respuesta | El sistema impide confirmar la reserva y comunica que la cantidad supera la capacidad |
| Medida de respuesta | 100 % de 50 casos de prueba con cantidad superior a la capacidad son rechazados y la mesa conserva su estado anterior |

### 2.2 Regla / restricción

- **Regla:** para toda reserva o asignación, `cantidadPersonas ≤ capacidad(mesa)`, con `cantidadPersonas` entero ≥ 1 (el código actual ya exige entero mayor que cero).
- **Condiciones de cumplimiento:** (a) si `cantidadPersonas > capacidad`, la operación se rechaza y no cambia ningún dato; (b) si `cantidadPersonas = capacidad`, se acepta (caso límite); (c) la regla se aplica igual en CU-03 y, cuando exista, en CU-04.
- **Impacto arquitectónico:** obliga a decidir quién es dueño de la regla (ADR-001), con qué dato de capacidad y en qué momento se evalúa (ADR-002) y cómo se informa el rechazo (ADR-003).

### 2.3 ¿Por qué se toma este driver ahora?

R-02 es una restricción con importancia de negocio máxima (5), con una verificación determinista y barata. Su resolución define la **estructura del módulo de reservas** (política de dominio, momento de la lectura de capacidad, contrato de error), que es el esqueleto sobre el que se apoya R-01 / QA-04 (reservas duplicadas, B×R = 25, la prioridad más alta del árbol). El repositorio ya tiene un primer mecanismo para R-01 (bloqueo de la fila de la mesa y comprobación de solapamientos en una transacción); esta iteración reutiliza esa misma transacción para R-02, y QA-04 se formaliza y mide en la iteración 2. Es decir, no se descarta QA-04: se la atiende después, sobre un módulo ya delimitado.

## 3. Elemento que se va a descomponer

- **Elemento elegido:** el caso de uso `ReservarMesa` (`src/application/reservarMesa.js`) junto con `PostgresReservaRepository.crear` (`src/persistence/reservaRepository.js`).
- **Responsabilidad actual / situación inicial** [Hecho, verificado en el código del repositorio]:
  - `ReservarMesa.ejecutar` valida el formato, lee la mesa con `mesaRepository.obtenerPorId` **antes** de la transacción y compara `cantidadPersonas > mesa.capacidad`.
  - `ConsultarMesas.consultarDisponibilidad` repite una comparación equivalente (`mesa.capacidad < personas`) para filtrar mesas, es decir, la regla está en **dos lugares**.
  - `PostgresReservaRepository.crear` abre una transacción, bloquea la mesa con `SELECT id … FOR UPDATE`, comprueba solapamientos e inserta, pero **no vuelve a comprobar la capacidad**.
  - El rechazo se informa desde `mesaController` como HTTP 400 con `{ "error": "<mensaje>" }`, igual que cualquier otro error.
  - CU-04 (asignación presencial de mesas) no está implementado: `POST /mesas/reservas` solo admite el rol `estudiante`, `ReservaMesa.canal` está fijo en `"digital"`, aunque la base de datos ya admite el canal `"presencial"` y existe el rol `empleado`.
- **Motivo para seleccionarlo:** concentra el punto donde R-02 puede violarse (la escritura de la reserva) y es donde se descubre la regla duplicada y la lectura fuera de transacción.
- **Drivers asociados:** R-02 / QA-05 (principal); R-01 / QA-04 (comparte la transacción); CU-03 y CU-04 (casos de uso que lo usan).

## 4. Concepto de diseño seleccionado

- **Patrón, táctica o principio que proponen:** **Política de dominio única (Policy / Specification) que encapsula la invariante de negocio**, aplicada como táctica de *validación de reglas antes de modificar el estado*, junto con el principio de *ocultamiento de información* (el bloqueo y el SQL quedan dentro del repositorio).
- **Cómo responde al driver:** al existir un único elemento (`PoliticaCapacidad`) que decide si una cantidad cabe en una mesa, y al ejecutarlo dentro de la transacción que bloquea la mesa, ningún camino puede confirmar una reserva sin pasar por la regla y con la capacidad vigente. Como la política es una función pura, QA-05 se prueba con casos exhaustivos sin base de datos. Si la regla cambia, se cambia en un solo lugar.
- **Alternativa de diseño considerada:** mantener la comparación repetida en cada caso de uso o dejarla en la presentación (ADR-001); leer la capacidad fuera de la transacción o delegar la regla a la base de datos (ADR-002).
- **Compromiso o costo aceptado:** un archivo más y una indirección (el caso de uso entrega una función de validación al repositorio); las reservas de una misma mesa se procesan en serie por el bloqueo, lo cual ya ocurre hoy.

## 5. Diseño propuesto del módulo

- **Nombre del módulo:** Reservas con Validación de Capacidad
- **Responsabilidad principal:** Registrar reservas y asignaciones de mesas para un grupo, garantizando que la cantidad de personas no supere la capacidad de la mesa.
- **Qué no es responsabilidad del módulo:** autenticar usuarios o decidir permisos (`verificarToken`, `verificarRol`); gestionar pedidos y almuerzos; administrar el catálogo de mesas (a cargo del administrador); decidir la política de solapamiento de horarios (R-01, iteración 2); formatear datos para la interfaz.
- **Información o decisiones internas que oculta:** la consulta SQL, el bloqueo de fila y la transacción; el cálculo exacto de `cabe`; el formato de los errores internos.
- **Elementos internos:**

| Elemento interno | Capa y estado | Responsabilidad | Colabora con / depende de |
|---|---|---|---|
| `mesaController` (ruta `POST /mesas/reservas`) | presentation, existente | Verificar token y rol, llamar al caso de uso y traducir errores de dominio a respuestas HTTP | `ReservarMesa` |
| `ReservarMesa` | application, existente (modificación propuesta) | Validar el formato de la solicitud, construir la reserva y entregar al repositorio la función de validación de la mesa | `ReservaMesa`, `PoliticaCapacidad`, `PostgresReservaRepository` |
| `AsignarMesaPresencial` | application, **propuesto** (CU-04) | Registrar la asignación presencial del empleado con canal `"presencial"` usando la misma política | `PoliticaCapacidad`, `PostgresReservaRepository` |
| `ConsultarMesas` | application, existente (modificación propuesta) | Filtrar mesas disponibles usando `PoliticaCapacidad.cabe` en vez de una comparación propia | `PoliticaCapacidad`, repositorios |
| `PoliticaCapacidad` | domain, **propuesto** | Decidir si `cantidadPersonas` cabe en una capacidad: `verificar` (lanza error) y `cabe` (booleano); función pura | Ninguna |
| `ErrorCapacidadExcedida` | domain, **propuesto** | Representar el rechazo con `capacidad` y `solicitado` | Usado por la política y el controlador |
| `PostgresReservaRepository.crear` | persistence, existente (modificación propuesta) | Dentro de la transacción: bloquear la mesa, leer `capacidad` y `activa`, ejecutar la validación recibida, comprobar solapamientos e insertar | PostgreSQL (oculto) |
| `PostgresMesaRepository` | persistence, existente | Entregar datos de mesas para consultas | PostgreSQL (oculto) |

### 5.1 Interfaz y colaboración

- **Operaciones que expone:**
  - `ReservarMesa.ejecutar(datos)` — CU-03. Datos reales hoy: `mesaId`, `cantidadPersonas`, `fechaReserva`, `horaInicio`, `horaFin` y el nombre tomado del token.
  - `AsignarMesaPresencial.ejecutar(datos)` — CU-04 [Propuesta, aún no existe].
  - `PoliticaCapacidad.verificar(cantidadPersonas, capacidad)` y `PoliticaCapacidad.cabe(cantidadPersonas, capacidad)`.
  - `PostgresReservaRepository.crear(reserva, validarMesa)`, donde `validarMesa(mesa)` es la función que recibe `{ id, capacidad, activa }` y lanza un error si no se cumple la regla.
  - HTTP: `POST /mesas/reservas`.
- **Datos de entrada y salida:**
  - Entrada: identificador de mesa, cantidad de personas (entero), fecha y horario, nombre de quien reserva (datos de prueba, sin datos personales reales).
  - Salida exitosa: HTTP 201 con la reserva creada.
  - Salida de rechazo [Propuesta, ADR-003]: HTTP 422 con `codigo: "CAPACIDAD_EXCEDIDA"`, `capacidad`, `solicitado` y `mensaje` (más `error`, por compatibilidad con el frontend).
- **Dependencias permitidas:** `mesaController → ReservarMesa → {PoliticaCapacidad, PostgresReservaRepository}`; `PostgresReservaRepository → PostgreSQL`; `PoliticaCapacidad` no depende de nadie.
- **Dependencias que deben evitarse:** `PoliticaCapacidad` importando Express o `pg`; el controlador accediendo a la base de datos; cualquier archivo comparando `capacidad` fuera de la política; el frontend como único lugar de validación.
- **Flujo principal de colaboración:**
  1. El estudiante autenticado envía `POST /mesas/reservas` con mesa, cantidad y horario.
  2. `mesaController` verifica el token y el rol y llama a `ReservarMesa.ejecutar`.
  3. `ReservarMesa` valida el formato (mesa, cantidad entera ≥ 1, fecha y horas) y construye la `ReservaMesa`.
  4. `ReservarMesa` llama a `reservaRepository.crear(reserva, validarMesa)`, donde `validarMesa` ejecuta `PoliticaCapacidad.verificar` y comprueba que la mesa esté activa.
  5. El repositorio hace `BEGIN`, bloquea la mesa con `SELECT id, capacidad, activa … FOR UPDATE` y ejecuta `validarMesa`.
  6. Si no cabe: se lanza `ErrorCapacidadExcedida`, se hace `ROLLBACK`, no se inserta nada y el controlador responde 422.
  7. Si cabe: se comprueban solapamientos (lógica existente), se inserta la reserva, se hace `COMMIT` y se responde 201.

### 5.2 Representación

```text
mesaController ──► ReservarMesa ──► PoliticaCapacidad   (domain, sin dependencias externas)
                        │
                        └──► PostgresReservaRepository ──► PostgreSQL
ConsultarMesas ───► PoliticaCapacidad
AsignarMesaPresencial (propuesto) ──► PoliticaCapacidad, PostgresReservaRepository

Significado de la flecha: A ──► B  =  "A depende de B" (A importa o utiliza B).
```

## 6. Verificación del driver y refinamiento

- **¿Cómo comprobarían que el diseño responde al driver?** Con Vitest (`npm test`), que ya está configurado:
  - **Evidencia disponible hoy, sin cambiar el código existente:** `tests/capacidad.test.js` (archivo nuevo) ejecuta **50 casos** de QA-05 sobre `ReservarMesa`, con capacidades de 1 a 10 y excesos de 1 a 5 personas. Comprueba que cada caso se rechaza con el mensaje de capacidad y que **no se llama a `reservaRepository.crear`**, es decir, no se escribe nada y la mesa conserva su estado. También comprueba el caso límite (cantidad igual a la capacidad se acepta), cantidades no válidas, mesa inactiva y el filtro de capacidad de `ConsultarMesas`.
  - **Evidencia que se añadiría al implementar el diseño [Propuesta]:** pruebas unitarias de `PoliticaCapacidad`; una prueba con pool simulado en la que el `SELECT … FOR UPDATE` devuelve una capacidad menor que la solicitada y no se ejecuta ningún `INSERT` pero sí un `ROLLBACK` (ADR-002); una prueba con `supertest` del HTTP 422 (ADR-003); y una búsqueda (`grep`) que confirme que la comparación de capacidad aparece solo en `politicaCapacidad.js` y que `src/domain` no importa persistencia ni presentación.
- **Medida o evidencia esperada:** hoy, 50/50 rechazos sin escritura (100 %) y casos límite aceptados, con el resultado de `npm test` como evidencia. Tras implementar el diseño, además: 0 inserciones con la capacidad vigente y una sola ubicación de la regla.
- **Restricciones convertidas en reglas para el módulo:** (R1) toda creación de reserva o asignación pasa por `PoliticaCapacidad`; (R2) la capacidad se lee dentro de la misma transacción que escribe y con la fila bloqueada; (R3) un rechazo no escribe nada; (R4) el dominio no importa persistencia ni presentación; (R5) los rechazos usan el error tipificado.
- **Riesgos o preguntas abiertas:** capacidades reales de las mesas sin levantar (S-03); qué pasa con reservas ya confirmadas si el administrador reduce la capacidad de una mesa; grupos más grandes que cualquier mesa (fuera de alcance); si el empleado podrá autorizar excepciones.
- **Notas de coherencia detectadas en el repositorio:** (a) los títulos de las pruebas en `tests/pucePoint.test.js` usan una numeración anterior (la prueba de reservas duplicadas figura como QA-03 y la de capacidad como QA-04); según C1P2 corresponden a QA-04 y QA-05, y se corregirán al implementar el diseño; (b) `docs/openapi.yaml` describe `fechaInicio` y `fechaFin` en `ReservaRequest`, mientras que el código lee `fechaReserva`, `horaInicio` y `horaFin`; se alineará junto con la nueva respuesta 422.
- **¿Qué elemento requiere otra iteración y por qué?:** `PostgresReservaRepository.crear` y el control de solapamientos, para formalizar y medir **R-01 / QA-04** (100 ejecuciones concurrentes), y la implementación de CU-04.

## 7. Resumen de la iteración

El driver priorizado es la restricción R-02, operacionalizada por el escenario de Integridad QA-05, que exige rechazar el 100 % de las reservas cuya cantidad de personas supere la capacidad de la mesa. El elemento elegido fue el caso de uso `ReservarMesa` con su repositorio, porque hoy la regla está duplicada en `ReservarMesa` y `ConsultarMesas`, se evalúa fuera de la transacción de escritura y se informa con un error genérico. Como concepto de diseño se propone una política de dominio única, `PoliticaCapacidad`, ejecutada dentro de la transacción que bloquea la mesa, con un error tipificado para el rechazo. El módulo Reservas con Validación de Capacidad se compone de controlador, caso de uso, política, error de dominio y repositorio, con dependencias dirigidas hacia el dominio. La verificación disponible hoy son 50 casos de QA-05 con Vitest sobre el código existente; al implementar el diseño se añadirían pruebas de la política, de la transacción y del contrato de error. La siguiente iteración formalizará R-01 y CU-04.

## 8. Trazabilidad

| Driver (ID) | Decisión de diseño | Módulo / interfaz afectada | ADR que la registra | Evidencia de verificación |
|---|---|---|---|---|
| R-02 / QA-05 | Política de capacidad única en el dominio, usada por la reserva, la consulta de disponibilidad y el futuro caso presencial | `PoliticaCapacidad`, `ReservarMesa`, `ConsultarMesas` | [ADR-001](../adr/ADR-001-politica-capacidad-unica.md) | `tests/capacidad.test.js` (línea base, 50 casos); pruebas de la política al implementar |
| R-02 / QA-05 | Leer la capacidad dentro de la transacción de escritura con la fila de la mesa bloqueada | `PostgresReservaRepository.crear` | [ADR-002](../adr/ADR-002-capacidad-en-transaccion.md) | Al implementar: pool simulado con capacidad vigente menor; sin `INSERT`, con `ROLLBACK` |
| R-02 / QA-05 | Error de dominio tipificado (`CAPACIDAD_EXCEDIDA`, HTTP 422) | `mesaController`, contrato OpenAPI | [ADR-003](../adr/ADR-003-error-tipificado-capacidad.md) | Al implementar: prueba con `supertest` del formato de respuesta |
| R-01 / QA-04 (siguiente iteración) | Formalizar el control de concurrencia ya iniciado en el repositorio | `PostgresReservaRepository.crear` | Pendiente (ADR de la iteración 2) | 100 ejecuciones concurrentes |
