## ADDED Requirements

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
Cada módulo SHALL declarar las opciones del dominio con las que es afín (subdestrezas de Inglés, periodos de Historia, capacidades de Retórica, estilos de Humor) y si es un módulo base. El siguiente módulo recomendado SHALL elegirse de forma determinista con los pasos de `design.md` (módulo en curso, módulos base, nivel de Inglés, importancia de las opciones afines en el perfil, orden de la ruta) y SHALL mostrar su motivo con los datos del perfil que lo causan.

#### Scenario: Interés en Roma
- **WHEN** el perfil marca "Civilización romana" con importancia 5 y "Edad Media" con 2, y ya está importado el módulo base de Historia
- **THEN** se recomienda la primera etapa de Roma con el motivo "Afín a tu interés Civilización romana (importancia 5)"

#### Scenario: En curso antes que afín
- **WHEN** hay un módulo importado con tarjetas sin evidencia y otro más afín sin importar
- **THEN** se sigue recomendando el módulo en curso

### Requirement: English level floor
Los módulos de Inglés cuyo nivel orientativo queda por debajo del nivel actual declarado en el perfil SHALL mostrarse como "repaso opcional" y SHALL NOT recomendarse; seguirán siendo importables.

#### Scenario: Nivel B1 de inglés
- **WHEN** el perfil declara nivel actual B1 en Inglés
- **THEN** los módulos A1 y A2 aparecen como "repaso opcional" y se recomienda, entre los módulos cuyo tramo incluye B1, el de mayor afinidad (en empate, el primero de la ruta)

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
El sistema SHALL guardar para cada tarjeta importada desde el paquete su módulo y su posición. Al elegir tarjetas nuevas de un dominio (Focus por dominio y plan diario), SHALL tomar primero las de la ruta en orden de módulo y posición, y después el resto por antigüedad.

#### Scenario: Focus por dominio
- **WHEN** el usuario inicia Focus en Inglés con 30 tarjetas nuevas de la ruta y 5 propias
- **THEN** las primeras tarjetas nuevas son las del módulo en curso en el orden del paquete

### Requirement: Pack versions never overwrite cards
Una versión nueva del paquete SHALL mostrar sus módulos nuevos como no importados y SHALL NOT modificar tarjetas ya importadas ni su historial.

#### Scenario: Versión nueva con un módulo más
- **WHEN** la app se actualiza con un paquete que añade un módulo de Humor
- **THEN** ese módulo aparece sin importar y las tarjetas de Humor existentes no cambian

### Requirement: Empty library prompt
Si la biblioteca no tiene tarjetas, Hoy y el plan diario SHALL mostrar un aviso con enlace a la ruta de inicio.

#### Scenario: Biblioteca vacía
- **WHEN** el usuario termina el onboarding y abre Hoy
- **THEN** ve "Aún no tienes tarjetas: empieza por la ruta de inicio" con enlace
