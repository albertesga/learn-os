# onboarding Specification

## Purpose

Flujo guiado que descubre qué quiere aprender el usuario y cómo, guarda el progreso por pasos y deja un resumen editable como pantalla de perfil.

## Requirements

### Requirement: Guided onboarding
En el primer arranque el sistema SHALL mostrar un onboarding en pasos: perfil, dominios y ranking, configuración por dominio (con perfil específico de cada dominio inicial), formatos de sesión, disponibilidad y presupuesto, y resumen. Cada paso SHALL validar sus datos antes de avanzar.

#### Scenario: Primer arranque
- **WHEN** la app arranca sin perfil completado
- **THEN** se muestra el primer paso del onboarding

#### Scenario: Ningún dominio
- **WHEN** el usuario intenta avanzar sin seleccionar ningún dominio
- **THEN** el sistema impide avanzar

### Requirement: Resumable progress
El progreso SHALL guardarse localmente al completar cada paso, y al reiniciar la app el onboarding SHALL reanudarse en el primer paso no completado con los datos ya introducidos.

#### Scenario: Reanudar
- **WHEN** el usuario completa tres pasos y cierra la app
- **THEN** al abrirla continúa en el cuarto paso con los datos anteriores

### Requirement: Editable summary
El resumen SHALL mostrar dominios seleccionados, prioridades, nivel inicial, nivel objetivo, disponibilidad semanal, formatos de sesión y preferencias, y permitir editar cualquier sección. Tras completar el onboarding, el resumen SHALL seguir accesible como pantalla de perfil editable.

#### Scenario: Editar desde el resumen
- **WHEN** el usuario pulsa "Editar" en disponibilidad, cambia un valor y guarda
- **THEN** vuelve al resumen con el valor actualizado y persistido

#### Scenario: Persistencia
- **WHEN** el usuario completa el onboarding y reinicia la app
- **THEN** se muestra el perfil con toda la configuración guardada y no el onboarding
