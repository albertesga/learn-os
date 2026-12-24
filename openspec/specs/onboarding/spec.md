# onboarding Specification

## Purpose

Flujo guiado que descubre qué quiere aprender el usuario y cómo, guarda el progreso por pasos y deja un resumen editable como pantalla de perfil.

## Requirements

### Requirement: Guided onboarding
En el primer arranque el sistema SHALL mostrar una bienvenida de tres preguntas: qué dominios quiere aprender (en orden de preferencia), su nivel de partida en Inglés si lo elige, y cuántos minutos al día. Cada respuesta SHALL validarse antes de avanzar. Al terminar SHALL proponer la primera sesión. El resto del perfil SHALL tomar valores por defecto editables en Ajustes. Los perfiles ya completados SHALL conservarse sin cambios y SHALL NOT volver a ver la bienvenida.

#### Scenario: Primer arranque
- **WHEN** la app arranca sin perfil completado
- **THEN** se muestra la primera de las tres preguntas

#### Scenario: Ningún dominio
- **WHEN** el usuario intenta avanzar sin seleccionar ningún dominio
- **THEN** el sistema impide avanzar

#### Scenario: Valores por defecto coherentes
- **WHEN** el usuario elige Inglés e Historia y 15 minutos al día
- **THEN** el perfil se guarda como válido, con el tiempo semanal repartido entre ambos dominios, y se ofrece la primera sesión

#### Scenario: Perfil existente
- **WHEN** un usuario con perfil completado actualiza la app
- **THEN** entra directamente en Hoy con su configuración anterior

### Requirement: Resumable progress
El progreso SHALL guardarse localmente al completar cada pregunta, y al reiniciar la app la bienvenida SHALL reanudarse en la primera sin responder con los datos ya introducidos.

#### Scenario: Reanudar
- **WHEN** el usuario responde dos preguntas y cierra la app
- **THEN** al abrirla continúa en la tercera con sus respuestas anteriores

### Requirement: Editable summary
El resumen SHALL mostrar dominios seleccionados, prioridades, nivel inicial, nivel objetivo, disponibilidad semanal, formatos de sesión y preferencias, y permitir editar cualquier sección. Tras completar el onboarding, el resumen SHALL seguir accesible como pantalla de perfil editable.

#### Scenario: Editar desde el resumen
- **WHEN** el usuario pulsa "Editar" en disponibilidad, cambia un valor y guarda
- **THEN** vuelve al resumen con el valor actualizado y persistido

#### Scenario: Persistencia
- **WHEN** el usuario completa el onboarding y reinicia la app
- **THEN** se muestra el perfil con toda la configuración guardada y no el onboarding
