# starter-path Specification

## Purpose

Ruta de inicio sin IA: un paquete de temas y tarjetas incluido en la app (Inglés de A1 a C1, Historia por épocas y etapas, técnicas de Retórica y Humor), importable entero, por dominio o por módulo, que recomienda el siguiente módulo según el progreso y el perfil, y ordena las tarjetas nuevas de Focus y del plan diario. Las tarjetas entran sin evidencia.

## Requirements

### Requirement: Bundled starter pack
La app SHALL incluir en el binario un paquete de inicio versionado en formato `learn-os.starter-pack` v1, un archivo por dominio, con módulos ordenados y tarjetas ordenadas en el formato de tarjeta de `learn-os.knowledge` v1. El paquete SHALL funcionar sin red ni IA y SHALL NOT contener evidencias ni aplicaciones.

#### Scenario: Sin conexión
- **WHEN** el usuario abre la ruta de inicio sin red
- **THEN** ve todos los módulos de los cuatro dominios y puede importarlos

#### Scenario: Paquete inválido
- **WHEN** un archivo del paquete tiene dos módulos con la misma clave o una tarjeta con evidencias
- **THEN** la validación falla en los tests y el paquete no se publica

### Requirement: Ordered path per domain
La pantalla "Ruta de inicio" SHALL mostrar por dominio los módulos en orden, agrupados por época cuando la tengan, con título, nivel orientativo, descripción, número de tarjetas, si está importado, el conteo de sus tarjetas por estado y las opciones del perfil con las que es afín. SHALL marcar el siguiente módulo recomendado con su motivo. El nivel SHALL presentarse como orientativo, nunca como diagnóstico.

#### Scenario: Primer uso
- **WHEN** no se ha importado nada y el perfil no declara nivel de Inglés
- **THEN** el módulo 1 de cada dominio aparece como "Empieza por aquí"

#### Scenario: Módulo en curso
- **WHEN** el módulo 1 de Inglés está importado con 4 de 10 tarjetas sin evidencia
- **THEN** el siguiente recomendado de Inglés sigue siendo el módulo 1

### Requirement: Profile affinity
Cada módulo SHALL declarar sus opciones afines y si es base. El siguiente módulo SHALL elegirse de forma determinista en este orden: módulo empezado con tarjetas pendientes, módulos añadidos sin empezar y, si no hay, módulos sin añadir; dentro de cada grupo, módulos base, nivel de Inglés, importancia de sus opciones y orden de la ruta. Desde B1 con un objetivo más alto, los que llevan a él SHALL competir juntos, estén o no añadidos. SHALL mostrar el motivo.

#### Scenario: Interés en Roma
- **WHEN** el perfil marca "Civilización romana" con importancia 5 y "Edad Media" con 2, y ya está importado el módulo base de Historia
- **THEN** se recomienda la primera etapa de Roma con el motivo "Afín a tu interés Civilización romana (importancia 5)"

#### Scenario: En curso antes que afín
- **WHEN** hay un módulo empezado con tarjetas pendientes y otro más afín sin importar
- **THEN** se sigue recomendando el módulo en curso

#### Scenario: Toda la biblioteca añadida
- **WHEN** el usuario declara nivel B2, tiene todos los temas de Inglés añadidos y no ha empezado ninguno
- **THEN** se recomienda un tema cuyo tramo incluye B2 y no el primero de la ruta

#### Scenario: Programa nuevo con la biblioteca antigua
- **WHEN** el usuario declara nivel B1 y objetivo B2, tiene añadidos todos los temas de la versión anterior y no declara intereses
- **THEN** se recomienda el primer tema del programa "De B1+ a B2" y empezar la sesión lo añade

### Requirement: English level floor
Los módulos de Inglés cuyo nivel orientativo queda por debajo del nivel actual declarado en el perfil SHALL mostrarse como "repaso opcional" y SHALL NOT recomendarse; seguirán siendo importables. Si el perfil declara nivel actual B1 o superior y un objetivo más alto, SHALL tratarse igual a los módulos cuyo tramo no pasa del nivel actual, aunque estén empezados.

