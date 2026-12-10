---
name: learning-domains
description: Modelo de dominios de aprendizaje de LEARN OS (Inglés, Historia, Retórica, Humor y dominios personalizados). Úsala al diseñar o cambiar tablas, catálogos de opciones, perfiles por dominio, temas de interés, ítems de conocimiento y sus relaciones, o al añadir un dominio nuevo sin cambiar el esquema ("añade Filosofía", "temas de historia", "estilos de humor").
---

# learning-domains

## Principio de extensibilidad
Un dominio nuevo **no** debe requerir cambios de esquema ni de código del núcleo. Se añade con datos:
- `learning_domain` (id slug, nombre, `is_builtin`).
- `domain_option` (`domain_id`, `group_key`, `key`, `label`, `is_builtin`): subáreas, periodos, capacidades, estilos o temas.
- Configuración del usuario por dominio y selecciones de opciones en tablas genéricas.
Ninguna tabla ni columna debe llamarse como un dominio concreto. La UI puede tener vistas específicas para los dominios iniciales, pero un dominio personalizado debe funcionar con la vista genérica (grupo `topic`).

## Dominios iniciales y grupos de opciones
| Dominio | `group_key` principales |
|---|---|
| `english` | `english_skill` (ver `cefr-english`) |
| `history` | `history_period` (antigua, Grecia, Roma, medieval, moderna, contemporánea, mundial, europea, España, política, militar, intelectual, económica, biografías) |
| `rhetoric` | `rhetoric_capability` (argumentación, debate, persuasión, oratoria, storytelling, pensamiento crítico, falacias, comunicación, negociación, presentaciones) |
| `humor` | `humor_style` (observacional, ironía, sarcasmo, juegos de palabras, storytelling, improvisación, punchlines, timing, situacional, humor en conversación) |
Todos admiten `topic` personalizado.

## Principios permanentes que el modelo debe cumplir
1. El conocimiento es el activo principal (no el contenido consumido).
2. Aprender ≠ consolidar: estados distintos por ítem.
3. Recuperación activa antes de ver la respuesta.
4. El conocimiento tiene historia: origen, fecha, fuentes, ejemplos, repasos y aplicaciones; nunca se sobrescribe historial (instantáneas / tablas de eventos append-only).
5. Sin puntuación global: indicadores por dominio y capacidad.

## Reglas
- Nombres de dominio/opción únicos sin distinguir mayúsculas dentro de su ámbito.
- Archivar en vez de borrar cuando haya datos asociados.
- Semillas de dominios iniciales en migraciones; nunca editar una migración publicada.
