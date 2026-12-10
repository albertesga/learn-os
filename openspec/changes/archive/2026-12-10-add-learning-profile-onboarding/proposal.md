## Why
LEARN OS necesita saber qué quiere aprender el usuario, cuánto tiempo tiene y cómo prefiere estudiar antes de planificar sesiones (Fase 2+). Sin un perfil persistente y editable no hay base para la planificación determinista ni para el seguimiento por dominio.

## What Changes
- Onboarding guiado en 6 pasos: perfil personal, dominios (selección y ranking), configuración por dominio + perfil específico (Inglés, Historia, Retórica, Humor), formatos de sesión, disponibilidad y presupuesto, resumen editable.
- Catálogo de dominios extensible: los 4 iniciales sembrados por migración y dominios personalizados creados por el usuario sin cambiar el esquema.
- Catálogo de opciones por dominio (temas, periodos, capacidades, estilos) como datos, con opciones personalizadas del usuario.
- Perfil de inglés con CEFR (A1–C2) global opcional y por subdestreza (permite niveles desiguales), usado como marco de referencia, no diagnóstico.
- Reglas deterministas anti-sobrecarga: la suma de minutos asignados a dominios no puede superar el presupuesto semanal; avisos si el presupuesto supera la disponibilidad.
- Historial: cada guardado del perfil crea una instantánea inmutable (principio "el conocimiento tiene historia").
- El progreso del onboarding se guarda en cada paso y se reanuda tras reiniciar.

Fuera de alcance: planificador de sesiones, contenido de aprendizaje, repetición espaciada, export/backup, analítica (fases posteriores). Sin IA.

## Capabilities
### New Capabilities
- `learning-profile`: perfil personal, preferencias, disponibilidad semanal, preferencias de sesión, presupuesto e historial de instantáneas.
- `learning-domains`: catálogo de dominios y opciones, dominios/opciones personalizados, configuración y objetivos por dominio.
- `onboarding`: flujo guiado, guardado por pasos, resumen y edición posterior.

### Modified Capabilities
(ninguna)

## Impact
Depende de `bootstrap-desktop-app`. Nuevas migraciones SQL, repositorios en `src-tauri/src/db/`, reglas en `src-tauri/src/domain/`, comandos IPC y la feature `src/features/onboarding/`.

## Sensibilidad
- Datos/esquema: sí — nuevas tablas del perfil de aprendizaje y datos personales del usuario (nombre/apodo).
- Migraciones: sí — migración 0002 (esquema) y 0003 (semillas de dominios y opciones).
- Permisos/capabilities: no — solo comandos propios registrados en `generate_handler!`, sin plugins ni permisos nuevos.
- Seguridad (CSP, updater, secretos, privacidad): no — datos solo locales, sin red.
