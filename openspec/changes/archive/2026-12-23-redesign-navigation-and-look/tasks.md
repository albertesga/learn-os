## 1. Base visual
- [x] 1.1 Tokens claros y oscuros, fuentes locales y componentes base (`button`, `card`, `chip`, `field`, `tabs`); test de contraste de la paleta.
- [x] 1.2 Escenas SVG por dominio y genérica, y `domainTheme()` con color para dominios personalizados; tests.

## 2. Navegación
- [x] 2.1 Barra de cinco secciones, Capturar y Ajustes, con `ErrorBoundary` por sección; tests de navegación, teclado y sección actual.

## 3. Secciones agrupadas
- [x] 3.1 Biblioteca: Tarjetas, Por ordenar, Fuentes, Vídeos, Mapa de conexiones (grafo en carga diferida), filtros plegados; tests.
- [x] 3.2 Progreso: Objetivos, Evolución, Informes, Calendario; tests.
- [x] 3.3 Ajustes: Perfil, Tiempo y repaso, Métodos, Datos y copias; tests.
- [x] 3.4 Test que recorre el mapa completo de `design.md` y comprueba que cada pantalla anterior se alcanza en dos pulsaciones.

## 4. Verificación
- [x] 4.1 Capturas a 900 y 1280 px en claro y oscuro, `scripts/verify.sh` y `openspec validate --strict`.
