## Why
Tito pide "más objetivos". Hoy hay 12 plantillas, casi todas lejanas (consolidar 100 expresiones, aplicar 20 acontecimientos), y crear una meta exige un formulario largo con el método de medición.

Cuarto cambio del rediseño. Depende de `redesign-navigation-and-look`.

## What Changes
- **16 plantillas nuevas** (28 en total) con metas alcanzables en semanas, medidas con lo que la app ya registra.
- **Objetivos de tema**: "Recordar todo <tema>" para cada tema de la ruta que ya tienes, y "Recordar toda <época>" en Historia.
- **Galería por dominio** con alta en una pulsación y posibilidad de deshacer; el formulario completo queda en "Personalizar".

Fuera de alcance: rachas, medallas, puntuación global, métodos de medición nuevos.

## Capabilities
### Modified Capabilities
- `learning-goals`: plantillas ampliadas, alta directa y ámbito de tema con sus subtemas.

## Impact
`domain/goals.rs` (plantillas), consulta de medición y plantillas por tema en el repositorio de metas, `src/features/goals/`.

## Sensibilidad
- Datos/esquema: sí — crea metas con las tablas existentes; una meta limitada a un tema pasa a contar también sus subtemas. No cambia el esquema.
- Migraciones: no.
- Permisos/capabilities: no.
- Seguridad (CSP, updater, secretos, privacidad): no.
