## Context

`pagAssociazione()` disegna, in ordine: blocco in alto, "Le tessere", "Cosa comprende" e "Perché in gruppo / missione", storia, direttivo, modulo (`#adesione`). I pulsanti "Diventa socio" hanno `data-vai="associazione"` e portano all'inizio della pagina; solo quello del blocco in alto scorre al modulo.

## Decisions

- **Ordine nuovo**: blocco in alto → griglia a due colonne (modulo a sinistra, largo; a destra "Cosa comprende la tessera") → "Perché in gruppo / missione" → storia → direttivo. Sotto 900 px la griglia diventa una colonna con il modulo per primo.
- **Arrivo diretto sul modulo**: i pulsanti "Diventa socio" usano l'hash `#associazione` e un'indicazione in memoria (`vaiAlModulo = true`) che, dopo il disegno della pagina, scorre a `#adesione`. Nessun nuovo hash, così link esistenti e spec della navigazione restano validi.
- Il blocco in alto della pagina si accorcia (meno padding) perché il modulo sia visibile già nella prima schermata su computer.
- La sezione "Le tessere" si toglie: il primo passaggio del modulo ha già le due tessere con prezzo, durata e assicurazione.

- **Riquadro della ricevuta**: un `<label>` grande che contiene l'`<input type="file">` già esistente (stesso nome `ricevuta`, stessi formati PDF/JPG/PNG e limite 5 MB del server), con gestione di trascinamento (`dragover`/`drop` che assegnano il file all'input tramite `DataTransfer`), anteprima con `URL.createObjectURL` per le immagini e pulsante "Togli". Nessun cambio al server.

## Risks / Trade-offs

- [Chi cercava i prezzi in fondo non li trova] → stanno nel primo passaggio del modulo, in cima alla pagina, e nel riquadro accanto.
