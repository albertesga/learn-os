# knowledge-search Specification

## Purpose

Búsqueda de texto completo local (FTS5) sobre tarjetas, ejemplos y fuentes, con filtros combinables y ordenaciones.

## Requirements

### Requirement: Full-text search
El sistema SHALL buscar texto completo en título, definición, explicaciones, contexto, notas, campos específicos del tipo, ejemplos, preguntas, etiquetas y fragmentos de fuentes, sin distinguir mayúsculas ni acentos, con coincidencia por prefijo, ordenando por relevancia y mostrando un fragmento con las coincidencias resaltadas. Las tarjetas archivadas SHALL excluirse salvo que se pidan.

#### Scenario: Sin acentos
- **WHEN** el usuario busca "maraton"
- **THEN** aparece la tarjeta "Batalla de Maratón"

#### Scenario: Coincidencia en ejemplo
- **WHEN** el usuario busca "ice" y la palabra solo aparece en una frase de ejemplo
- **THEN** la tarjeta aparece con el fragmento de esa frase

#### Scenario: Caracteres especiales
- **WHEN** el usuario busca `"roma" OR (`
- **THEN** el sistema trata el texto como palabras literales y no devuelve error

### Requirement: Search index consistency
El índice de búsqueda SHALL actualizarse en la misma transacción que cada creación o edición de tarjeta y SHALL poder reconstruirse por completo desde los datos.

#### Scenario: Edición indexada
- **WHEN** el usuario cambia el título de una tarjeta y busca el nuevo título
- **THEN** la tarjeta aparece y ya no aparece por el título anterior

### Requirement: Search filters
La búsqueda SHALL poder combinarse con filtros (o usarse solo con filtros): dominio, tipo de tarjeta, estado, etiquetas (todas las elegidas), tema (incluye subtemas), colección, fecha de creación (desde/hasta), tipo de fuente, fecha de próximo repaso (desde/hasta o vencidas), favoritas y archivadas. Los resultados SHALL poder ordenarse por relevancia, modificación, creación, título o próximo repaso, y paginarse.

#### Scenario: Filtros combinados
- **WHEN** el usuario filtra Inglés + tipo Idiom + estado Practicado + etiqueta "work"
- **THEN** solo aparecen las tarjetas que cumplen todos los filtros

#### Scenario: Por tipo de fuente
- **WHEN** el usuario filtra por tipo de fuente "vídeo"
- **THEN** aparecen las tarjetas con al menos una referencia activa a una fuente de vídeo

#### Scenario: Repasos vencidos
- **WHEN** el usuario filtra "repaso vencido"
- **THEN** aparecen las tarjetas con próximo repaso anterior a hoy
