## ADDED Requirements

### Requirement: Guided sessions in the history
El historial de sesiones SHALL sumar las respuestas registradas en las sesiones guiadas y SHALL omitir las cifras que no existen, en lugar de mostrar "0 de 0".

#### Scenario: Sesión guiada con aciertos
- **WHEN** el usuario termina una sesión guiada con 5 aciertos de 5
- **THEN** el historial muestra "5 de 5 aciertos"
