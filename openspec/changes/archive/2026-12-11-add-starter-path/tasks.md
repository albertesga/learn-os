## 1. Datos y dominio
- [x] 1.1 Migración 0031 (`starter_pack_import`, `starter_pack_item`, índices, triggers sin UPDATE/DELETE); tests de migración e inmutabilidad.
- [x] 1.2 `domain/starter_pack.rs`: tipos del formato, parseo a `RawCard`, validación del paquete y cálculo del siguiente módulo; tests por escenario (claves duplicadas, evidencias, orden, siguiente módulo).

## 2. Backend e IPC
- [x] 2.1 `db/starter_pack.rs`: estado de la ruta, vista previa e importación sobre el flujo de la Fase 2, enlace de duplicados; tests Rust (importar módulo, dominio, paquete; duplicado enlazado; sin evidencias).
- [x] 2.2 Orden de la ruta en la selección de tarjetas nuevas de Focus por dominio; test de orden.
- [x] 2.3 Plan diario: `starter_next`/`starter_unimported`, bloque enlazado al tema, motivo y nota; tests de determinismo y escenarios.
- [x] 2.4 Comandos IPC y wrappers TS con Zod; tests Vitest.

## 3. UI
- [x] 3.1 Pantalla "Ruta de inicio": módulos por dominio, progreso por estado, "Empieza por aquí", ver contenido e importar (entero, dominio, módulos) con la vista previa existente; tests de componente.
- [x] 3.2 Aviso de biblioteca vacía en Hoy/Plan y nota de módulo por importar; tests de componente.

## 4. Verificación
- [x] 4.1 `scripts/verify.sh`, `openspec validate --all --strict`, subagente `spec-verifier`.
