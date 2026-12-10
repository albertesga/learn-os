## 1. Frontend
- [ ] 1.1 Crear proyecto Vite React TS (strict) con Tailwind, shadcn/ui, Lucide, Zustand, Zod, TanStack Query; scripts `lint`, `typecheck`, `test` (Vitest) en verde con un test de humo del layout.

## 2. Backend Tauri
- [ ] 2.1 Añadir `src-tauri` (Tauri 2), ventana `main`, capability `main.json` con `core:default` y CSP; verificar con `cargo check` y `cargo clippy -D warnings`.
- [ ] 2.2 `AppError` con serialización `{kind, message}`; test unitario de serialización.

## 3. Base de datos
- [ ] 3.1 Apertura de SQLite en `app_data_dir`, pragmas y migraciones con `rusqlite_migration` (0001 `app_meta`); tests: BD nueva, BD existente conserva filas, migración fallida revierte.

## 4. IPC
- [ ] 4.1 Comando `app_info` + wrapper tipado `src/lib/ipc/app.ts` con validación Zod; test Rust del comando y test Vitest con IPC mockeado.

## 5. Calidad
- [ ] 5.1 `scripts/verify.sh` en verde localmente; actualizar README con cómo arrancar la app.
