## Decisiones
- **Plantillas nuevas** (en código, como las actuales):

  | Dominio | Plantillas |
  |---|---|
  | Inglés | Recordar 50 tarjetas de inglés; Recordar 10 phrasal verbs; Usar 6 modismos; Recordar 10 errores comunes; Hablar 10 veces en voz alta; Contar 3 historias en inglés |
  | Historia | Recordar 40 acontecimientos; Recordar 15 personajes; Analizar 5 fuentes; Consolidar 20 conceptos (sustituye a "Entender la República romana", que contaba conceptos de cualquier época) |
  | Retórica | Recordar 8 falacias; Recordar 20 recursos persuasivos; Hablar 5 veces con tiempo |
  | Humor | Recordar 15 técnicas; Usar 5 técnicas en conversaciones reales; Practicar remates 10 veces; Contar 3 anécdotas |

  "Recordar" usa `cards_status` con estado mínimo `retrieved`; "Usar", `applied`, que cuenta usos reales anotados en la ficha y no el estado: una tarjeta recordada varios días tiene un estado más alto sin haberse usado; las de práctica, `practice_successes` con la habilidad del catálogo.
- **Plantillas de tema**: se calculan al listar, a partir de los temas de la ruta presentes en la biblioteca; el objetivo es el número de tarjetas que tiene hoy el tema.
- **Subtemas**: consulta recursiva sobre los temas en la medición; solo afecta a metas con ámbito de tema.
- **Duplicados**: se considera ya añadida si existe una meta activa con el mismo título y dominio.

Sin comandos nuevos: `list_goal_templates` pasa a leer la biblioteca y añade el tema a cada plantilla.

## Supuestos
- Las cantidades son convenciones y se pueden cambiar en "Personalizar".
- "Recordar" significa al menos una recuperación acertada, no dominio.
