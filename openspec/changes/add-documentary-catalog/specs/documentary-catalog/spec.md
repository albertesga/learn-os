## ADDED Requirements

### Requirement: Bundled documentary catalog
La app SHALL incluir un catálogo de documentales, conferencias y charlas reales. Cada uno SHALL tener título, canal o autor, enlace https, duración en minutos, idioma, una frase sobre lo que cuenta, dos o tres preguntas para guiar el visionado y al menos un tema del camino de su dominio. La app SHALL NOT hacer peticiones de red para mostrarlo ni guardar el vídeo.

#### Scenario: Sin conexión
- **WHEN** el usuario abre el catálogo sin internet
- **THEN** ve todos los documentales con su tema, canal y duración

#### Scenario: Entrada sin tema
- **WHEN** un documental del archivo apunta a un tema que no existe
- **THEN** el test del catálogo falla indicando su clave

#### Scenario: Enlace repetido
- **WHEN** dos entradas llevan al mismo vídeo
- **THEN** el test del catálogo falla indicando las dos claves

### Requirement: Lawful and checked links
El catálogo SHALL enlazar solo vídeos publicados en el canal o la web de su autor, productora o institución, y SHALL registrar la fecha en que se comprobaron. La app SHALL avisar de que un enlace puede dejar de estar disponible y SHALL permitir continuar con otro del mismo tema.

#### Scenario: Fecha de comprobación
- **WHEN** el usuario abre el catálogo
- **THEN** ve cuándo se comprobaron los enlaces por última vez

### Requirement: Watch a documentary in one tap
Pulsar "Ver con pausas" SHALL guardar el documental como fuente de vídeo si no lo estaba, empezar una sesión de vídeo en su dominio con las preguntas guía como objetivo y abrir el reproductor. Un documental ya guardado SHALL reutilizar su fuente. Con otra sesión de vídeo abierta, SHALL ofrecer retomarla en lugar de empezar otra.

#### Scenario: Primera vez
- **WHEN** el usuario pulsa "Ver con pausas" en un documental sobre Pompeya
- **THEN** se crea una fuente de vídeo con su canal, enlace, duración e idioma y empieza la sesión de Historia con sus preguntas como objetivo

#### Scenario: Volver a verlo
- **WHEN** el documental ya estaba guardado
- **THEN** la sesión nueva usa la misma fuente

#### Scenario: Sesión abierta
- **WHEN** hay una sesión de vídeo sin terminar
- **THEN** el catálogo ofrece retomarla y no empieza otra

### Requirement: Browse documentaries
La pestaña Vídeos SHALL mostrar el catálogo por área y, dentro de cada área, por bloque del camino, indicar los que ya se han visto y permitir filtrar por texto. El formulario para un vídeo propio SHALL seguir disponible.

#### Scenario: Buscar un tema
- **WHEN** el usuario escribe "berlín" en el buscador
- **THEN** ve los documentales cuyo título, tema, canal o descripción lo contienen, sin distinguir tildes ni mayúsculas

#### Scenario: Ya visto
- **WHEN** el usuario terminó una sesión de un documental
- **THEN** aparece marcado como "Visto"

### Requirement: From watching to recalling
Al terminar la sesión de un documental, la app SHALL proponer practicar el tema al que pertenece. Haberlo visto SHALL NOT contar como aprendido ni cambiar el estado de ninguna tarjeta.

#### Scenario: Terminar el visionado
- **WHEN** el usuario termina la sesión de un documental del tema "Pompeya"
- **THEN** la consolidación ofrece ir a ese tema y ninguna de sus tarjetas ha cambiado de estado
