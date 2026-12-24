## Why
Con la biblioteca completa (154 temas) el camino de Aprender es una columna de hasta 66 temas seguidos y no se ve ni el avance ni dónde se está. En Practicar, Repasar abre con cuatro cifras y un aviso de "5767 aplazadas" que parece una deuda, Sesión a medida es un formulario de 38 controles y Por metodología repite los ejercicios con más texto. El uso normal pide una sola decisión por pantalla.

## What Changes
- Aprender: el camino se divide en bloques plegables con su avance y su nivel; solo se abre el del tema recomendado.
- Practicar: tres pestañas (Ejercicios, Repasar, Sesión a medida). La práctica por metodología pasa a un enlace al final de Ejercicios.
- Repasar: una acción principal con el número de preguntas de hoy; habilidades, aplazados y límites quedan debajo, plegados. Lo que no entra hoy se explica sin sumar las preguntas nuevas como si fueran atraso.
- Sesión a medida: área, duración y empezar. Origen, objetivo y etapas quedan en "Personalizar".

## Capabilities

### Modified Capabilities
- `starter-path`: el camino se muestra por bloques plegables con avance.
- `app-shell`: Practicar tiene tres pestañas.
- `review-engine`: pantalla de repaso con una acción y explicación sin alarma.
- `focus-sessions`: formulario de inicio corto.

## Impact
Solo interfaz (`src/features/{path,review,focus,exercises,practice}`, `src/app/App.tsx`). Sin cambios de comandos, datos ni reglas de repaso.

## Sensibilidad
- Datos/esquema: no — solo presentación.
- Migraciones: no.
- Permisos/capabilities: no.
- Seguridad (CSP, updater, secretos, privacidad): no.
