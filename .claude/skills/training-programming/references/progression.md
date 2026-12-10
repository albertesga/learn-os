# Progresión de referencia (doble progresión con RIR)

Convenciones de producto (no son cifras de guía; deben estar parametrizadas y marcadas como tales):
- Rango de reps objetivo por ejercicio, p. ej. 6–10.
- Si **todas** las series alcanzan el tope del rango con RIR ≥ objetivo → subir carga el siguiente día de ese ejercicio.
- Incremento: el menor disponible ≥ 2,5 % de la carga (tren superior) o ≥ 5 % (tren inferior), redondeado al incremento de discos del usuario (por defecto 2,5 kg barra / 2 kg mancuerna).
- Si alguna serie queda por debajo del mínimo del rango con RIR 0 dos sesiones seguidas → mantener o bajar 5–10 % y revisar fatiga.
- Nunca subir carga y series a la vez.

Respaldo conceptual: sobrecarga progresiva [ACSM-RT-2026], [NSCA-ESS-5]; autorregulación por RIR [HELMS-RIR-2016]. Los porcentajes exactos son configuración de producto.

## Casos de prueba que debe cumplir el motor (Rust, `cargo test`)
1. 3×10 @100 kg sentadilla, rango 6–10, RIR objetivo 2, RIR real 2 en todas → siguiente: 3×6–10 @105 kg.
2. Press banca 3×10 @60 kg, RIR real 3 → siguiente @62,5 kg (2,5 % = 1,5 kg → redondeado al disco disponible 2,5 kg).
3. 3×(10,9,7) @100 kg con RIR 0 en la última → mantener 100 kg.
4. Dos sesiones seguidas con una serie <6 reps a RIR 0 → proponer 90–95 kg.
5. Carga propuesta > e1RM actual → error de validación.
