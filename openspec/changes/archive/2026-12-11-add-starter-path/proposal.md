## Why
Con la biblioteca vacía la app no dice por dónde empezar ni qué tarjetas hacer: el plan diario (Fase 9) solo reparte tiempo entre material que ya existe. Tito pide una ruta de inicio concreta, con todos los temas de cada dominio distribuidos en orden, sin depender de un LLM.

Primer cambio de la ruta de inicio. El contenido (tarjetas reales por dominio) va en `add-starter-pack-content`, que depende de este.

## What Changes
- **Paquete de inicio** versionado e incluido en el binario (datos estáticos JSON, formato `learn-os.starter-pack` v1): dominios → módulos ordenados → tarjetas ordenadas. Cada módulo lleva tema (ruta de temas anidados), nivel orientativo (Inglés) o época/etapa (Historia), descripción y tarjetas en el formato de tarjeta de `learn-os.knowledge` v1.
- **Pantalla "Ruta de inicio"**: por dominio, los módulos en orden con su estado (no importado, importado con N tarjetas, progreso por estado de las tarjetas) y el siguiente módulo recomendado marcado "Empieza por aquí".
- **Importar entero, por dominio o por módulos** reutilizando el flujo de importación de la Fase 2 (vista previa, duplicados, original inmutable). Las tarjetas entran sin evidencia (Capturado; no cuentan como aprendidas) y con sus temas creados.
- **Orden de la ruta** guardado por tarjeta importada, para que el plan diario y Focus tomen las tarjetas nuevas en ese orden.
- **Plan diario**: el bloque de material nuevo de un dominio con tarjetas de la ruta sin evidencia apunta al módulo en curso (enlace al tema, motivo "Ruta de inicio: módulo X"). Si un dominio no tiene material nuevo y le quedan módulos sin importar, el plan lo dice en una nota con la acción "Importar módulo X" (nunca importa solo).
- Aviso en Hoy/Plan cuando la biblioteca está vacía, con enlace a la ruta.

Fuera de alcance: el contenido de las tarjetas (cambio siguiente), generación con IA, evaluación o certificación de niveles, descarga de paquetes remotos, edición del paquete desde la app (las tarjetas importadas se editan como cualquier otra).

## Capabilities
### New Capabilities
- `starter-path`: paquete de inicio, ruta ordenada por dominio, importación por módulos y orden de la ruta.

### Modified Capabilities
- `daily-plan`: el bloque de material nuevo usa el orden de la ruta y propone el siguiente módulo.

## Impact
Migración 0031 (`starter_pack_import`, `starter_pack_item`). `domain/starter_pack.rs` (formato, validación, siguiente módulo), `db/starter_pack.rs`, `commands/starter_pack.rs`, cambios en `db/planning.rs`, `domain/daily_plan.rs` y `db/focus.rs` (orden de tarjetas nuevas), `src/lib/ipc/starterPack.ts`, `src/features/starter/`. Recursos en `src-tauri/starter-pack/*.json` incluidos con `include_str!`.

## Sensibilidad
- Datos/esquema: sí — dos tablas nuevas y tarjetas creadas por importación.
- Migraciones: sí — 0031.
- Permisos/capabilities: no — comandos IPC propios; el paquete va compilado en el binario (sin acceso a archivos ni recursos de Tauri).
- Seguridad (CSP, updater, secretos, privacidad): no — datos locales, sin red.
