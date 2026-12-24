## Why
Progreso debería contestar "¿cómo voy?" de un vistazo y hoy abre con una galería de hasta 85 objetivos por dominio, uno por cada tema de la biblioteca. La respuesta está repartida en Evolución, que es casi todo texto y usa notación estadística ("n =", "pp") sin explicarla. Quedan además textos crudos: "· Español", "Nivel percibido —", "instantánea inmutable", "módulo".

## What Changes
- La primera pestaña pasa a llamarse Resumen: minutos de la semana, las cuatro áreas con tarjetas recordadas, en marcha y sin empezar, y los objetivos del usuario.
- Los objetivos sugeridos se acotan a los generales de cada dominio; el objetivo de "recordar todo un tema" se elige en un selector.
- Evolución: cada porcentaje lleva una barra y una frase en lenguaje corriente; el panel muestra lo pendiente de hoy y pliega el resto.
- Importar temas de la app ya no cuenta como haber creado tarjetas, ni en Evolución e informes ni en los objetivos.
- Textos de Perfil, Informes, camino y calendario revisados.

## Capabilities

### Modified Capabilities
- `learning-analytics`: resumen por área y comparaciones en lenguaje corriente.
- `learning-goals`: objetivos por tema en un selector.
- `visual-design`: textos sin jerga ni datos vacíos.

## Impact
Lectura en `src-tauri/src/db/{analytics,reports,goals}.rs`, sin esquema nuevo. Interfaz en `src/features/{goals,analytics,reports,onboarding,planner,starter}` y `src/app/App.tsx`; textos de `src-tauri/src/domain` que se muestran al usuario. Usa `list_library_areas` del cambio `browse-library-by-area`.

## Sensibilidad
- Datos/esquema: no.
- Migraciones: no.
- Permisos/capabilities: no.
- Seguridad (CSP, updater, secretos, privacidad): no.

Autorización: `spec-gate` lo marca REVIEW por tocar `src-tauri/src/db/`. El usuario pidió el 2026-12-23 no esperar su OK en este trabajo; no hay marcador de aprobación porque solo lo registra el hook.