#### Scenario: Nivel B1 de inglés
- **WHEN** el perfil declara nivel actual B1 en Inglés y ningún objetivo superior
- **THEN** los módulos A1 y A2 aparecen como "repaso opcional" y se recomienda, entre los módulos cuyo tramo incluye B1, el de mayor afinidad (en empate, el primero de la ruta)

#### Scenario: De B1 a B2
- **WHEN** el perfil declara nivel actual B1 y objetivo B2
- **THEN** los módulos que acaban en A1, A2 o B1 aparecen como "repaso opcional" y se recomienda uno cuyo tramo empieza en B1 o antes y pasa de B1

#### Scenario: Tema empezado por debajo del objetivo
- **WHEN** el usuario tiene a medias un módulo A2–B1 y declara nivel B1 con objetivo B2
- **THEN** se recomienda un módulo que lleva a B2 y los repasos del módulo empezado siguen saliendo cuando vencen

### Requirement: Import whole, by domain or by module
El usuario SHALL poder importar el paquete entero, un dominio o módulos sueltos, ver antes el contenido de un módulo y pasar por la vista previa de importación de la Fase 2 (duplicados, avisos, decisión por tarjeta). La importación SHALL ser una transacción y SHALL conservar el original como cualquier importación.

#### Scenario: Importar un módulo
- **WHEN** el usuario importa el módulo "Roma · Monarquía y República"
- **THEN** se crean sus tarjetas con el tema Ruta de inicio · Historia › 03 · Roma › Monarquía y República y la importación queda en el historial

#### Scenario: Ya tenía la tarjeta
- **WHEN** el usuario ya tenía "give up" (Inglés, phrasal verb) e importa el módulo que la incluye
- **THEN** la vista previa la marca como duplicado, no la crea y enlaza su tarjeta existente a la ruta

### Requirement: Imported starter cards have no evidence
Las tarjetas importadas desde el paquete SHALL entrar sin evidencias, con el estado que permitan las reglas de la Fase 2 (Capturado si no hay explicación propia), y SHALL NOT contar como aprendidas en analíticas, metas ni plan.

#### Scenario: Recién importadas
- **WHEN** el usuario importa el dominio Retórica entero
- **THEN** todas sus tarjetas están en Capturado y las analíticas no muestran ninguna consolidada

### Requirement: Path order for new cards
El sistema SHALL guardar para cada tarjeta importada desde el paquete su módulo y su posición. Al elegir tarjetas nuevas de un dominio, SHALL tomar primero las de la ruta en el orden de módulos de la versión actual del paquete y después el resto por antigüedad. Los módulos por debajo del nivel declarado SHALL ir después de los demás.

#### Scenario: Focus por dominio
- **WHEN** el usuario inicia Focus en Inglés con 30 tarjetas nuevas de la ruta y 5 propias
- **THEN** las primeras tarjetas nuevas son las de la ruta en el orden del paquete

#### Scenario: Tema intercalado en una versión nueva
- **WHEN** una versión nueva coloca un tema antes de otro ya añadido y el usuario lo añade
- **THEN** sus tarjetas nuevas salen antes que las del otro tema

### Requirement: Pack versions never overwrite cards
Una versión nueva del paquete SHALL mostrar sus módulos nuevos como no importados y SHALL NOT modificar tarjetas ya importadas ni su historial.

#### Scenario: Versión nueva con un módulo más
- **WHEN** la app se actualiza con un paquete que añade un módulo de Humor
- **THEN** ese módulo aparece sin importar y las tarjetas de Humor existentes no cambian

### Requirement: Empty library prompt
Si la biblioteca no tiene tarjetas, Hoy SHALL proponer la primera sesión del tema recomendado de la ruta, con el botón "Empezar sesión".

#### Scenario: Biblioteca vacía
- **WHEN** el usuario termina la bienvenida y la biblioteca está vacía
- **THEN** ve la primera sesión propuesta y puede empezarla con una pulsación

### Requirement: Core pack coverage
El paquete `core` SHALL cubrir los cuatro dominios iniciales con el mapa de módulos de `design.md`, agrupados en bloques con nombre: Inglés de A1 a C1 por situación, Historia desde la Prehistoria hasta el siglo XXI con temas de fuera de Europa, Retórica del argumento al escenario y Humor de la técnica al oficio.

