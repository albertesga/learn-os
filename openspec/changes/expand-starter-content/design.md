## Context
El paquete vive en `src-tauri/starter-pack/*.json` y se compila en el binario. Un módulo ya añadido no recibe tarjetas nuevas, así que la ampliación se hace con módulos nuevos y sin tocar los existentes.

## Decisions
- **Módulos nuevos, no tarjetas sueltas**: quien ya empezó un tema no ve cambiar su recuento; los temas nuevos aparecen por empezar.
- **Bloques**: `era` pasa a ser el nombre del bloque en cualquier dominio. La interfaz ya agrupa por ese campo.
- **Nombres de tema en la Biblioteca**: los existentes conservan su número ("05 · Phrasal verbs frecuentes I"), porque cambiarlo crearía temas duplicados. Los nuevos van sin número.
- **Tamaño**: 10 tarjetas por tema en Inglés, 6 en Historia, 8 en Retórica y Humor. Convención para que un tema quepa en pocas sesiones.
- **Preguntas**: la primera pide el término o la idea y la segunda obliga a usarlo (completar la frase, causa, consecuencia, caso práctico).
- **Fuentes**: Historia y las tarjetas de Retórica y Humor que afirman hechos llevan fuente comprobada. Las recomendaciones de oficio se marcan como convención o heurística. Los niveles de Inglés son orientativos.

## Mapa de módulos
El orden y los bloques están en los propios archivos del paquete; `starter_pack_tests` fija el número de módulos y tarjetas por dominio.

## Risks
- Errores de contenido: comprobación de duplicados, formato y fuentes en los tests, y revisión de contenido antes de archivar.
