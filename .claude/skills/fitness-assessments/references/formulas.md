# Ecuaciones (copiar literalmente; cada una con su test)

| ID | Ecuación | Unidades | Validez / notas | Fuente |
|---|---|---|---|---|
| epley_1rm | 1RM = w × (1 + r/30) | w en kg, r reps | r ∈ [1,10]; r = 1 → devuelve w | [EPLEY-1985] |
| brzycki_1rm | 1RM = w × 36 / (37 − r) | kg | r ∈ [1,10] | [BRZYCKI-1993] |
| cooper_vo2max | VO2max = (d − 504,9) / 44,73 | d en metros en 12 min; ml·kg⁻¹·min⁻¹ | Esfuerzo máximo: solo si cribado OK | [COOPER-1968] |
| rockport_vo2max | VO2max = 132,853 − 0,0769·W − 0,3877·A + 6,315·S − 3,2649·T − 0,1565·HR | W peso en **libras**, A edad (años), S = 1 hombre / 0 mujer, T tiempo en min (decimal), HR FC final (lpm) | 1 milla caminando rápido; convertir kg→lb (×2,20462) | [KLINE-1987] |
| tanaka_hrmax | FCmáx = 208 − 0,7·edad | lpm | Estimación poblacional | [TANAKA-2001] |
| jp3_men_bd | DC = 1,10938 − 0,0008267·Σ + 0,0000016·Σ² − 0,0002574·edad | Σ pliegues pecho+abdomen+muslo (mm) | Hombres adultos | [JP-1978] |
| jp3_women_bd | DC = 1,0994921 − 0,0009929·Σ + 0,0000023·Σ² − 0,0001392·edad | Σ tríceps+suprailiaco+muslo (mm) | Mujeres adultas | [JPW-1980] |
| siri_bf | %GC = (495 / DC) − 450 | % | Conversión densidad→% grasa | [SIRI-1961] |

## Ejemplos numéricos para tests
- epley_1rm(100, 5) = 116,67 · brzycki_1rm(100, 5) = 112,5 · epley_1rm(80, 1) = 80
- cooper_vo2max(2400) = 42,37
- tanaka_hrmax(40) = 180
- rockport: W = 170 lb, A = 35, S = 1, T = 14,0, HR = 130 → 132,853 − 13,073 − 13,5695 + 6,315 − 45,7086 − 20,345 = 46,47
- siri_bf(1,060) = 16,98

Nota de verificación: coeficientes según las publicaciones originales tal como se reproducen en ACSM GETP y NSCA Essentials; antes de cerrar la implementación, cotejar cada fila con [ACSM-GETP-12] y dejar constancia en la spec (TODO(verify) hasta entonces).
