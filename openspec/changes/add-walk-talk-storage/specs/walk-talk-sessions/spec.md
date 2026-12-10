## ADDED Requirements

### Requirement: Audio data model
El sistema SHALL guardar AudioSessionTemplate, AudioSettings, AudioSession, AudioPrompt, AudioResponse, AudioRecording, SpeechTranscript y SpeechAssessment en la base local, sin servidor, conservando el historial (sin sobrescribir prompts, respuestas, transcripciones ni evaluaciones).

#### Scenario: Plan revalidado
- **WHEN** se intenta guardar una sesión de 25 minutos o con un modo inexistente
- **THEN** se rechaza con un error de validación y no se guarda nada

#### Scenario: Historial de intentos
- **WHEN** el usuario responde dos veces al mismo prompt
- **THEN** ambas respuestas quedan guardadas con su número de intento

### Requirement: Local audio storage
Las grabaciones SHALL guardarse por defecto solo en la carpeta de datos de la app, en rutas construidas por el backend, con tipos admitidos y tamaño máximo. El usuario SHALL poder borrar una grabación: se elimina el archivo y se conserva el registro marcado como borrado.

#### Scenario: Tipo no admitido
- **WHEN** se envía una grabación con tipo `application/zip`
- **THEN** se rechaza y no se escribe ningún archivo

#### Scenario: Borrar grabación
- **WHEN** el usuario borra una grabación
- **THEN** el archivo desaparece del disco y la respuesta muestra "grabación borrada" con su fecha

### Requirement: Editable transcripts with provenance
Una transcripción SHALL guardar su texto, motor y si fue local, externa o manual. Editarla SHALL crear una versión nueva y conservar las anteriores. Una respuesta SHALL poder existir sin transcripción.

#### Scenario: Corregir transcripción
- **WHEN** el usuario corrige una transcripción local
- **THEN** se guarda la versión 2 como manual y la versión 1 sigue disponible

### Requirement: Assessment feeds learning engines
Evaluar una respuesta SHALL registrar un intento de práctica del método del modo con su dimensión y el resultado de la regla de rúbrica, y SHALL NOT asignar ni certificar niveles CEFR.

#### Scenario: Argumento de un minuto
- **WHEN** el usuario evalúa con 4 de 5 criterios de la rúbrica oral de Retórica
- **THEN** se crea un intento parcial de "Argumento de un minuto" en la dimensión de argumentación oral

#### Scenario: Minutos en el plan diario
- **WHEN** se completa una sesión de audio de 20 minutos de Inglés
- **THEN** el plan diario de Focus cuenta esos 20 minutos para Inglés
