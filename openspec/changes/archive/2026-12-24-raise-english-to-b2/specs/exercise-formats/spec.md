## MODIFIED Requirements

### Requirement: Format catalogue
La app SHALL ofrecer dieciséis formatos: los catorce iniciales, "Dilo en inglés" y "Tarea oral", cada uno con su dominio, los datos que necesita y el estado de conocimiento que entrena. Un formato SHALL generarse en el backend desde las tarjetas del usuario y el contenido incluido, sin IA y de forma determinista para una misma semilla.

#### Scenario: Ronda de emparejar
- **WHEN** el usuario abre "Emparejar" con al menos cuatro tarjetas de Inglés con significado
- **THEN** ve cuatro términos y cuatro significados desordenados de sus tarjetas

#### Scenario: Misma semilla
- **WHEN** se genera dos veces "Pistas" con las mismas tarjetas y semilla
- **THEN** las pistas y opciones coinciden

## ADDED Requirements

### Requirement: Speaking tasks
"Tarea oral" SHALL mostrar la situación, la pregunta en inglés, los puntos que cubrir y expresiones útiles; dar tiempo para preparar y para hablar, ambos con cronómetro que se puede pausar o saltar; y solo después enseñar una respuesta modelo que se puede escuchar si hay voz inglesa. SHALL ofrecer repetirla en menos tiempo. El usuario SHALL revisarse con la rúbrica oral, sin nota ni nivel, y el intento SHALL guardarse como producción oral. La app SHALL NOT grabar audio.

#### Scenario: Hacer la tarea
- **WHEN** el usuario termina de hablar
- **THEN** ve la respuesta modelo y el botón para repetirla más corta, y al seguir, los criterios para revisarse

#### Scenario: Modelo oculto
- **WHEN** el usuario todavía está preparando o hablando
- **THEN** la respuesta modelo no aparece

#### Scenario: Desde Practicar
- **WHEN** el usuario pulsa "Tarea oral" en la galería
- **THEN** empieza una tarea, y otra ronda puede proponer una distinta

### Requirement: Say it in English
"Dilo en inglés" SHALL mostrar la traducción de una frase de ejemplo y pedir decirla entera en voz alta antes de ver la frase original. SHALL ser un calentamiento y SHALL NOT crear evidencia.

#### Scenario: Decir y comparar
- **WHEN** el usuario dice la frase y pulsa "Ver respuesta"
- **THEN** ve la frase en inglés, puede escucharla e indica si le salió, y el historial de la tarjeta no cambia
