## 1. Datos
- [x] 1.1 Migración 0002 (tablas y triggers de inmutabilidad de `profile_snapshot`); test: BD con datos de 0001 migra y conserva filas; UPDATE/DELETE en snapshots falla.
- [x] 1.2 Migración 0003 (semillas de dominios, opciones, sesiones y disponibilidad); test: 4 dominios y todas las opciones del enunciado presentes, idempotente al rearrancar.
- [x] 1.3 Repositorio `db/profile.rs` (leer/guardar estado completo en transacción + instantánea); test de ida y vuelta y de persistencia reabriendo el archivo de BD.

## 2. Reglas de dominio
- [x] 2.1 `domain/profile_rules.rs`: validaciones (nombre, duraciones permitidas, rangos, ranking sin empates, CEFR, presupuesto vs. asignación, avisos de disponibilidad); tests de cada escenario de la spec.

## 3. IPC
- [x] 3.1 Comandos `get_learning_profile`, `save_learning_profile`, `list_profile_snapshots`; tests Rust.
- [x] 3.2 Comandos `create_custom_domain`, `add_domain_option` con rechazo de duplicados; tests Rust.
- [x] 3.3 Tipos TS + esquemas Zod + wrappers en `src/lib/ipc/profile.ts`; tests Vitest con IPC mockeado.

## 4. UI
- [x] 4.1 Wizard: pasos perfil y dominios (selección, ranking, dominio personalizado); tests de componente (validación, ranking).
- [x] 4.2 Paso configuración por dominio + perfiles Inglés (CEFR global y por subdestreza), Historia, Retórica y Humor (incl. opción personalizada); tests de componente.
- [x] 4.3 Pasos formatos de sesión y disponibilidad/presupuesto con avisos y bloqueo de sobreasignación; tests de componente.
- [x] 4.4 Resumen editable, reanudación por paso y pantalla de perfil tras completar; test de flujo completo con IPC mockeado.

## 5. Verificación
- [x] 5.1 `scripts/verify.sh` en verde y prueba manual `pnpm tauri dev` (reiniciar y comprobar persistencia) documentada en el PR.
