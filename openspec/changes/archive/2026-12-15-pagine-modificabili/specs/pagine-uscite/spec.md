## MODIFIED Requirements

### Requirement: Editor grafico
L'editor SHALL modificare la pagina nel suo aspetto finale: testo con barra di formattazione, icone, aggiunta di
blocchi da un pannello con miniature, trascinamento (da telefono su e giù), duplicazione ed eliminazione. Una nuova
pagina SHALL partire da un modello fisso (foto, dati tecnici, difficoltà, necessario, percorso, auto e ritrovi,
com'è andata) e SHALL poter riusare i blocchi di un'altra uscita. Lo stesso editor SHALL servire le pagine del sito.

#### Scenario: Riuso
- **WHEN** il direttivo sceglie "Riusa una pagina già fatta"
- **THEN** i blocchi della pagina scelta vengono copiati nella pagina corrente

### Requirement: Pubblicazione
Una pagina SHALL essere visibile al pubblico (`GET /api/eventi/:id/pagina`) solo se `pagina_pubblicata = 1`; una bozza
SHALL essere visibile solo al direttivo e restituire 404 agli altri. Le modifiche a una pagina già pubblicata SHALL
essere salvate in `eventi.pagina_bozza` e SHALL diventare visibili solo con "Pubblica", con gli stessi riepilogo e
controlli delle pagine del sito.

#### Scenario: Bozza
- **WHEN** un visitatore apre `/uscite/<id>` di una pagina non pubblicata
- **THEN** vede "Pagina non trovata"

#### Scenario: Modifica di una pagina già online
- **WHEN** il direttivo cambia il ritrovo nella pagina di un'uscita già pubblicata senza premere "Pubblica"
- **THEN** i visitatori vedono ancora il ritrovo precedente

## ADDED Requirements

### Requirement: Strumenti dell'editor
L'editor SHALL avere Annulla e Ripeti (anche con Ctrl+Z e Ctrl+Y), la vista Telefono e Computer e le impostazioni
del blocco in un pannello laterale (da telefono un foglio dal basso). La bozza SHALL essere salvata da sola pochi
secondi dopo ogni modifica.

#### Scenario: Annulla
- **WHEN** il direttivo elimina un blocco per sbaglio e preme Annulla
- **THEN** il blocco torna al suo posto con il suo contenuto

#### Scenario: Salvataggio automatico
- **WHEN** il direttivo modifica un testo e aspetta qualche secondo
- **THEN** la barra mostra "Salvato" con l'ora e la modifica è nella bozza
