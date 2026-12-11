## 1. Datos y dominio
- [x] 1.1 Migración 0026 (registro de tipos + semilla, entradas, eventos, ajustes, descansos, triggers); tests de migración e inmutabilidad.
- [x] 1.2 `domain/calendar.rs`: validación, siguiente día de estudio, agrupación por día/semana/mes; tests por escenario.

## 2. Backend e IPC
- [x] 2.1 `db/calendar.rs`: CRUD de entradas con eventos, ajustes y descansos; tests Rust.
- [x] 2.2 `get_calendar`: consulta de realizadas y derivadas (repasos, habilidades, seguimientos, metas, aplazadas); tests Rust.
- [x] 2.3 Comandos IPC y wrappers TS con Zod; tests Vitest.

## 3. UI
- [x] 3.1 Pantalla Plan: vistas Día/Semana/Mes y navegación; tests de componente.
- [x] 3.2 Planificar/editar/mover/marcar entradas, iniciar sesión desde la entrada, "no realizada" neutral; tests de componente.
- [x] 3.3 Ajustes de tiempo (máximo de sesión, descansos, enlaces a presupuesto del perfil); tests de componente.

## 4. Verificación
- [x] 4.1 `scripts/verify.sh`, `openspec validate --all --strict`.
