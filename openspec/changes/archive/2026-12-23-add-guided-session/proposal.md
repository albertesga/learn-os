## Why
Para estudiar hoy hay que importar un módulo, aceptar bloques del plan, ir a Focus y configurar etapas. "Aceptar" no inicia nada. Además, la cola de repaso pregunta hasta tres veces seguidas lo mismo de una tarjeta y casi siempre como recuerdo libre. Falta un recorrido principal.

Segundo cambio del rediseño. Depende de `redesign-navigation-and-look`.

## What Changes
- **Hoy con un solo botón, "Empezar sesión"**: propone dominio y tema, eliges 5, 12 o 20 minutos y empiezas.
- **Sesión guiada a pantalla completa** en cuatro pasos: Conoce, Reconoce, Recuerda y Usa. Mezcla tarjetas nuevas con los repasos que tocan hoy y termina con un resumen.
- **Aprender** muestra el camino por temas de cada dominio. Entrar en un tema añade sus tarjetas solo, sin el paso de importación.
- **Bienvenida de tres preguntas** (qué, nivel, minutos al día) en lugar de seis pasos; el resto queda con valores por defecto en Ajustes.
- Menos repetición: como máximo dos preguntas por tarjeta en una sesión y nunca seguidas.

Fuera de alcance: cambiar el algoritmo de repaso o sus límites, rachas, puntos o niveles, IA, formatos nuevos (`add-exercise-formats`).

## Capabilities
### New Capabilities
- `guided-session`: composición, desarrollo y cierre de la sesión guiada.

### Modified Capabilities
- `daily-plan`: Hoy inicia la sesión directamente y el plan detallado pasa a segundo plano.
- `starter-path`: el camino añade el tema al entrar.
- `onboarding`: tres preguntas y primera sesión.

## Impact
Rust: `domain/lesson.rs` (compositor puro), `db/lesson.rs`, `commands/lesson.rs`. Front: `src/features/{today,path,session,onboarding}/`, `src/lib/ipc/lesson.ts`. Se reutilizan los comandos actuales de repaso, práctica, sesiones Focus, ruta y perfil para guardar.

## Sensibilidad
- Datos/esquema: sí — escribe repasos, intentos, sesiones y tarjetas del paquete con las tablas y reglas existentes. No cambia el esquema ni modifica o borra registros anteriores.
- Migraciones: no.
- Permisos/capabilities: no — comandos IPC propios de la app.
- Seguridad (CSP, updater, secretos, privacidad): no — todo local.
