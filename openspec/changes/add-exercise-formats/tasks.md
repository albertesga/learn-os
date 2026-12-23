## 1. Backend
- [x] 1.1 `domain/exercise_format.rs`: catálogo, requisitos y generación de los formatos de elección, emparejar y verdadero o falso; tests de semilla, distractores y respuesta tapada.
- [x] 1.2 Generación de los formatos de Historia (siglo, antes, pistas) y de frase (ordenar, dictado, traducción); tests con el paquete de inicio y fechas disputadas o solapadas.
- [x] 1.3 Comandos `list_exercise_formats` y `compose_round`, rotación en el compositor de sesión y wrappers Zod; tests.

## 2. Interfaz
- [x] 2.1 Componentes de elección, emparejar, ordenar y verdadero o falso, con teclado; tests.
- [x] 2.2 Componentes de siglo, pistas, antes, traducción y línea del tiempo; tests.
- [x] 2.3 `speech.ts` con detección de voz local, Dictado y Escucha y elige; tests con y sin voz.
- [x] 2.4 Galería Practicar con acceso a Repasar, Sesión a medida y Por metodología; tests.

## 3. Verificación
- [ ] 3.1 Una ronda de cada formato con el backend real, registro de evidencia comprobado, `scripts/verify.sh`, `openspec validate --strict`, `spec-verifier` y `learning-evidence-reviewer`.
