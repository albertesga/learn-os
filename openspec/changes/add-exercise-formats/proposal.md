## Why
Tito pide "más ejercicios" y una app más visual. Hoy casi todo es escribir de memoria y autoevaluarse, elegido desde un formulario de dominio, metodología y tarjetas. Faltan formatos rápidos que se corrijan solos y que aprovechen lo propio de cada dominio.

Tercer cambio del rediseño. Depende de `add-guided-session`.

## What Changes
- **Once formatos nuevos**: Emparejar, Escucha y elige, Dictado, Ordena la frase, Escribe la traducción, ¿En qué siglo?, ¿Quién soy?, ¿Qué fue antes?, Caza el recurso, Verdadero o falso y ¿Qué técnica es?
- **Tres existentes rediseñados** con la misma interfaz: Línea del tiempo, Argumento de un minuto y Tres remates.
- **Practicar como galería visual**: eliges un ejercicio y empieza, con tus tarjetas.
- La sesión guiada alterna estos formatos.
- Audio con la voz del sistema operativo, sin red.

Fuera de alcance: reconocimiento de voz, grabación, IA, metodologías nuevas en la base local, contenido nuevo del paquete de inicio.

## Capabilities
### New Capabilities
- `exercise-formats`: formatos de ejercicio, su generación, corrección, registro y galería.

### Modified Capabilities
- Ninguna. La práctica por metodología (`learning-practice`) sigue igual y accesible en "Por metodología".

## Impact
Rust: `domain/exercise_format.rs`, comando `compose_round`. Front: `src/features/exercises/`, `src/features/practice/PracticeGallery.tsx`, `src/lib/speech.ts`.

## Sensibilidad
- Datos/esquema: sí — registra repasos e intentos con las tablas existentes; no cambia el esquema.
- Migraciones: no — los formatos son código y no filas nuevas del catálogo de metodologías.
- Permisos/capabilities: no — la voz usa la API del navegador del sistema, sin micrófono.
- Seguridad (CSP, updater, secretos, privacidad): no — solo se usan voces locales del sistema.
