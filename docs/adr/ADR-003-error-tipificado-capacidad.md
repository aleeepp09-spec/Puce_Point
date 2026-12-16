## ADR-003: El rechazo por capacidad se comunica con un error de dominio tipificado (`CAPACIDAD_EXCEDIDA`, HTTP 422)

- **Estado:** aceptada
- **Fecha:** 15/12/226
- **Responsables:** Lorena Alejandra Párraga Piguave
- **Iteración ADD relacionada:** [docs/add/iteracion-1.md](../add/iteracion-1.md)
- **Módulo(s) relacionado(s):** `ErrorCapacidadExcedida`, `mesaController`, contrato `docs/openapi.yaml`
- **Drivers relacionados:** R-02, QA-05, QA-03 (usabilidad, relación secundaria)

## 1. Contexto

### Problema que requiere una decisión

Cuando una solicitud supera la capacidad de la mesa, el sistema debe rechazarla y comunicarlo. Hoy `mesaController` responde HTTP 400 con `{ "error": "<mensaje>" }` ante cualquier fallo (formato, capacidad, solapamiento) y `docs/openapi.yaml` agrupa esos casos en una sola respuesta 400. Hay que decidir qué forma tiene el rechazo por capacidad, porque lo consumen la interfaz del estudiante, la del personal y las pruebas automatizadas.

### Drivers y restricciones

- QA-05: la respuesta debe indicar que la cantidad supera la capacidad y la mesa debe conservar su estado.
- QA-03: el estudiante debe entender el error desde un celular sin ayuda; el mensaje debe permitir corregir la cantidad.
- Restricción: el contrato de la API está documentado en `docs/openapi.yaml` (entrega C2) y debe mantenerse coherente.

### Consecuencia de no decidir

Cada capa podría responder distinto (mensajes ambiguos o códigos HTTP inconsistentes), lo que dificulta mostrar un mensaje claro y automatizar la verificación de QA-05.

## 2. Alternativas consideradas

| Alternativa | Cómo funcionaría | Ventajas respecto a los drivers | Costos, riesgos o límites |
|---|---|---|---|
| A. Error genérico (HTTP 400 con texto libre, situación actual) | Se devuelve un mensaje de texto sin estructura | Muy simple | Las pruebas y la interfaz dependen del texto; no permite mostrar la capacidad ni distinguir este rechazo de otros errores |
| B. Error de dominio tipificado (HTTP 422, `codigo`, `capacidad`, `solicitado`, `mensaje`) | El dominio lanza `ErrorCapacidadExcedida`; el controlador lo traduce a un cuerpo estructurado | Permite un mensaje claro con datos concretos; pruebas robustas; contrato documentado | Hay que mantener la correspondencia y documentarla en OpenAPI |
| C. Ajuste automático (reducir la cantidad o proponer otra mesa) | El sistema modifica o sugiere automáticamente | Podría mejorar la experiencia | Modifica la intención del usuario; contradice «rechazar y conservar el estado» de QA-05; añade lógica fuera del alcance |

## 3. Decisión

**Se decide:** adoptar la alternativa B. El rechazo responde HTTP 422 con el cuerpo `{ "codigo": "CAPACIDAD_EXCEDIDA", "mensaje": "...", "capacidad": n, "solicitado": m }` (más el campo `error` con el mismo texto del mensaje, que el frontend actual ya lee), igual para CU-03 y, cuando exista, CU-04. La sugerencia de mesas alternativas (parte de C) queda como mejora futura fuera de esta iteración.

**Justificación:** B satisface la respuesta que exige QA-05 («comunica que la cantidad supera la capacidad») y mejora la usabilidad (QA-03) al informar la capacidad real. Es verificable de forma automática. C se descarta ahora porque cambia datos sin consentimiento del usuario y excede el alcance.

## 4. Consecuencias

### Positivas

- Mensajes claros y consistentes en ambos casos de uso (QA-05, QA-03).
- Pruebas que verifican el código, no un texto.
- Contrato explícito en OpenAPI.

### Costos o consecuencias negativas

- Mantener la documentación OpenAPI y la correspondencia error de dominio → HTTP.
- La interfaz debe leer los campos del error para mostrarlos.

### Riesgos y mitigaciones

| Riesgo | Mitigación / responsable |
|---|---|
| El contrato se desalinea del código | Actualizar `docs/openapi.yaml` al cambiar la respuesta y fijar el formato con una prueba de `supertest` (autora) |
| Exponer información innecesaria | El cuerpo incluye solo capacidad y cantidad solicitada, sin datos personales |

## 5. Verificación y condiciones para revisar la decisión

- **Evidencia para comprobarla:** (al implementar la decisión) prueba con `supertest` (ya incluido en el proyecto) sobre `POST /mesas/reservas` que verifica código HTTP, `codigo` y campos; los 50 casos de QA-05 verifican el error de dominio; revisión manual del mensaje desde un celular.
- **Resultado esperado:** 50/50 respuestas 422 con `CAPACIDAD_EXCEDIDA` y datos correctos, y mesa sin cambios.
- **Se revisará esta ADR si:** se introduce un catálogo general de errores de la API con otro formato, si se decide ofrecer mesas alternativas (alternativa C) o si las pruebas de usabilidad muestran que el mensaje no es comprensible.

## 6. Trazabilidad y referencias

- **Driver(s):** R-02, QA-05 y QA-03 (C1P2, sección 3).
- **Sección de la iteración ADD:** [docs/add/iteracion-1.md](../add/iteracion-1.md), 5.1 (datos de salida) y 8 (trazabilidad).
- **Archivos/código afectados o previstos:** `src/domain/errorCapacidadExcedida.js` (a crear), `src/presentation/mesaController.js` y `docs/openapi.yaml` (a modificar: agregar la respuesta 422 y corregir `ReservaRequest`).
- **Fuentes consultadas:** documento C1P2; convenciones HTTP sobre el código 422.