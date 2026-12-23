## Why
Tito: "la aplicación es muy compleja y poco visual […] que el happy path sea claro". La revisión de la app real lo confirma: 16 secciones en la barra lateral, y una portada con 39 controles y 730 palabras en la que ningún botón empieza a estudiar.

Primer cambio del rediseño: estructura y aspecto. No quita ninguna función; agrupa las pantallas existentes.

Prototipo navegable: https://claude.ai/artifact/EyALLxrQsUbwWhYpcgYtfk

## What Changes
- **De 16 secciones a 5**: Hoy, Aprender, Practicar, Biblioteca y Progreso, más Capturar y Ajustes al pie.
- **Sistema visual propio**: un color por dominio, escenas ilustradas en SVG, tipografías Gabarito y Figtree empaquetadas en la app, modo oscuro equivalente.
- **Biblioteca** reúne tarjetas, bandeja ("Por ordenar"), fuentes y vídeos, y grafo ("Mapa de conexiones").
- **Progreso** reúne metas, analíticas, informes, capacidades y calendario.
- **Ajustes** reúne perfil, tiempo y repaso, métodos y datos y copias.
- Las pantallas que no cambian de contenido heredan los nuevos componentes base.

Fuera de alcance: sesión guiada y portada Hoy (`add-guided-session`), ejercicios nuevos (`add-exercise-formats`), objetivos nuevos (`expand-goal-templates`), app móvil.

## Capabilities
### New Capabilities
- `visual-design`: identidad visual, color por dominio, tipografía local y accesibilidad.

### Modified Capabilities
- `app-shell`: navegación principal de cinco secciones.

## Impact
`src/app/` (rutas y barra), `src/index.css`, `src/components/ui/`, `src/components/scenes/`, contenedores nuevos en `src/features/{library,progress,settings}/`. Dependencias npm nuevas: `@fontsource-variable/gabarito` y `@fontsource-variable/figtree` (OFL-1.1, archivos locales). Sin cambios en Rust.

## Sensibilidad
- Datos/esquema: no — solo interfaz; tus tarjetas, repasos e historial no se tocan.
- Migraciones: no.
- Permisos/capabilities: no.
- Seguridad (CSP, updater, secretos, privacidad): no — fuentes e ilustraciones van dentro de la app.
