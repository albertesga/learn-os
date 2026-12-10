## 1. Dominio
- [ ] 1.1 `domain/analytics/period.rs`: ventanas, periodo previo y agrupación por zona horaria. Test: límites y cambio de horario.
- [ ] 1.2 `domain/analytics/stats.rs`: Wilson, diferencia de Newcombe (verificar fórmulas `TODO(verify)`), mínimos y estados de tendencia. Test: casos tabulados y datos insuficientes.
- [ ] 1.3 `domain/analytics/metrics.rs`: definiciones de indicadores (kind, unidad, fuente) y rúbricas por dimensión. Test: sin agregados, NoData.
## 2. Datos
- [ ] 2.1 `db/analytics.rs`: consultas de solo lectura por dominio y tipo; proveedores opcionales (audio, metas, calendario). Test con BD en memoria.
- [ ] 2.2 Migración de siembra de referencias + enlaces a métodos; actualizar `sources.md`. Test: migración sobre BD con datos conserva registros.
- [ ] 2.3 Comandos IPC y wrappers `src/lib/ipc/analytics.ts`.
## 3. UI
- [ ] 3.1 Panel principal y selector de periodo (Recharts; skill dataviz).
- [ ] 3.2 Analítica por dominio y vista transversal con rótulos de rúbrica y limitaciones.
- [ ] 3.3 Tests de componentes (sin agregados, "datos insuficientes") y prueba offline/preservación de históricos.
