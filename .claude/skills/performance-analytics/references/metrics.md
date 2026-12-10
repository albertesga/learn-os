# Definiciones de métricas

| Métrica | Definición | Mínimo de datos | Fuente |
|---|---|---|---|
| Volumen-carga | Σ series × reps × carga (kg) por sesión/semana/ejercicio | 1 sesión | [NSCA-ESS-5] |
| Series efectivas por grupo | Σ series; primarios ×1, secundarios ×0,5 (convención de producto) | 1 semana | Convención; volumen semanal como variable de [ACSM-RT-2026] |
| e1RM | Epley por defecto (reps 1–10); mejor valor de la sesión | 1 serie válida | [EPLEY-1985] (ver `fitness-assessments`) |
| Tendencia e1RM | Pendiente de regresión lineal (kg/semana) | ≥4 sesiones en ≥3 semanas | Convención |
| PR | Mayor carga para un nº de reps dado, o mayor e1RM, por ejercicio | — | Convención |
| Carga de sesión (sRPE) | RPE CR-10 de la sesión × duración (min) en UA | 1 sesión | [FOSTER-SRPE-2001], [BORG-1982] |
| Monotonía | media diaria de carga semanal / DE diaria | 7 días | [FOSTER-MONO-1998] |
| Strain | carga semanal × monotonía | 7 días | [FOSTER-MONO-1998] |
| ACWR (orientativo) | carga aguda (7 d) / crónica (28 d) | 28 días | [GABBETT-2016]; limitaciones [IMPELLIZZERI-2020] |
| Fitness-fatiga (orientativo) | Modelo de impulso-respuesta de Banister | ≥6 semanas | [BANISTER-1976] |
| Error típico | DE de las diferencias entre test-retest / √2 | 2 tests repetidos | [HOPKINS-2000] |
| Cambio mínimo relevante | 0,2 × DE entre sujetos | referencia poblacional o propia | [HOPKINS-2009] |

Casos de prueba sugeridos (Rust):
- Volumen-carga de 3×5 @100 kg + 2×8 @60 kg = 1500 + 960 = 2460 kg.
- sRPE: RPE 7 × 60 min = 420 UA.
- Monotonía con cargas diarias [300, 0, 300, 0, 300, 0, 0] → media 128,57; DE poblacional 148,46 → 0,87 (documentar si se usa DE muestral o poblacional y mantenerlo).
