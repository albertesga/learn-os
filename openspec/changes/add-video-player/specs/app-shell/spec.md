## MODIFIED Requirements

### Requirement: Minimal privileges
La ventana `main` SHALL tener solo los permisos imprescindibles y la webview SHALL aplicar una CSP que impida scripts remotos y `unsafe-eval`. Las únicas excepciones de carga remota o de archivos SHALL ser: `frame-src https://www.youtube-nocookie.com` para el reproductor oficial de YouTube y `media-src` para el protocolo `asset`, cuyo ámbito SHALL empezar vacío y ampliarse solo desde el backend con archivos de vídeo que el usuario eligió.

#### Scenario: Script remoto bloqueado
- **WHEN** la webview intenta cargar un script desde un origen remoto
- **THEN** la CSP lo bloquea

#### Scenario: Iframe de otro origen
- **WHEN** la webview intenta cargar un iframe de `https://www.youtube.com` o de cualquier origen distinto de `https://www.youtube-nocookie.com`
- **THEN** la CSP lo bloquea

#### Scenario: Asset fuera de ámbito
- **WHEN** la webview pide `asset://localhost/` con una ruta no autorizada
- **THEN** el backend rechaza la petición
