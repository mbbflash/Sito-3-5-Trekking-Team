## MODIFIED Requirements

### Requirement: Foto su R2
`POST /api/admin/foto` SHALL accettare solo JPG, PNG o WebP fino a 5 MB, salvarli nel bucket R2 `FOTO` con nome UUID e restituire l'URL `/foto/<nome>`. Il client SHALL ridimensionare le foto a massimo 1600 px prima del caricamento e SHALL salvarle in WebP quando il browser sa crearlo, altrimenti in JPEG. `GET /foto/<nome>` SHALL servire il file con cache immutabile di un anno.

#### Scenario: Formato non supportato
- **WHEN** si carica un file GIF
- **THEN** la risposta è "Formato non supportato"

#### Scenario: Foto caricata da Chrome
- **WHEN** il direttivo carica una foto da Chrome o da un telefono Android
- **THEN** la foto viene salvata come `/foto/<nome>.webp`

#### Scenario: Foto caricata da Safari
- **WHEN** il direttivo carica una foto da Safari, che non sa creare WebP
- **THEN** la foto viene salvata come JPEG come prima
