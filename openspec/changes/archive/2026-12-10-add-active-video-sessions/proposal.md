## Why
Ver un documental no es aprenderlo (principio 2). Con el reproductor y las transcripciones, falta la sesión que convierte el visionado en aprendizaje activo: notas con minuto, pausas configurables con ejercicios de recuperación, predicción, explicación o análisis, y actividades propias de cada dominio, todo sin LLM.

Tercer cambio de la Fase 6 (depende de `add-video-player` y `add-video-transcripts`).

## What Changes
- **VideoSession**: sesión sobre una fuente de vídeo con dominio, objetivo opcional, intervalo de pausa (o visionado continuo) y conjunto de actividades; eventos append-only (inicio, pausa, reanudación, fin) para el tiempo dedicado, como en Focus.
- **VideoNote**: notas inmutables con minuto opcional y tipo (nota, pregunta, concepto, a verificar).
- **VideoLearningActivity**: respuestas append-only a actividades del catálogo, con minuto y autoevaluación.
- **Catálogo de actividades como datos** (`video_activity_type`): 8 genéricas (pausa y recuerda, predice, explica el concepto actual, identifica argumentos, escribe preguntas, marca momentos clave, resume el tramo, conecta con lo que sabes) y 5 por dominio integrado (Inglés, Historia, Retórica, Humor), enlazadas a métodos y rúbricas de los motores de la Fase 3 para la autoevaluación. Dominios personalizados usan las genéricas.
- **Pausas configurables**: cada N minutos (2–60) o continuo. Vídeo local: se pausa solo; YouTube y externos: aviso no bloqueante según el reloj. Se puede posponer o pasar a continuo en cualquier momento.
- **Pausa y recuerda sin LLM**: primero se escribe lo recordado; después se muestran las propias notas, marcas y los segmentos de transcripción de ese tramo (si existen) y el usuario se autoevalúa.
- **Predicción** con comprobación posterior (acertada, parcial, no).
- Las actividades no crean evidencia de capacidad (igual que "estudiada" en Focus); la evidencia sigue saliendo de la práctica con tarjetas.

Fuera de alcance: consolidación final y seguimiento (cambio 4), grabación de audio (resumen oral = texto o marcar "hecho en voz alta"; el micrófono sería un cambio de permisos), IA, evaluación automática de respuestas abiertas.

## Capabilities
### New Capabilities
- `video-sessions`: sesión, notas, catálogo de actividades, pausas, actividades activas y por dominio.

## Impact
Migraciones 0018 (catálogo) y 0019 (sesiones, notas, actividades, `video_timestamp.session_id`). `domain/video_session.rs`, `db/video_sessions.rs`, `commands/video_sessions.rs`. Frontend: `src/lib/ipc/videoSessions.ts`, `src/features/video/` (sesión, paneles), sección "Vídeo" en el shell.

## Sensibilidad
- Datos/esquema: sí — tablas nuevas de catálogo, sesiones, eventos, notas y actividades.
- Migraciones: sí — 0018 y 0019.
- Permisos/capabilities: no — solo comandos propios; sin micrófono.
- Seguridad (CSP, updater, secretos, privacidad): no — todo local.
