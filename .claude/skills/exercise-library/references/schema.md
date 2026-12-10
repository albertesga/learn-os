# Esquema y vocabularios cerrados (v1)

## movementPattern
`squat` · `hinge` · `lunge` · `horizontal_push` · `vertical_push` · `horizontal_pull` · `vertical_pull` · `carry` · `rotation` · `anti_rotation` · `core_flexion` · `isolation_upper` · `isolation_lower` · `locomotion` · `cardio_machine` · `mobility`

## muscles
`quadriceps` · `hamstrings` · `glutes` · `adductors` · `abductors` · `calves` · `chest` · `front_delts` · `side_delts` · `rear_delts` · `lats` · `upper_back` · `traps` · `biceps` · `triceps` · `forearms` · `abs` · `obliques` · `lower_back` · `hip_flexors` · `neck`

## equipment
`barbell` · `dumbbell` · `kettlebell` · `machine` · `cable` · `bodyweight` · `band` · `bench` · `pullup_bar` · `trap_bar` · `ez_bar` · `smith_machine` · `treadmill` · `bike` · `rower` · `none`

## Tipos (TypeScript orientativo; la fuente de verdad será el tipo Rust con serde)
```ts
type Exercise = {
  id: string;                       // slug inglés estable
  name: { es: string; en: string };
  movementPattern: MovementPattern;
  primaryMuscles: Muscle[];         // 1–3
  secondaryMuscles: Muscle[];
  equipment: Equipment[];
  mechanics: 'compound' | 'isolation';
  laterality: 'bilateral' | 'unilateral';
  level: 'beginner' | 'intermediate' | 'advanced';
  loadType: 'external' | 'bodyweight' | 'assisted' | 'time';
  metrics: Array<'reps' | 'loadKg' | 'durationS' | 'distanceM' | 'rpe' | 'rir'>;
  instructions: { es: string[]; en: string[] };
  cues: { es: string[]; en: string[] };
  commonErrors: { es: string[]; en: string[] };
  contraindicationNotes: { es: string; en: string } | null;
  met: { value: number; compendiumCode: string } | null;
  sources: string[];                // IDs de fitness-science/references/sources.md
};
```
