# documentary-catalog Specification

## Purpose

Ofrecer documentales, conferencias, charlas y lecciones reales unidos a los temas del camino, con enlace comprobado o ficha de FilmAffinity, y llevar de verlos a recordarlos.

## Requirements

### Requirement: Bundled documentary catalog
La app SHALL incluir un catálogo de documentales, conferencias, charlas y lecciones en vídeo reales. Cada uno SHALL tener título, una descripción breve de lo que cuenta, dos o tres preguntas para guiar el visionado y al menos un tema del camino de su dominio. La app SHALL NOT hacer peticiones de red para mostrarlo ni guardar el vídeo.

#### Scenario: Sin conexión
- **WHEN** el usuario abre el catálogo sin internet
- **THEN** ve todos los documentales con su tema y, si se ven gratis, su canal y duración

#### Scenario: Entrada sin tema
- **WHEN** un documental del archivo apunta a un tema que no existe
- **THEN** el test del catálogo falla indicando su clave

#### Scenario: Enlace repetido
- **WHEN** dos entradas llevan al mismo vídeo
- **THEN** el test del catálogo falla indicando las dos claves

### Requirement: Free video or film page
Cada entrada SHALL poder verse gratis o llevar su ficha de FilmAffinity. Las que se ven gratis SHALL indicar canal, enlace https, duración en minutos e idioma (español, inglés o catalán). Las que no, SHALL indicar autor, año y ficha.

#### Scenario: Documental que no se ve gratis
- **WHEN** un documental no tiene vídeo gratuito
- **THEN** la app dice que no conoce un enlace gratuito, destaca "Ver ficha" y permite empezar una sesión con pausas si el usuario lo ve en otra parte

### Requirement: Rating and votes
Un documental con ficha en FilmAffinity SHALL mostrar su nota y su número de votos y SHALL permitir abrir la ficha en el navegador. Si la ficha todavía no tiene nota, la app SHALL decirlo. Un documental sin ficha SHALL indicar que no se encontró. Las conferencias, charlas y lecciones SHALL NOT mostrar nota ni ese aviso. La app SHALL mostrar el día en que se leyeron las notas y SHALL NOT consultarlas en la red.

#### Scenario: Con ficha
- **WHEN** el usuario ve un documental con ficha
- **THEN** lee su nota sobre 10 y cuántos votos tiene, y "Ver ficha" abre su página de FilmAffinity

#### Scenario: Charla
- **WHEN** el usuario ve una charla
- **THEN** no aparece nota ni el aviso de ficha no encontrada

#### Scenario: Abrir solo fichas del catálogo
- **WHEN** se pide abrir la ficha de una clave que no está en el catálogo o no tiene ficha
- **THEN** el comando responde con un error de validación y no abre nada

### Requirement: Lawful and checked links
El catálogo SHALL enlazar solo vídeos publicados en el canal o la web de su autor, productora, cadena o institución, y SHALL registrar la fecha en que se comprobaron. Un vídeo con fecha de caducidad SHALL mostrarla y, pasado ese día, SHALL dejar de ofrecerse para ver. La app SHALL avisar de que un enlace puede dejar de estar disponible y SHALL permitir continuar con otro del mismo tema.

#### Scenario: Fecha de comprobación
- **WHEN** el usuario abre el catálogo
- **THEN** ve cuándo se comprobaron los enlaces por última vez

#### Scenario: Vídeo caducado
- **WHEN** pasa el último día en que un vídeo se ofrece gratis
- **THEN** el documental conserva solo su ficha, y si no la tiene deja de aparecer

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
La pestaña Vídeos SHALL mostrar el catálogo por área y, dentro de cada área, por bloque del camino plegado con cuántos vídeos tiene y cuántos son gratis, indicar el tema de cada uno y los que ya se han visto y permitir filtrar por texto y ver solo los gratis. El formulario para un vídeo propio SHALL seguir disponible.

#### Scenario: Abrir la pestaña
- **WHEN** el usuario abre Vídeos sin haber elegido área
- **THEN** ve el área con más vídeos con solo su primer bloque abierto

#### Scenario: Buscar un tema
- **WHEN** el usuario escribe "berlín" en el buscador
- **THEN** ve los documentales cuyo título, tema, canal o descripción lo contienen, sin distinguir tildes ni mayúsculas

#### Scenario: Solo los gratis
- **WHEN** el usuario activa "Solo los gratis"
- **THEN** desaparecen los que solo tienen ficha

#### Scenario: Ya visto
- **WHEN** el usuario terminó una sesión de un documental
- **THEN** aparece marcado como "Visto"

### Requirement: From watching to recalling
Al terminar la sesión de un documental, la app SHALL proponer practicar el tema al que pertenece. Haberlo visto SHALL NOT contar como aprendido ni cambiar el estado de ninguna tarjeta.

#### Scenario: Terminar el visionado
- **WHEN** el usuario termina la sesión de un documental del tema "Pompeya"
- **THEN** la consolidación ofrece ir a ese tema y ninguna de sus tarjetas ha cambiado de estado