#### Scenario: Ver la ruta de Historia
- **WHEN** el usuario abre la ruta de Historia
- **THEN** ve las épocas en orden cronológico, cada una con sus etapas, que puede empezar por separado, y al final el bloque de Asia, África y América

#### Scenario: Ver la ruta de Inglés
- **WHEN** el usuario abre la ruta de Inglés
- **THEN** ve los temas en bloques con nombre y nivel orientativo creciente

### Requirement: Card quality rules
Cada tarjeta del paquete SHALL tener título, definición corta, explicación, al menos un ejemplo y al menos dos preguntas de recuperación distintas con respuesta. Las tarjetas de Historia SHALL tener fecha histórica con precisión y certeza y al menos una fuente de referencia. Las técnicas de Humor SHALL rotularse como heurística práctica.

#### Scenario: Tarjeta sin preguntas
- **WHEN** una tarjeta del paquete tiene una sola pregunta
- **THEN** el test de calidad del paquete falla indicando su `uid`

#### Scenario: Acontecimiento sin fecha
- **WHEN** una tarjeta de Historia no tiene fecha o fuente
- **THEN** el test de calidad falla y la tarjeta no se publica

### Requirement: Unverified content excluded
El contenido que no se haya podido comprobar SHALL NOT incluirse en el paquete; cualquier marca `TODO(verify)` en un archivo del paquete SHALL hacer fallar los tests.

#### Scenario: Marca pendiente
- **WHEN** un archivo del paquete contiene "TODO(verify)"
- **THEN** `cargo test` falla

### Requirement: Path as main learning screen
La sección Aprender SHALL mostrar el camino de un dominio como una secuencia visual de temas con tres situaciones (hecho, en curso, por empezar) y el tema recomendado destacado con su motivo. Un tema SHALL contar como hecho cuando todas sus tarjetas tienen al menos una recuperación acertada. Ningún tema SHALL estar bloqueado.

#### Scenario: Saltar adelante
- **WHEN** el usuario abre un tema que no es el recomendado
- **THEN** puede ver sus tarjetas y empezar una sesión con él

### Requirement: Add module on entry
Pulsar "Empezar" en un tema sin importar SHALL añadir todas sus tarjetas en una transacción con las reglas de importación existentes, enlazando los duplicados a la tarjeta del usuario sin modificarla, y SHALL continuar con la sesión sin pantallas intermedias.

#### Scenario: Tema nuevo
- **WHEN** el usuario pulsa "Empezar" en un tema sin importar de 10 tarjetas, una de las cuales ya tenía
- **THEN** se crean 9 tarjetas, la suya queda enlazada sin cambios y empieza la sesión

#### Scenario: Error al añadir
- **WHEN** la importación falla
- **THEN** no se crea ninguna tarjeta y se muestra el motivo con la opción de reintentar

### Requirement: No repeated content
Dos tarjetas del mismo dominio y tipo SHALL NOT compartir título, y dos tarjetas de Inglés SHALL NOT enseñar la misma expresión con el mismo significado.

#### Scenario: Título repetido
- **WHEN** dos temas de Retórica incluyen la tarjeta "Metáfora" del mismo tipo
- **THEN** el test de calidad falla indicando los dos `uid`

### Requirement: Stable identities across versions
Una versión nueva del paquete SHALL conservar la clave de los módulos y el `uid` de las tarjetas publicadas, aunque cambie su posición en la ruta.

#### Scenario: Tema nuevo intercalado
- **WHEN** la versión nueva coloca un tema nuevo entre dos ya publicados
- **THEN** los temas ya añadidos siguen apareciendo como añadidos con su avance

### Requirement: Fill the library in one tap
La Biblioteca SHALL mostrar cuántos temas y tarjetas de la ruta faltan por añadir en los dominios del usuario y SHALL ofrecer añadirlos todos con una pulsación, en una transacción y con las reglas de duplicados existentes. Añadirlos SHALL NOT cambiar los límites diarios ni contar como aprendido.

