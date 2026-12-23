## 1. Base visual
- [ ] 1.1 Tokens claros y oscuros, fuentes locales y componentes base (`button`, `card`, `chip`, `field`, `tabs`); test de contraste de la paleta.
- [ ] 1.2 Escenas SVG por dominio y genérica, y `domainTheme()` con color para dominios personalizados; tests.

## 2. Navegación
- [ ] 2.1 Barra de cinco secciones, Capturar y Ajustes, con `ErrorBoundary` por sección; tests de navegación, teclado y sección actual.

## 3. Secciones agrupadas
- [ ] 3.1 Biblioteca: Tarjetas, Por ordenar, Fuentes y vídeos, Mapa de conexiones (grafo en carga diferida), filtros plegados; tests.
- [ ] 3.2 Progreso: Objetivos, Evolución, Informes, Calendario; tests.
- [ ] 3.3 Ajustes: Perfil, Tiempo y repaso, Métodos, Datos y copias; tests.
- [ ] 3.4 Test que recorre el mapa completo de `design.md` y comprueba que cada pantalla anterior se alcanza en dos pulsaciones.

## 4. Verificación
- [ ] 4.1 Capturas a 900 y 1280 px en claro y oscuro, `scripts/verify.sh` y `openspec validate --strict`.
