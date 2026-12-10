## 1. Datos y dependencias
- [x] 1.1 Migración 0007 (importaciones inmutables) + crates `csv` y `tauri-plugin-dialog` registrados sin tocar la capability; tests de inmutabilidad.

## 2. Parsers y reglas
- [x] 2.1 Parser Markdown y CSV a tarjetas candidatas con errores por línea/fila; tests por escenario.
- [x] 2.2 Formato JSON v1 (export e import), recálculo de estado por evidencia y duplicados; tests (ida y vuelta, versión desconocida, duplicado exacto/posible/en archivo).

## 3. IPC
- [x] 3.1 Comandos de importación (preview en memoria, commit transaccional, cancelar), exportación con escritura atómica y `check_duplicates`; tests Rust (incl. límite de tamaño).
- [x] 3.2 Tipos TS/Zod + wrappers; tests Vitest.

## 4. UI
- [x] 4.1 Pantalla Importar/Exportar con vista previa y decisiones; aviso de duplicado en el editor; tests de componente.

## 5. Verificación
- [x] 5.1 `scripts/verify.sh` en verde, `spec-verifier` y `tauri-security-auditor`; prueba manual (importar MD/CSV y exportar/reimportar JSON) documentada en el PR.
