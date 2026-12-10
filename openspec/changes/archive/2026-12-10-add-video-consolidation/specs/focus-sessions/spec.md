## ADDED Requirements

### Requirement: Video time in the daily plan
Al calcular los minutos hechos esta semana para el plan diario, el sistema SHALL sumar al tiempo de las sesiones Focus el tiempo dedicado en sesiones de vídeo del mismo dominio.

#### Scenario: Vídeo cuenta
- **WHEN** Historia tiene 90 min semanales y esta semana hay 30 min de Focus y 45 de vídeo de Historia
- **THEN** el plan considera que a Historia le quedan 15 minutos
