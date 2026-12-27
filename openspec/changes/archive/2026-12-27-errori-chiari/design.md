# Design

**Ricevute.** `ErroreCampo` estende `ErroreApi`, così il messaggio del server passa dal controllo comune.

**Codice fiscale.** Il modulo usa `codiceFiscaleValido` di `src/shared/`, lo stesso del server, e lo stesso messaggio.

**Annullamento.** Le letture si fanno prima di segnare la modifica. Se la prima chiamata è rifiutata la modifica torna annullabile; se una chiamata è già riuscita no, perché lo stato è a metà e si corregge dal pannello.

**PDF.** Dopo la codifica WinAnsi si prova la lettera base (NFD), con un piccolo elenco per quelle che non si scompongono, come la l polacca. Alternativa scartata: incorporare caratteri più grandi, che pesano sul Worker.

Guide web moderne: `forms`, `accessibility`, `js`. Skill Cloudflare: `workers-best-practices`.
