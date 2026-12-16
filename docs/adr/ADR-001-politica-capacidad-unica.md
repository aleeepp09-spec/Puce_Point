## ADR-001: La regla de capacidad (R-02) vive en una política de dominio única que usan todos los casos de uso

- **Estado:** aceptada
- **Fecha:** 15/12/2026
- **Responsable:** Lorena Alejandra Párraga Piguave
- **Iteración ADD relacionada:** [docs/add/iteracion-1.md](../add/iteracion-1.md)
- **Módulo(s) relacionado(s):** Reservas con Validación de Capacidad (`PoliticaCapacidad`, `ReservarMesa`, `ConsultarMesas`, `mesaController`)
- **Drivers relacionados:** R-02, QA-05 (también CU-03 y CU-04)

## 1. Contexto

### Problema que requiere una decisión

Hoy la comparación entre cantidad de personas y capacidad aparece en dos lugares del código: `ReservarMesa.ejecutar` (`src/application/reservarMesa.js`) y el filtro de `ConsultarMesas.consultarDisponibilidad` (`src/application/consultarMesas.js`). Además, la asignación presencial del empleado (CU-04) aún no existe y tendría que repetir la regla por tercera vez. Hay que decidir en qué parte del sistema vive la regla, de modo que ningún camino pueda confirmar una asignación inválida.

### Drivers y restricciones

- R-02 / QA-05: el 100 % de las solicitudes que superen la capacidad debe rechazarse sin cambiar el estado de la mesa.
- Restricción de diseño: el sistema es un monolito en capas (`presentation`, `application`, `domain`, `persistence`) [Hecho, verificado en el repositorio].
- Supuesto: la API puede ser invocada por clientes distintos al frontend (el personal, pruebas, herramientas), por lo que no se puede confiar en la validación de la interfaz.

### Consecuencia de no decidir

La regla quedaría repartida de forma implícita; un camino podría omitirla y la medida de QA-05 no se cumpliría ni sería fácil de verificar.

## 2. Alternativas consideradas

| Alternativa | Cómo funcionaría | Ventajas respecto a los drivers | Costos, riesgos o límites |
|---|---|---|---|
| A. Validar en la presentación (formulario y controlador) | El frontend y el controlador comparan cantidad y capacidad | Respuesta inmediata al usuario; poco código | No protege frente a llamadas directas a la API; CU-04 podría omitirla; no garantiza QA-05 |
| B. Validar dentro de cada caso de uso (situación actual) | `ReservarMesa` y `ConsultarMesas` comparan por su cuenta y el futuro caso presencial tendría que hacerlo también | Funciona hoy para la reserva digital; sin elementos nuevos | Lógica ya duplicada en dos archivos; riesgo de divergencia al cambiar la regla; difícil comprobar que no falta en un camino |
| C. Política de dominio única (`PoliticaCapacidad`) invocada por los casos de uso | Una función pura decide; los casos de uso la llaman antes de persistir | Un solo lugar para la regla; prueba unitaria exhaustiva sin base de datos; reutilizable por la consulta de disponibilidad y el futuro caso presencial | Un elemento más; exige disciplina para que cada caso de uso la invoque |

## 3. Decisión

**Se decide:** adoptar la alternativa C. `PoliticaCapacidad.verificar(cantidadPersonas, capacidadMesa)` es el único lugar donde se compara cantidad contra capacidad, y `ReservarMesa` la ejecuta dentro de la transacción de escritura (ver ADR-002), `ConsultarMesas` usa `PoliticaCapacidad.cabe` para filtrar, y el futuro caso de uso presencial deberá usarla igual. La validación del frontend se conserva solo como ayuda de usabilidad.

**Justificación:** C es la única alternativa que cubre ambos caminos con una sola definición verificable, lo que apoya directamente la medida de QA-05 (100 % de rechazos). Se acepta el costo de un elemento adicional porque su complejidad es mínima y la política es una función pura, fácil de probar.

## 4. Consecuencias

### Positivas

- Un solo punto de cambio si la regla evoluciona (driver R-02).
- Verificación sencilla: casos límite y de rechazo sin infraestructura (QA-05).
- Base reutilizable para extender el módulo con R-01.

### Costos o consecuencias negativas

- Más archivos y una indirección adicional.
- La validación del frontend no es suficiente por sí sola y queda como mejora de experiencia.

### Riesgos y mitigaciones

| Riesgo | Mitigación / responsable |
|---|---|
| Un caso de uso futuro olvida invocar la política | Prueba que recorre todos los casos de uso que escriben asignaciones; revisión de código; búsqueda de comparaciones de capacidad fuera de la política (responsable: autora) |
| La política se acopla a infraestructura | Revisión de imports: los archivos de `src/domain` no importan de `src/persistence` ni de `src/presentation` (se comprueba con una búsqueda de `import`) |

## 5. Verificación y condiciones para revisar la decisión

- **Evidencia para comprobarla:** pruebas unitarias de `PoliticaCapacidad` (menor, igual, mayor, cero, negativo, no entero); línea base disponible hoy: `tests/capacidad.test.js` (50 casos de QA-05 sobre el código actual, con `npm test`); al implementar la política: pruebas unitarias de `PoliticaCapacidad` y una búsqueda (`grep`) que confirme que la comparación de capacidad solo aparece en `politicaCapacidad.js`.
- **Resultado esperado:** 100 % de rechazos en los 50 casos, casos límite aceptados y una única ubicación de la regla.
- **Se revisará esta ADR si:** la regla pasa a depender de más variables (por ejemplo, tolerancias por tipo de mesa o por evento), si aparecen escritores de datos fuera del servicio de reservas, o si la verificación detecta un camino sin validar.

## 6. Trazabilidad y referencias

- **Driver(s):** R-02, QA-05 (documento C1P2, secciones 1.1 y 3).
- **Sección de la iteración ADD:** [docs/add/iteracion-1.md](../add/iteracion-1.md), secciones 4, 5 y 8.
- **Archivos/código afectados o previstos:** `src/domain/politicaCapacidad.js` (a crear), `src/application/reservarMesa.js` y `src/application/consultarMesas.js` (a modificar); evidencia actual en `tests/capacidad.test.js`.
- **Fuentes consultadas:** documento C1P2 del proyecto; material de la semana 7 (ADD y ADR); principio de ocultamiento de información (Parnas).
