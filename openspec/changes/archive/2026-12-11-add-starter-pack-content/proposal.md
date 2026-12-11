## Why
`add-starter-path` crea el mecanismo; falta el contenido: tarjetas concretas, ordenadas y repartidas por todos los temas de cada dominio, para que el primer día haya algo útil que estudiar sin escribir nada ni usar IA.

Depende de `add-starter-path` (formato `learn-os.starter-pack` v1).

## What Changes
- Cuatro archivos del paquete `core` (≈365 tarjetas), con el mapa de módulos de `design.md`:
  - **Inglés** (120): 12 módulos × 10 tarjetas, de menor a mayor nivel orientativo (A1 → C1), priorizando lo de más uso y los errores típicos de hispanohablantes.
  - **Historia** (132): 11 épocas × 3 etapas × 4 tarjetas, de la Prehistoria a 1991; cada etapa es un módulo separable.
  - **Retórica** (64): 8 módulos × 8 técnicas concretas.
  - **Humor** (49): 7 módulos × 7 técnicas concretas.
- Cada tarjeta trae definición corta, explicación, ejemplos, campos de su tipo y **al menos dos preguntas de recuperación** (para el motor de repaso), sin evidencias.
- **Política de verificación**: hechos históricos con fecha y fuente de referencia comprobada durante la redacción; definiciones de retórica con fuente; técnicas de humor rotuladas como heurística práctica del oficio. Lo que no se pueda comprobar no se publica (o se marca `TODO(verify)` y queda fuera del paquete).
- Tests de calidad del contenido sobre el paquete compilado.

Fuera de alcance: audio de pronunciación, vídeos, ejercicios generados, evaluación de nivel, contenido de dominios personalizados.

## Capabilities
### New Capabilities
(ninguna)

### Modified Capabilities
- `starter-path`: requisitos de cobertura y calidad del contenido del paquete `core`.

## Impact
`src-tauri/starter-pack/{english,history,rhetoric,humor}.json`, tests en `domain/starter_pack_tests.rs`. Sin cambios de esquema.

## Sensibilidad
- Datos/esquema: no — solo contenido estático; el esquema lo añade `add-starter-path`.
- Migraciones: no.
- Permisos/capabilities: no.
- Seguridad (CSP, updater, secretos, privacidad): no.
