## Why
Con más de mil tarjetas, la Biblioteca es una lista plana ordenada por fecha: solo se ve lo último añadido, y todas las tarjetas dicen "Capturado". Fuentes se llena con las páginas citadas por las tarjetas incluidas y esconde las del usuario. El mapa de conexiones no enseña nada: avisa de "Demasiados nodos (1676)". Y las pantallas vacías son una frase suelta sin salida.

## What Changes
- Tarjetas: cuatro áreas con su color, total y avance como primer filtro; al elegir una se puede acotar por tema.
- Las tarjetas sin estudiar dicen "Sin empezar" en vez de "Capturado".
- Fuentes: "Tuyas" e "Incluidas" por separado, abriendo en las tuyas.
- Mapa: si no cabe entero, se abre en el tema en curso; el tema se cambia con un selector y los filtros avanzados quedan plegados.
- Pantallas vacías con dibujo, explicación y un botón que lleva al siguiente paso.

## Capabilities

### Modified Capabilities
- `knowledge-search`: exploración por área y tema con avance.
- `learning-sources`: fuentes propias separadas de las incluidas.
- `knowledge-graph`: ámbito por defecto cuando la biblioteca es grande.
- `visual-design`: estados vacíos con salida.

## Impact
Una consulta nueva de solo lectura (`list_library_areas`, en `src-tauri/src/db/knowledge_search.rs`) y un filtro opcional en `list_learning_sources` (`src-tauri/src/db/sources.rs`). Interfaz en `src/features/{knowledge,sources,graph,capture,video}` y `src/components`.

## Sensibilidad
- Datos/esquema: no — solo lecturas sobre tablas existentes.
- Migraciones: no.
- Permisos/capabilities: no.
- Seguridad (CSP, updater, secretos, privacidad): no.

Autorización: `spec-gate` lo marca REVIEW por tocar `src-tauri/src/db/`. El usuario pidió el 2026-12-23 no esperar su OK en este trabajo; no hay marcador de aprobación porque solo lo registra el hook.
