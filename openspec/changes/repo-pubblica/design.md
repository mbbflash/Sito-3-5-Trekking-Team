# Design

## Contesto

Repo `mbbflash/Sito-3-5-Trekking-Team` pubblica dal 13 dicembre 2026. Analisi della storia completa (108 commit,
tutti i branch, 95 PR, commenti e log delle Actions): email e telefoni nei test e nel seed sono finti, le chiavi
private nei test sono generate al momento, nei log i secret sono mascherati, nessun workflow usa
`pull_request_target`. Il vecchio quiz (Firebase, Apps Script con l'ID del foglio) è già fuori da `main` e resta solo
nella storia.

## Decisioni

- **Niente riscrittura della storia.** Le copie restano comunque (refs delle PR conservati da GitHub, cloni, cache) e
  si romperebbero link delle PR, tag delle release e registro. Quello che resta nella storia non è un segreto attivo;
  per il vecchio quiz basta spegnere il deploy dello script Google e il progetto Firebase se non servono più.
- **Indirizzi delle anteprime e ID dei database D1 restano.** Le anteprime hanno solo dati finti e i loro link sono
  già nei commenti delle PR; gli ID D1 servono a `wrangler` e da soli non danno accesso a nulla.
- **Segnalazioni di sicurezza via GitHub** (Private vulnerability reporting), così non serve pubblicare un indirizzo
  email personale.
- **MIT solo per il codice.** Titolare "Tre Quinti Trekking APS e chi ha contribuito al codice". Le immagini in
  `public/img/`, `import/vecchio-sito/` e i testi delle pagine sono esclusi in modo esplicito nella sezione Licenza
  del README (non in `LICENSE`: con testo aggiunto GitHub non riconosce più la licenza), così chi riusa il codice
  non può riusare foto di persone, logo o contenuti dell'associazione.
- **Impostazioni descritte, non applicate dal codice**: si attivano da Settings e GitHub non le legge da file.
