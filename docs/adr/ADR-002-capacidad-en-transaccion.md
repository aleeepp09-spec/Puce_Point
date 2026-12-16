## ADR-002: La capacidad de la mesa se lee y valida dentro de la transacción que bloquea la mesa y escribe la reserva

- **Estado:** aceptada
- **Fecha:** 15/12/2026
- **Responsables:** Lorena Alejandra Párraga Piguave
- **Iteración ADD relacionada:** [docs/add/iteracion-1.md](../add/iteracion-1.md)
- **Módulo(s) relacionado(s):** `PostgresReservaRepository.crear`, `ReservarMesa`, `PoliticaCapacidad`
- **Drivers relacionados:** R-02, QA-05 (con relación a R-01 / QA-04)

## 1. Contexto

### Problema que requiere una decisión

En el código actual, `ReservarMesa.ejecutar` lee la mesa con `mesaRepository.obtenerPorId` y compara la capacidad **antes** de llamar a `reservaRepository.crear`. Dentro de `crear`, la transacción bloquea la mesa (`SELECT id … FOR UPDATE`) pero ya no vuelve a mirar la capacidad. Entre la lectura y la inserción existe una ventana en la que la capacidad podría cambiar (por ejemplo, si el administrador edita la mesa) y la reserva se confirmaría con un dato desactualizado. Hay que decidir cuándo y dónde se obtiene la capacidad que se usa para decidir.

### Drivers y restricciones

- R-02 / QA-05: la mesa debe conservar su estado si se rechaza y no debe confirmarse una reserva con una capacidad desactualizada.
- R-01 / QA-04: el repositorio ya serializa las reservas de una mesa con `FOR UPDATE`; la decisión no debe duplicar ni contradecir ese mecanismo.
- Tecnología existente: PostgreSQL con el módulo `pg` y repositorios en `src/persistence` [Hecho].
- Las consultas de disponibilidad (QA-02) no deben verse afectadas.

### Consecuencia de no decidir

Se mantendría la posibilidad de aceptar una reserva con una capacidad leída antes de bloquear la mesa (condición de carrera entre lectura y escritura).

## 2. Alternativas consideradas

| Alternativa | Cómo funcionaría | Ventajas respecto a los drivers | Costos, riesgos o límites |
|---|---|---|---|
| A. Leer y validar fuera de la transacción (situación actual) | `ReservarMesa` consulta la mesa, compara y luego llama al repositorio | Simple y ya implementada | Ventana de carrera entre lectura y escritura; no garantiza QA-05 si cambia la capacidad |
| B. Leer `capacidad` y `activa` en el mismo `SELECT … FOR UPDATE` de la transacción y ejecutar allí la validación | `crear(reserva, validarMesa)` bloquea la mesa, lee sus datos, ejecuta `validarMesa` (que usa `PoliticaCapacidad`), comprueba solapamientos e inserta | La capacidad usada es la vigente al confirmar; reutiliza el bloqueo ya existente; un rechazo revierte sin cambios | El repositorio recibe una función del caso de uso; hay que ajustar pruebas existentes |
| C. Trigger o restricción en la base de datos que compare `cantidad_personas` con la capacidad de la mesa | La base rechaza la fila si supera la capacidad | Protege incluso frente a escritores externos | La regla de negocio queda oculta en la base; más difícil de probar y mantener; duplica la regla de ADR-001; el error requiere traducción |

## 3. Decisión

**Se decide:** adoptar la alternativa B. `PostgresReservaRepository.crear(reserva, validarMesa)` bloquea la mesa con `SELECT id, capacidad, activa FROM mesas WHERE id = $1 FOR UPDATE`, ejecuta `validarMesa(mesa)` dentro de la transacción y solo entonces comprueba solapamientos e inserta. `ReservarMesa` construye `validarMesa` a partir de `PoliticaCapacidad.verificar`. La validación previa del caso de uso puede conservarse como respuesta rápida, pero la definitiva es la de la transacción. La alternativa C queda como posible barrera adicional si aparecen escritores que no pasen por la aplicación.

**Justificación:** B elimina la ventana entre lectura y escritura sin agregar bloqueos nuevos, porque aprovecha el que ya existe. A no cumple la intención de QA-05 y C, aunque robusta, esconde la regla en la base y la duplica. Se acepta que el repositorio reciba una función de validación a cambio de mantener la regla en el dominio y el SQL oculto en la persistencia.

## 4. Consecuencias

### Positivas

- Validación con la capacidad vigente al confirmar (R-02).
- Rechazos sin escritura parcial: se hace `ROLLBACK` y la mesa conserva su estado (QA-05).
- Una sola transacción para R-02 y R-01, lo que simplifica la iteración 2.

### Costos o consecuencias negativas

- Mayor acoplamiento de contrato entre el caso de uso y el repositorio (la función `validarMesa`).
- Las pruebas existentes con pool simulado deben ajustarse para devolver `capacidad` y `activa` en el `SELECT … FOR UPDATE`.

### Riesgos y mitigaciones

| Riesgo | Mitigación / responsable |
|---|---|
| La transacción mantiene el bloqueo más tiempo del necesario | Mantenerla mínima (bloquear, validar, comprobar solapamientos, insertar), sin llamadas externas dentro de ella (autora) |
| Olvidar pasar `validarMesa` en un caso de uso nuevo | Hacer obligatorio el parámetro y probar el caso presencial con los mismos 50 casos (autora) |
| Reservas ya confirmadas que dejan de cumplir si el administrador reduce la capacidad | Registrado como pregunta abierta en la iteración; decisión futura |

## 5. Verificación y condiciones para revisar la decisión

- **Evidencia para comprobarla:** tras implementar la decisión, pruebas con pool simulado (como las de `tests/pucePoint.test.js`) en las que el `SELECT … FOR UPDATE` devuelve una capacidad menor que la cantidad solicitada: no debe ejecutarse ningún `INSERT` y sí un `ROLLBACK`; los 50 casos de QA-05 repetidos con distintas capacidades. Como línea base, `tests/capacidad.test.js` ya comprueba que el caso de uso rechaza esos 50 casos sin llamar al repositorio.
- **Resultado esperado:** 0 inserciones en los casos de rechazo, 50/50 rechazos y casos límite aceptados.
- **Se revisará esta ADR si:** la medición de QA-01 o QA-02 muestra degradación atribuible al bloqueo, si se incorporan escritores que no pasen por el repositorio (se evaluaría C) o si cambia la tecnología de persistencia.

## 6. Trazabilidad y referencias

- **Driver(s):** R-02, QA-05; relación con R-01 y QA-04 (C1P2, secciones 3 y 5).
- **Sección de la iteración ADD:** [docs/add/iteracion-1.md](../add/iteracion-1.md), flujo de colaboración (5.1, pasos 4 a 7) y reglas R2 y R3 (6).
- **Archivos/código previstos:** `src/persistence/reservaRepository.js` (método `crear`), `src/application/reservarMesa.js`, `src/domain/politicaCapacidad.js` (nuevo).
- **Fuentes consultadas:** documentación de PostgreSQL sobre bloqueo de filas (`SELECT … FOR UPDATE`); documento C1P2, sección 6.1 (tensión rendimiento–integridad).
