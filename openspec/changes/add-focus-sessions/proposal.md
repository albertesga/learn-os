## Why
Las Fases 2-4 dan material (tarjetas, fuentes, captura) y la Fase 3 da ejercicios sueltos, pero no existe un modo de estudio profundo: una sesión con tiempo, etapas y un registro de lo que se hizo. La sesión Focus es el modo de estudio en casa o en un lugar tranquilo, y debe distinguir el tiempo dedicado del aprendizaje demostrado.

## What Changes
- **Inicio de sesión** desde dominio, tema, tarjeta, cola de repaso, objetivo concreto o plan diario recomendado; duración de 15, 25, 45, 60 min o personalizada.
- **Etapas configurables y opcionales**: calentamiento (repaso), input (estudiar material nuevo), comprensión (explicar con tus palabras), recuperación (sin consultar la fuente), aplicación (producir algo) y reflexión (qué costó). Ninguna sesión obliga a todas.
- **Actividades por dominio** usando los cuatro motores de la Fase 3 (y el genérico para dominios personalizados): cada etapa ofrece los métodos de su motor según un mapa etapa→método que es dato del registro. Se añade el método "Práctica gramatical" al motor de Inglés (el tipo "Regla gramatical" ya existía sin método).
- **Interfaz sin distracciones**: oculta la navegación, temporizador de sesión y de etapa, actividad actual, progreso por etapas, notas, pausa/reanudación (persistidas; sobrevive al cierre de la app) y cierre de sesión. Sin notificaciones ni animaciones.
- **Tarjetas nuevas durante la sesión** con el editor normal de tarjetas; quedan enlazadas a la sesión.
- **Registro de sesión**: fecha, duración planificada y dedicada, dominio, tema, objetivo, conceptos estudiados, conceptos nuevos, repasos, tareas, resultados, reflexión y confianza. El resumen separa "Tiempo dedicado" de "Aprendizaje demostrado" (recuperaciones acertadas, demoradas, producciones) y nunca los combina en una cifra.
- **Historial**: los intentos de la sesión escriben evidencia en las tarjetas (como en la Fase 3) y la sesión queda en un historial de sesiones Focus inmutable una vez cerrada.

Fuera de alcance: programador automático de repasos (la cola usa el "próximo repaso" manual de la Fase 2), sesiones Video y Walk & Talk, pantalla completa nativa del sistema (requeriría permisos de ventana), sonidos o notificaciones, analítica y gráficas de progreso, IA.

## Capabilities
### New Capabilities
- `focus-sessions`: inicio, plan de etapas, ejecución con pausa, enlaces de intentos y tarjetas, cierre, registro e historial de sesiones Focus.

### Modified Capabilities
- `methodology-registry`: requisito nuevo, método de práctica gramatical en el motor de Inglés.

## Impact
Migraciones 0014 (etapas, mapa etapa→método y método gramatical) y 0015 (tablas de sesión). Nuevos `src-tauri/src/domain/focus.rs`, `src-tauri/src/db/focus.rs`, `src-tauri/src/commands/focus.rs`; cambios menores en `db/practice.rs` (ámbito de tarjetas y enlace del intento a la sesión). Frontend: `src/lib/ipc/focus.ts`, `src/features/focus/`, sección "Focus" en el shell, botón en la ficha de tarjeta; `ExerciseRunner` acepta un contexto de sesión.

## Sensibilidad
- Datos/esquema: sí — tablas nuevas de sesiones, eventos, intentos e ítems de sesión; datos de registro (practice_method) nuevos.
- Migraciones: sí — 0014 (registro) y 0015 (sesiones).
- Permisos/capabilities: no — solo comandos propios; sin permisos de ventana ni notificaciones.
- Seguridad (CSP, updater, secretos, privacidad): no — todo local y offline.
