## Context
Fases 1 y 2 ya modelan dominios, opciones y tipos de tarjeta como datos. La Fase 3 añade el registro de metodologías, también como datos sembrados en migraciones, para que la UI lo descubra sin condiciones por dominio y para que un dominio nuevo funcione con el motor genérico.

## Goals / Non-Goals
Objetivos: registro completo y consultable; evidencia honesta y visible; motores diferenciados. No objetivos: ejecutar ejercicios (cambio `add-learning-engine-practice`), programar repasos, editar métodos desde la UI.

## Decisions
1. **Registro como datos (SQLite), validado en Rust.** Tablas: `evidence_reference`, `learning_technique`, `learning_engine` (`domain_id` NULL = genérico), `practice_method` (engine, key, label, description, instructions, `content_types_json` = claves de tipo de tarjeta, `techniques_json`, `interaction` = clase de ejercicio genérica, `dimension_key`, `assessment_key`, `review_compatible`, `evidence_strength`, `evidence_statement`, `population_limitations`, `implementation_notes`, `sort_order`), `method_reference` y `technique_reference` (con nota de qué respalda), `session_template` (`steps_json`: claves de método y minutos), `assessment_method` (`criteria_json`), `capability_dimension`. Alternativa descartada: registro en código Rust; impediría añadir motores para dominios nuevos sin recompilar.
2. **Interacción genérica**: cada método declara una clase de interacción (`recall`, `cloze`, `choice`, `ordering`, `structured`, `multi_response`, `oral`, `log`). La UI renderiza por clase, nunca por dominio.
3. **Integridad**: `domain::methodology::validate_registry` comprueba claves únicas, referencias existentes, fuerza válida, método sin referencias ⇒ fuerza `practical_heuristic` o `experimental` y declaración no vacía, tipos de contenido existentes en el dominio, dimensión y evaluación del mismo motor o genéricas. Se ejecuta en un test sobre la BD migrada y al cargar el registro (error `internal` si falla).
4. **Tipos de tarjeta**: 0009 inserta tipos nuevos y actualiza `fields_json` del tipo builtin `rhetoric/argument` añadiendo campos Toulmin (los antiguos se conservan). No se edita 0005.
5. **IPC (solo lectura)**:
   - `get_methodology_registry(domainId: string) -> MethodologyRegistry { engine, isGeneric, techniques, methods, templates, assessments, dimensions, references }`. Errores: `notFound` si el dominio no existe; `internal` si el registro no valida. Para dominios sin motor propio devuelve el genérico.
   - `list_evidence_references() -> EvidenceReference[]`.
   Sin permisos nuevos (comandos propios en `generate_handler!`).
6. **UI**: pestaña "Métodos" con selector de dominio, núcleo común, métodos (insignia de fuerza, técnicas, dimensión, compatibilidad con repaso, limitaciones, notas, referencias) y plantillas. Glosario de fuerzas visible.

## Asignación de evidencia (resumen; detalle en la semilla)
| Técnica / método | Fuerza | Base |
|---|---|---|
| Recuperación | fuerte | [DUNLOSKY-2013], [ROEDIGER-KARPICKE-2006], [RUITENBURG-2026] (escolar, g≈0,37) |
| Espaciado | fuerte | [DUNLOSKY-2013], [CEPEDA-2006], [RUITENBURG-2026] (escolar, g≈0,20) |
| Intercalado | moderada | [DUNLOSKY-2013], [RUITENBURG-2026] (escolar, depende del feedback) |
| Elaboración, autoexplicación | moderada | [DUNLOSKY-2013] |
| Generación de ejemplos | heurística práctica | sin fuente verificada |
| Repetición de tareas (oral) | limitada | [ABDI-TABARI-2025] solo metadatos; [LIU-TANG-2025] es escritura |
| Feedback correctivo | limitada | [GRAHAM-2026] escolar, solo metadatos (cifras de un resumen secundario) |
| Vídeo activo | limitada | [ZHANG-2025] solo metadatos |
| Recuperación significado/forma | fuerte (técnica) | [WEBB-2020] + recuperación |
| Métodos de razonamiento histórico | heurística práctica (marco) | [VANDRIE-VANBOXTEL-2008], [OFSTED-2021] |
| Reconstrucción cronológica | limitada | recuperación + [OFSTED-2021] (escolar) |
| Construcción/mapa de argumentos, contraargumentos, defender lo contrario | heurística práctica | [GONZALEZ-2025] (frecuencia, no eficacia; universitarios), [TOULMIN-1958] (modelo), [GRAHAM-2026] solo metadatos |
| Steelman, defender lo contrario, argumento de un minuto | heurística práctica | sin fuente verificada |
| Métodos de humor | heurística práctica / experimental (improvisación) | [RUCH-HEINTZ-2019], [RUCH-MCGHEE-2014] (solo metadatos), [SIO-2024] (efectos modestos tras ajustar sesgo), [FELSMAN-2026] (solo metadatos) |

## Supuestos
- Los dominios personalizados usan el motor genérico; crear motores propios desde la UI queda fuera.
- Los descriptores CEFR no se copian: solo nombres de escalas y enlace [CEFR-CV-2020], [COE-PHONOLOGY].
- Las dimensiones de Humor (conocimiento de técnicas, generación de ideas, adecuación al contexto, ejecución oral) se inspiran en [ROSENBERG-2026] sin usar sus ítems ni su nombre como test.
- "Compatibilidad con repaso" es un dato del registro; el programador automático llegará en una fase posterior.

## Risks / Trade-offs
- Referencias "solo metadatos" (Zhang, Abdi Tabari, Ruch & McGhee, Felsman) y cifras de Graham de fuente secundaria → marcadas y sin cifras en UI hasta verificarlas.
- Semilla grande en SQL → test de integridad del registro.
