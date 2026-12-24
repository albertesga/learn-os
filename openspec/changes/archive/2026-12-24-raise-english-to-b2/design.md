## Context
Las tarjetas publicadas conservan clave y uid, y una versión nueva del paquete nunca modifica las que ya están en la biblioteca. Reescribir los 46 temas no llegaría a quien ya los tiene; por eso el nivel nuevo entra como temas nuevos y lo que cambia para todas las tarjetas son los ejercicios.

## Decisions
- **Temas nuevos `en-47` a `en-70`**, con nivel orientativo B1–B2, después de "Pronunciación" y antes de "Contar y argumentar". Diez tarjetas cada uno. El nivel lo asigna el paquete: es una convención, no un diagnóstico [CEFR-CV-2020].

| Bloque | Temas |
|---|---|
| B2 · Hablar con soltura | ganar tiempo; explicar lo que no sabes decir; entrar y ceder el turno; reaccionar; hablar con aproximación |
| B2 · Contar y describir | anécdotas; personas; lugares y experiencias; pasado y arrepentimientos; series, libros y películas |
| B2 · Opinar y argumentar | defender una opinión; comparar y elegir; especular; causas y consecuencias; imaginar alternativas |
| B2 · Precisión | errores típicos; palabras más precisas; phrasal verbs de conversación; combinaciones de palabras; frases más largas |
| B2 · Trabajo y vida adulta | intervenir en reuniones; quejarse y resolver; explicar un proyecto; conversación profesional |

- **Tarjetas**: frases enteras o moldes que sirven para hablar, con un ejemplo de 4 a 13 palabras y su traducción. La segunda pregunta pide decir la frase completa.
- **Tareas de hablar** (`starter-pack/speaking.json`, leído por `domain/speaking.rs`): `key`, `module`, `prompt` en inglés, `situation` en español, tres `points`, `followUp`, `useful` (2 a 4 expresiones del tema) y `model` de 90 a 150 palabras que usa al menos dos de ellas. Es contenido del binario: no hay tabla nueva.
- **Qué tarea sale**: una del tema de las tarjetas nuevas de la sesión; si no la hay, una de los temas de sus repasos; si tampoco y el nivel declarado es B1 o más, cualquiera. Sin nivel declarado y sin tarea del tema, la sesión acaba con las dos frases escritas, como hasta ahora.
- **Tiempos** (convención): 30 s para preparar; hablar 45, 75 o 90 s según la sesión sea de 5, 12 o 20 min; repetición opcional con un tercio menos. Repetir la tarea es la metodología `en_task_repetition` ya registrada; su metaanálisis oral está en "solo metadatos" [ABDI-TABARI-2025], así que la app no promete ninguna mejora concreta.
- **Evidencia**: intento de `en_speaking` con su rúbrica oral, sobre una tarjeta de la sesión que ese método acepta, mejor si es del tema de la tarea (el método pide una tarjeta por intento). Si tiene pregunta de producción oral, se registra con ella. Sin tarjeta válida, el intento se guarda sin tarjeta.
- **"Dilo en inglés"** es un calentamiento sin evidencia, como "Ordena la frase": el usuario compara y sigue. Pide producir la frase entera, no reconocerla.
- **Recomendación con objetivo**: desde B1, si el objetivo supera al nivel actual, un tema está "por debajo" cuando su tramo no pasa del nivel actual, y "encaja" cuando empieza en él o antes y lo supera. Entre los que encajan no importa si ya están añadidos. Sin objetivo superior, todo sigue igual.
- **Un tema empezado que queda por debajo** deja de proponerse, pero sus repasos vencidos siguen saliendo.

## Supuestos
- "Nivel superior" es B2.
- Se conservan los 46 temas: borrarlos rompería su historial.
- El modelo se escucha con la voz del sistema. La app no graba.

## Risks
- El usuario debe tener declarado en su perfil nivel B1 y objetivo B2; sin eso la ruta no cambia de orden.
- El contenido lo redacta Claude, sin revisión de un hablante nativo. Se revisa con `learning-evidence-reviewer` y con comprobaciones automáticas (duplicados, longitud, expresiones presentes en el modelo).
