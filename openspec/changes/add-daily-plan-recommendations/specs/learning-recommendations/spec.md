## ADDED Requirements

### Requirement: Transparent rule-based recommendations
Cada recomendación SHALL generarse por una regla con clave estable, estar acompañada de la explicación de la regla y de los datos concretos que la activan, e incluir una acción (abrir repaso, práctica, tarjeta, fuente, grafo o meta). El sistema SHALL NOT usar IA ni puntuaciones; SHALL ser determinista.

#### Scenario: Ver la regla
- **WHEN** el usuario abre una recomendación
- **THEN** ve el nombre de la regla, su condición y los datos que la cumplen

### Requirement: Rule set
El sistema SHALL implementar siete reglas con clave estable y umbrales configurables (convenciones del producto): `overdue_review`, `receptive_only_vocabulary`, `timeline_reconstruction`, `skill_stale`, `connect_concepts`, `revisit_source` y `goal_pace`. Cada regla SHALL definir su condición, su sujeto y su acción en `design.md`.

#### Scenario: Vocabulario solo receptivo
- **WHEN** 8 expresiones de Inglés se han recuperado solo con reconocimiento y ninguna con producción oral
- **THEN** se recomienda practicar su uso hablado, indicando esas 8 tarjetas y la regla

#### Scenario: Reconstruir cronología
- **WHEN** el tema "República romana" tiene 6 acontecimientos con fecha y ningún intento de cronología en 14 días
- **THEN** se recomienda reconstruir la cronología con esos acontecimientos

#### Scenario: Conectar conceptos
- **WHEN** dos tarjetas comparten un tema y no tienen relación tipada
- **THEN** se propone conectarlas abriendo el formulario de relación sin crear nada; la relación solo existe si el usuario la guarda

#### Scenario: Revisitar fuente
- **WHEN** una tarjeta en "necesita organización" cita una fuente
- **THEN** se recomienda revisar la fuente en el punto citado (página o marca de tiempo si hay)

#### Scenario: Meta con ritmo bajo
- **WHEN** una meta necesita 10 unidades por semana y el ritmo de las últimas 2 semanas es 4
- **THEN** se muestra la información en tono neutral sin calificarla como fallo ni mostrar retraso acumulado

### Requirement: Rule conditions
`overdue_review`: hay repasos vencidos (con los días del más antiguo). `receptive_only_vocabulary`: tarjetas de Inglés con recuperación de reconocimiento o significado y sin intentos de producción oral. `timeline_reconstruction`: al menos 5 acontecimientos con fecha histórica en un dominio o tema y ningún intento de cronología en 14 días. `skill_stale`: plan de habilidad activo sin práctica en el intervalo esperado más 7 días. `connect_concepts`: tarjetas del mismo tema o con la relación simple de la Fase 2 sin relación tipada en el grafo. `revisit_source`: tarjeta incompleta (sin explicación propia o en "necesita organización") con una fuente citada. `goal_pace`: meta con fecha límite cuyo progreso va por debajo del ritmo necesario.

#### Scenario: Regla sin datos
- **WHEN** ninguna condición se cumple
- **THEN** no se muestra ninguna recomendación y se indica que no hay sugerencias hoy

### Requirement: Dismiss and snooze
El usuario SHALL poder descartar una recomendación (no vuelve a salir para ese sujeto mientras no cambien los datos que la activan) o posponerla hasta una fecha. El registro SHALL ser append-only. Descartar SHALL NOT afectar al plan ni a los repasos.

#### Scenario: Posponer
- **WHEN** el usuario pospone una recomendación una semana
- **THEN** no aparece durante 7 días y reaparece si la regla sigue cumpliéndose

### Requirement: Recommendation limits
La lista de hoy SHALL mostrar como máximo 7 recomendaciones, ordenadas por reglas fijas documentadas (vencidos, habilidades, metas con fecha, resto) y por id como desempate, sin puntuación global.

#### Scenario: Muchas reglas activas
- **WHEN** las siete reglas se cumplen para muchos sujetos
- **THEN** se muestran 7 como máximo con un enlace "Ver más" ordenado igual
