# learning-profile Specification

## Purpose

Perfil personal de aprendizaje: datos básicos, disponibilidad semanal, preferencias de sesión, presupuesto de tiempo con reglas anti-sobrecarga e historial inmutable de cambios.

## Requirements

### Requirement: Personal profile
El sistema SHALL guardar un único perfil local con nombre o apodo (opcional, hasta 60 caracteres), idioma preferido de la interfaz y franjas horarias preferidas de estudio (mañana, mediodía, tarde, noche).

#### Scenario: Nombre vacío
- **WHEN** el usuario termina la bienvenida sin haber indicado un nombre
- **THEN** el perfil se guarda como válido y puede añadirlo después en Ajustes

#### Scenario: Nombre demasiado largo
- **WHEN** el usuario escribe un nombre de más de 60 caracteres
- **THEN** el sistema impide guardar e indica el campo

### Requirement: Weekly availability
El usuario SHALL poder indicar, por día de la semana, si es día de estudio y los minutos disponibles (0–720).

#### Scenario: Disponibilidad semanal
- **WHEN** el usuario marca lunes a viernes con 30 minutos
- **THEN** la disponibilidad semanal calculada es 150 minutos

### Requirement: Session preferences
El sistema SHALL guardar preferencias para tres tipos de sesión: Focus (15, 25, 45 o 60 min), Video (15–60 min; fuentes: documentales, YouTube, clases, charlas, entrevistas) y Walk & Talk (10, 20, 30, 45 o 60 min), cada una con activación, duración por defecto, días preferidos y actividad por defecto.

#### Scenario: Duración no permitida
- **WHEN** se intenta guardar una sesión Focus de 30 minutos
- **THEN** el sistema la rechaza

#### Scenario: Tres tipos configurables
- **WHEN** el usuario configura los tres tipos y reinicia la app
- **THEN** las tres configuraciones se conservan

### Requirement: Learning budget
El usuario SHALL configurar minutos diarios realistas, sesiones por semana, presupuesto semanal en minutos, porcentaje reservado a repaso (0–100) y máximo de conceptos nuevos por sesión (1–20). El sistema SHALL rechazar guardar si la suma de minutos semanales asignados a dominios supera el presupuesto semanal, y SHALL avisar (sin bloquear) si el presupuesto semanal supera la disponibilidad semanal o los minutos diarios por los días de estudio.

#### Scenario: Asignación excesiva
- **WHEN** el presupuesto semanal es 180 min y los dominios suman 240 min
- **THEN** el sistema impide guardar y muestra cuánto sobra

#### Scenario: Presupuesto superior a la disponibilidad
- **WHEN** el presupuesto semanal es 300 min y la disponibilidad 150 min
- **THEN** el sistema muestra un aviso y permite guardar

### Requirement: Profile history
Cada guardado del perfil SHALL crear una instantánea inmutable fechada (UTC) con el estado completo; las instantáneas no SHALL modificarse ni borrarse desde la app.

#### Scenario: Instantánea
- **WHEN** el usuario guarda un cambio en el perfil
- **THEN** existe una nueva instantánea con el estado posterior al cambio y las anteriores siguen intactas
