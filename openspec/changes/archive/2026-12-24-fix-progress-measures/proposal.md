## Why
La revisión de la segunda iteración encontró cifras de progreso que no miden lo que dicen: "recordada tras N días" usaba el intervalo programado para después, no los días que habían pasado; una valoración corregida contaba dos veces; elegir entre opciones y ordenar contaban como recordar; y el historial mostraba "0 de 0 aciertos" en sesiones guiadas con aciertos.

## What Changes
- Cada respuesta cuenta una vez: la corrección sustituye a la valoración original en Evolución e informes.
- "Recuerdo de un día para otro" sustituye a "Recuerdo en repasos": solo respuestas de memoria dadas en un día posterior al de la vez anterior.
- "Mayores logros de retención" usa los días transcurridos de verdad desde el repaso anterior.
- "Tarjetas que avanzaron" cuenta solo subidas hasta Recuperado o superior.
- El historial de sesiones suma las respuestas de las sesiones guiadas y omite las cifras que no existen.
- La sugerencia de ponerse al día con los repasos deja de citar un estudio que no trata de eso.

## Capabilities

### Modified Capabilities
- `learning-analytics`: qué cuenta como respuesta y como recuerdo.
- `learning-reports`: retención y avance de tarjetas.
- `focus-sessions`: resultados de las sesiones guiadas en el historial.

## Impact
Consultas de lectura en `src-tauri/src/db/{analytics,reports,focus,lesson}.rs`, `src-tauri/src/domain/reports/rules.rs` e interfaz en `src/features/{analytics,reports,focus}`. No cambian tablas, ni el historial, ni los informes ya guardados.

## Sensibilidad
- Datos/esquema: no cambia ninguna tabla ni se escribe nada; cambia cómo se leen los registros.
- Migraciones: no.
- Permisos/capabilities: no.
- Seguridad (CSP, updater, secretos, privacidad): no.

Autorización: `spec-gate` lo marca REVIEW por tocar `src-tauri/src/db/`. El usuario pidió el 2026-12-23 no esperar su OK en este trabajo; no hay marcador de aprobación porque solo lo registra el hook.
