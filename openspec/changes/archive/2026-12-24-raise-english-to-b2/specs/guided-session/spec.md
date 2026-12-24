## ADDED Requirements

### Requirement: English sessions end speaking
En Inglés, Usa SHALL ser una tarea oral cuando haya una para los temas de la sesión o el nivel declarado sea B1 o superior. SHALL preferir una tarea del tema de las tarjetas nuevas y después de los temas repasados. El tiempo de habla SHALL depender de la duración de la sesión. La sesión de 20 minutos SHALL pedir además dos frases escritas. Sin tarea adecuada, SHALL mantenerse la producción escrita.

#### Scenario: Sesión con un tema del programa
- **WHEN** el usuario hace una sesión de 12 minutos con tarjetas nuevas de "Defender una opinión"
- **THEN** el último paso es una tarea oral de ese tema con 75 segundos para hablar

#### Scenario: Sesión larga
- **WHEN** la sesión de Inglés es de 20 minutos
- **THEN** Usa pide dos frases escritas y después una tarea oral de 90 segundos

#### Scenario: Principiante
- **WHEN** el perfil no declara nivel y la sesión es de "Supervivencia"
- **THEN** la sesión termina con dos frases escritas

### Requirement: Warm-ups that match the level
En Reconoce, con nivel de Inglés declarado B1 o superior, la sesión SHALL usar "Dilo en inglés" en lugar de "Ordena la frase".

#### Scenario: Nivel B1
- **WHEN** el perfil declara B1 en Inglés y hay tarjetas nuevas con ejemplo traducido
- **THEN** los calentamientos incluyen "Dilo en inglés" y nunca "Ordena la frase"
