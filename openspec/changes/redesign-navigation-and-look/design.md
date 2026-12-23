## Context
Hoy `AppShell.tsx` lista 16 secciones que siguen el orden en que se construyeron las fases, no lo que hace la persona. El prototipo (enlace en `proposal.md`) fija el aspecto y el recorrido.

## Decisiones
- **Mapa de pantallas**

  | Antes | Ahora |
  |---|---|
  | Plan (Hoy, Calendario) | Hoy; el calendario pasa a Progreso |
  | Ruta de inicio | Aprender |
  | Practicar, Focus, Repasar | Practicar (Focus como "Sesión a medida") |
  | Vídeo, Fuentes | Biblioteca, pestaña "Fuentes y vídeos" |
  | Bandeja | Biblioteca, pestaña "Por ordenar" con contador |
  | Biblioteca, Grafo | Biblioteca, pestañas "Tarjetas" y "Mapa de conexiones" |
  | Metas, Progreso, Informes | Progreso, pestañas "Objetivos", "Evolución", "Informes" |
  | Perfil, Métodos, Datos, ajustes de repaso | Ajustes |

- **Contenedores, no reescritura**: Biblioteca, Progreso y Ajustes montan los componentes existentes dentro de pestañas. Se rediseña su cabecera, densidad y filtros, no su lógica ni sus llamadas IPC.
- **Tokens** en `src/index.css` con `@theme`. Colores base: inglés `#2f4be0`, historia `#b93f27`, retórica `#0b6f69`, humor `#f5b301` con texto oscuro; tinta `#171c33`. Los dominios personalizados toman un color de una lista fija por posición.
- **Escenas** como componentes SVG en `src/components/scenes/`, con `aria-hidden`.
- **Fuentes**: Gabarito (títulos) y Figtree (texto) con `@fontsource-variable/*`; `font-src 'self'` ya las permite.
- **Aislamiento de errores**: el `ErrorBoundary` actual pasa a envolver cada sección y cada pestaña.
- **Transición**: hasta que se implemente `add-guided-session`, Hoy muestra el plan diario actual y Aprender la ruta actual, con el nuevo aspecto. Los cuatro cambios van en el mismo pull request.

Sin comandos IPC nuevos.

## Supuestos
- "Más visual" se interpreta como color, ilustración y menos texto por pantalla, no como imágenes descargadas ni vídeos.
- Se prioriza macOS. La app sigue siendo de escritorio.

## Riesgos
- Muchos archivos de interfaz cambian a la vez: se mantienen los tests de comportamiento existentes y solo se ajustan los que buscan textos o secciones renombradas.
- La memoria muscular cambia: el mapa anterior cubre dónde está cada cosa.