#### Scenario: Biblioteca vacía
- **WHEN** el usuario abre la Biblioteca sin tarjetas y pulsa "Añadir todos los temas"
- **THEN** se añaden todas las tarjetas de sus dominios sin evidencia y el aviso desaparece

#### Scenario: Ya estaba todo
- **WHEN** no falta ningún tema por añadir
- **THEN** la Biblioteca no muestra el aviso

#### Scenario: Error al añadir
- **WHEN** la importación falla
- **THEN** no se crea ninguna tarjeta y se muestra el motivo con la opción de reintentar

### Requirement: Shared sources
Al importar tarjetas, una fuente con el mismo tipo, título y URL que otra ya guardada SHALL reutilizarse en lugar de duplicarse.

#### Scenario: Misma página en cinco tarjetas
- **WHEN** se importa un tema con cinco tarjetas que citan la misma página
- **THEN** la Biblioteca guarda una fuente citada por cinco tarjetas

### Requirement: Path in folding blocks
El camino de un dominio SHALL dividirse en sus bloques (épocas en Historia, etapas en los demás). Cada bloque SHALL mostrar título, número de temas, avance en tarjetas recordadas y, si sus temas lo tienen, el nivel orientativo que cubre. Al abrir el camino SHALL verse desplegado solo el bloque del tema recomendado; el usuario SHALL poder abrir y cerrar cualquiera.

#### Scenario: Abrir el camino
- **WHEN** el usuario abre Historia y el tema recomendado es de "Roma"
- **THEN** ve los 13 bloques con su avance y solo "Roma" muestra sus temas

#### Scenario: Mirar otro bloque
- **WHEN** el usuario pulsa la cabecera de "Siglo XIX"
- **THEN** se despliegan sus temas y puede entrar en cualquiera

#### Scenario: Niveles en Inglés
- **WHEN** un bloque de Inglés tiene temas A1 y A1–A2
- **THEN** su cabecera indica "A1–A2" y los temas no repiten el nivel

### Requirement: Documentaries in a topic
La página de un tema SHALL mostrar los documentales que lo acompañan con título, canal, duración, idioma, nota y votos si los tienen y qué cuentan, y SHALL permitir verlos sin salir del tema a buscarlos. Un tema sin documentales SHALL NOT mostrar la sección.

#### Scenario: Tema con documental
- **WHEN** el usuario abre un tema con dos documentales
- **THEN** ve los dos con su duración e idioma y un botón "Ver con pausas" en cada uno

#### Scenario: Tema sin documental
- **WHEN** el tema no tiene ninguno
- **THEN** la página muestra solo sus tarjetas

### Requirement: Specific topics with a documentary
El paquete incluido SHALL ofrecer temas específicos además de los generales, y cada bloque de Historia SHALL tener al menos un documental. Los temas ya publicados SHALL conservar su clave y sus tarjetas.

#### Scenario: Bloques con documental
- **WHEN** se revisa el catálogo incluido
- **THEN** cada bloque de Historia tiene al menos un documental y cada área al menos diez vídeos gratuitos

#### Scenario: Actualizar la app
- **WHEN** el usuario ya había añadido temas y actualiza la app
- **THEN** sus tarjetas y su historial siguen igual y los temas nuevos aparecen para añadir

### Requirement: Programme from B1+ to B2
El paquete SHALL incluir un programa de 36 temas de nivel orientativo B1–B2 en cinco bloques centrados en hablar: soltura, contar y describir, opinar y argumentar, precisión, y trabajo y vida adulta. Cada tema SHALL tener diez tarjetas y al menos dos tareas de hablar. Los temas publicados antes SHALL conservar su clave y sus tarjetas.

#### Scenario: Abrir la ruta de Inglés
- **WHEN** el usuario abre el camino de Inglés
- **THEN** ve los cinco bloques "B2 · …" antes de "Contar y argumentar", con su avance

#### Scenario: Actualizar con temas ya añadidos
- **WHEN** el usuario actualiza la app con los 46 temas anteriores añadidos
- **THEN** sus tarjetas e historial siguen igual y los 36 temas nuevos aparecen por añadir
