# Ejemplos de referencia (patrones, no código de la app)

## Error serializable
```rust
#[derive(Debug, thiserror::Error)]
pub enum AppError {
    #[error("validation: {0}")]
    Validation(String),
    #[error("not found: {0}")]
    NotFound(String),
    #[error(transparent)]
    Db(#[from] rusqlite::Error), // o sqlx::Error según la decisión de la spec
}

impl serde::Serialize for AppError {
    fn serialize<S: serde::Serializer>(&self, s: S) -> Result<S::Ok, S::Error> {
        use serde::ser::SerializeStruct;
        let kind = match self { Self::Validation(_) => "validation", Self::NotFound(_) => "notFound", Self::Db(_) => "db" };
        let mut st = s.serialize_struct("AppError", 2)?;
        st.serialize_field("kind", kind)?;
        st.serialize_field("message", &self.to_string())?;
        st.end()
    }
}
```

## Comando fino
```rust
// src-tauri/src/commands/workouts.rs
#[tauri::command]
pub async fn log_set(db: tauri::State<'_, crate::db::DbState>, input: LogSetInput) -> Result<SetId, AppError> {
    input.validate()?;                       // reglas de dominio
    crate::db::sets::insert(&db, input).await // persistencia
}
```

## Wrapper tipado en el front
```ts
// src/lib/ipc/workouts.ts
import { invoke } from '@tauri-apps/api/core';
export type AppError = { kind: 'validation' | 'notFound' | 'db'; message: string };
export const logSet = (input: LogSetInput) => invoke<SetId>('log_set', { input });
```

## Test del wrapper con IPC mockeado (Vitest)
```ts
import { mockIPC, clearMocks } from '@tauri-apps/api/mocks';
afterEach(() => clearMocks());
test('logSet envía el input', async () => {
  mockIPC((cmd, args) => (cmd === 'log_set' ? 42 : undefined));
  await expect(logSet({ exerciseId: 'back-squat', reps: 5, loadKg: 100 })).resolves.toBe(42);
});
```

## Capability mínima
```json
{
  "$schema": "../gen/schemas/desktop-schema.json",
  "identifier": "main",
  "description": "Ventana principal: solo lo necesario",
  "windows": ["main"],
  "permissions": ["core:default"]
}
```
