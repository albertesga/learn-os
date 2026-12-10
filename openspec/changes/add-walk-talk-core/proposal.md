## Why
Walk & Talk (Fase 7) debe funcionar igual en el Mac y en un compañero móvil (Expo, ver `docs/mobile/walk-and-talk.md`). La investigación de plataforma concluye que la app móvil no puede ser Tauri, así que la planificación de la sesión, los guiones hablados, el control de la sesión sin pantalla y las rúbricas tienen que vivir en un paquete TypeScript puro, determinista y compartido. El prompt de la fase pide expresamente "shared TypeScript domain logic".

Primer cambio de la Fase 7 (de tres en escritorio, más el compañero móvil): `add-walk-talk-core` → `add-walk-talk-storage` → `add-walk-talk-desktop` → (`add-walk-talk-mobile`, tras la decisión de plataforma).

## What Changes
- Paquete nuevo `packages/walk-talk-core` (workspace pnpm), TypeScript estricto, sin dependencias de React, Tauri ni Expo, sin efectos ni red.
- **Plantillas de sesión de audio**: etapas Calentamiento, Recuperación, Reto, Práctica abierta y Repaso con pesos; duraciones permitidas 10, 20, 30, 45 y 60 minutos; reparto de minutos determinista.
- **Modos Walk & Talk** por dominio (Inglés 8, Historia 5, Retórica 6, Humor 6), cada uno enlazado a un método de práctica existente (motores de la Fase 3) y a un guion hablado.
- **Constructor de prompts** determinista con semilla: elige tarjetas y genera el guion hablado (instrucción, prompt, pausa para pensar, ventana de respuesta, modelo tras intentar), con estimación de duración para llenar cada etapa.
- **Controlador de sesión sin pantalla** (reductor puro): hablar → esperar confirmación → escuchar/grabar → revelar modelo → siguiente; pausa inmediata, reanudar, repetir, repetir frase más lenta, saltar, modo "solo escuchar" y parada.
- **Evaluación hablada**: Inglés con cinco dimensiones separadas (vocabulario, fluidez, claridad, gramática, inteligibilidad) y referencia CEFR opcional cualitativa; Retórica con rúbricas existentes; Humor con reflexión y portafolio. Resultado derivado con la regla de rúbrica ya documentada.
- **Adaptadores** (solo interfaces y descriptores): síntesis de voz y reconocimiento de voz con `locality` (`local`, `external`, `manual`, `none`) para mostrar dónde se transcribe.

Fuera de alcance: almacenamiento (cambio 2), UI, audio real, TTS y micrófono (cambio 3), app móvil y sincronización (cambio móvil), motores de transcripción concretos.

## Capabilities
### New Capabilities
- `walk-talk-core`: lógica compartida de Walk & Talk (plantillas, modos, prompts, controlador, evaluación, adaptadores).

### Modified Capabilities
(ninguna)

## Impact
`pnpm-workspace.yaml` (nuevo), `packages/walk-talk-core/**`, `package.json` (dependencia de workspace), `scripts/verify.sh` (tests del paquete), `vitest` config. Sin Rust, sin migraciones.

## Sensibilidad
- Datos/esquema: no — lógica pura en memoria; la persistencia llega en `add-walk-talk-storage`.
- Migraciones: no.
- Permisos/capabilities: no.
- Seguridad (CSP, updater, secretos, privacidad): no — sin red ni E/S.
