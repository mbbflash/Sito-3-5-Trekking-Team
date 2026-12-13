# pagine-uscite Specification

## Purpose
Pagina descrittiva di ogni uscita, costruita a blocchi con un editor grafico dal direttivo e pubblicata nel calendario e nell'archivio.

## Requirements

### Requirement: Modello a blocchi
Una pagina SHALL essere una lista JSON di massimo 80 blocchi salvata in `eventi.pagina`. I tipi ammessi SHALL essere `titolo`, `testo`, `foto`, `galleria`, `pulsante`, `separatore`, `dati`, `riquadro`, `grafica`; il server SHALL scartare tipi sconosciuti e normalizzare ogni campo con limiti di lunghezza e liste di valori ammessi (icone, stili `info`/`attenzione`/`consiglio`, grafiche `montagne`/`sentiero`/`bosco`/`segnavia`).

#### Scenario: Blocco non ammesso
- **WHEN** il client invia un blocco di tipo `script`
- **THEN** il blocco viene scartato al salvataggio

### Requirement: URL sicuri
Le URL dei pulsanti SHALL essere `https://` oppure percorsi `/foto/<uuid>.(jpg|png|webp)`. Le URL di foto e gallerie SHALL essere solo percorsi `/foto/<uuid>.(jpg|png|webp)`, cioè foto caricate sul sito, perché un'immagine presa da un altro sito farebbe arrivare l'IP del visitatore a quel sito senza consenso. Tutte le URL SHALL essere lunghe meno di 600 caratteri; ogni altra URL SHALL essere svuotata.

#### Scenario: Link javascript
- **WHEN** un pulsante ha URL `javascript:alert(1)`
- **THEN** l'URL salvata è vuota

#### Scenario: Foto da un altro sito
- **WHEN** un blocco foto ha URL `https://esempio.it/immagine.jpg`
- **THEN** l'URL salvata è vuota e la pagina pubblica non mostra la foto

#### Scenario: Pulsante verso un altro sito
- **WHEN** un pulsante ha URL `https://www.esempio.it/iscrizioni`
- **THEN** l'URL resta com'è

### Requirement: Testo formattato sicuro
Il testo dei blocchi SHALL essere salvato come testo semplice con una sintassi leggera (`**grassetto**`, `*corsivo*`, `__sottolineato__`, `==evidenziato==`, `^^bordeaux^^`, elenchi con `- `, link https automatici) e SHALL essere sempre escapato prima di essere trasformato in HTML.

#### Scenario: HTML nel testo
- **WHEN** un testo contiene `<img onerror=...>`
- **THEN** viene mostrato come testo e non eseguito

### Requirement: Editor grafico
L'editor SHALL permettere di modificare la pagina direttamente nel suo aspetto finale: testo con barra di formattazione, scelta icone, aggiunta tra blocchi, trascinamento, duplicazione ed eliminazione. Una nuova pagina SHALL partire da un modello fisso (foto, dati tecnici, difficoltà, necessario, percorso, auto e ritrovi, com'è andata) e SHALL poter riusare testi e foto di una pagina di un'altra uscita.

#### Scenario: Riuso
- **WHEN** il direttivo sceglie "Riusa una pagina già fatta"
- **THEN** i blocchi della pagina scelta vengono copiati nella pagina corrente

### Requirement: Foto su R2
`POST /api/admin/foto` SHALL accettare solo JPG, PNG o WebP fino a 5 MB, salvarli nel bucket R2 `FOTO` con nome UUID e restituire l'URL `/foto/<nome>`. Il client SHALL ridimensionare le foto a massimo 1600 px prima del caricamento. `GET /foto/<nome>` SHALL servire il file con cache immutabile di un anno.

#### Scenario: Formato non supportato
- **WHEN** si carica un file GIF
- **THEN** la risposta è "Formato non supportato"

### Requirement: Pubblicazione
Una pagina SHALL essere visibile al pubblico (`GET /api/eventi/:id/pagina`) solo se `pagina_pubblicata = 1`; una bozza SHALL essere visibile solo al direttivo e restituire 404 agli altri.

#### Scenario: Bozza
- **WHEN** un visitatore apre `/uscite/<id>` di una pagina non pubblicata
- **THEN** vede "Pagina non trovata"
