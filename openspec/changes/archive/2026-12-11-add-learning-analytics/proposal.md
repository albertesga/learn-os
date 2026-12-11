## Why
Primer cambio de la Fase 10. El usuario necesita ver qué ha aprendido, recordado y puede hacer, por dominio y sin números únicos engañosos: panel principal, analíticas de Inglés, Historia, Retórica y Humor, vista transversal y comparaciones históricas con incertidumbre explícita.

## What Changes
- Módulo de dominio Rust `domain/analytics/` (puro, con tests): definiciones de indicadores, ventanas temporales (7 d, 30 d, 90 d, 6 m, 1 a, todo), periodo previo vs actual, cambio absoluto, tendencia e incertidumbre (intervalos de Wilson/Newcombe y mínimos de observaciones comparables).
- Consultas de solo lectura en `db/analytics.rs` sobre los registros existentes (tarjetas, evidencias, `practice_attempt`, revisiones, sesiones Focus/vídeo) y, cuando existan, sesiones de audio (Fase 7) y metas/calendario/grafo (Fase 9) mediante proveedores opcionales: sin la fuente, el indicador muestra "sin datos", no 0.
- Pantallas: Panel principal, Analítica por dominio (Inglés, Historia, Retórica, Humor, dominios personalizados con indicadores genéricos), Vista transversal, selector de periodo.
- Siembra de referencias nuevas en el registro de evidencia (migración de datos) enlazadas a los métodos de medición, para que sean accesibles desde las metodologías.
- Comandos IPC de solo lectura.

Fuera de alcance: informes (cambio 2), exportación/copia (cambio 3), adaptadores (cambio 4), puntuaciones globales o de "nivel" de inglés, cualquier cálculo en el frontend.

## Capabilities
### New Capabilities
- `learning-analytics`

### Modified Capabilities
(ninguna)

## Dependencias
Fase 9 (metas, calendario "planificado", grafo) y Fase 7 (audio, minutos de speaking) no están en main. Se implementa con proveedores opcionales; los indicadores que dependen de ellas se activan al integrarse. No se programa hasta OK de Tito.

## Sensibilidad
- Datos/esquema: sí — solo lectura de datos existentes; una migración de datos para referencias.
- Migraciones: sí — migración de siembra de referencias (número tras las de Fases 9 y 7).
- Permisos/capabilities: no — comandos propios, sin plugins nuevos.
- Seguridad (CSP, updater, secretos, privacidad): no — todo local; la privacidad del audio se trata en el cambio 3.
