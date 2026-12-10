## MODIFIED Requirements

### Requirement: Minimal privileges
La ventana `main` SHALL tener solo los permisos imprescindibles y la webview SHALL aplicar una CSP sin scripts remotos ni `unsafe-eval`. Las únicas excepciones SHALL ser `frame-src` para youtube-nocookie y `media-src` para el protocolo `asset`, con ámbito inicial vacío que solo el backend amplía: con vídeos que el usuario eligió o con grabaciones de voz guardadas por la app. El micrófono SHALL declararse con texto de uso en macOS y usarse solo para grabar respuestas de Walk & Talk.

#### Scenario: Script remoto bloqueado
- **WHEN** la webview intenta cargar un script desde un origen remoto
- **THEN** la CSP lo bloquea

#### Scenario: Iframe de otro origen
- **WHEN** la webview intenta cargar un iframe de `https://www.youtube.com` o de cualquier origen distinto de `https://www.youtube-nocookie.com`
- **THEN** la CSP lo bloquea

#### Scenario: Asset fuera de ámbito
- **WHEN** la webview pide `asset://localhost/` con una ruta no autorizada
- **THEN** el backend rechaza la petición

#### Scenario: Grabación borrada
- **WHEN** se pide reproducir una grabación marcada como borrada
- **THEN** el backend no amplía el ámbito y devuelve un error

#### Scenario: Texto de micrófono
- **WHEN** macOS pide permiso de micrófono por primera vez
- **THEN** muestra el texto de uso de LEARN OS
