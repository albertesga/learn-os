# Sincronización local-first opcional (investigación, sin implementar)

Estado: borrador de la Fase 10 (cambio `add-integration-adapters`). **No se implementa.** Referencia: [KLEPPMANN-2019] en `.claude/skills/learning-science/references/sources.md`.

## Requisitos
- Opcional: la app funciona completa sin sincronizar, sin cuenta, sin suscripción y sin LLM.
- Escritorio (macOS) es la interfaz principal de gestión y analítica. Móvil (pospuesto): Walk & Talk, audio, captura rápida, repaso, historial de sesiones y tarjetas ligeras.
- Privacidad: nada sale del dispositivo sin acción explícita; audio sincronizable de forma selectiva.

## Propuesta a evaluar
1. **Eventos append-only por dispositivo.** Repasos, evidencias, intentos y versiones ya son inmutables: se fusionan por unión.
2. **IDs globales** (UUID/ULID) + `device_id`. `TODO(verify)`: el esquema actual puede usar enteros autoincrementales; migrarlos es un cambio sensible.
3. **Orden**: reloj lógico híbrido. Entidades editables (tarjetas) con versiones; conflictos mostrados al usuario, nunca resueltos en silencio.
4. **Transporte sin servidor propio**: paquetes en una carpeta que el usuario sincroniza con su herramienta (iCloud Drive, Syncthing, AirDrop) o P2P en red local; paquetes con firma y cifrado con clave local.
5. **Borrados**: tombstones + `privacy_event`; un borrado del usuario se propaga solo si lo confirma.
6. **Esquemas distintos**: el paquete declara versión; un dispositivo antiguo rechaza paquetes posteriores.

## Riesgos abiertos
Tamaño del audio; gestión de claves; deduplicación entre dispositivos; coste de la app móvil (decisión de plataforma pendiente de Tito, ver `docs/mobile/walk-and-talk.md` en la rama de la Fase 7).
