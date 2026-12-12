# Proposal

## Why

Il 12 dicembre 2026 Matteo mostra a tutti il sito su `beta.trequintitrekking.it`. Oggi davanti al sito c'è la
finestra di nome utente e password del browser (HTTP Basic, change `beta-protetta`): è brutta, confonde chi non la
conosce e non si può spiegare. Matteo vuole al suo posto una pagina di cortesia a tema montagna ("vetta in
costruzione") con un solo campo per una parola segreta che sblocca la vista del sito.

## What Changes

- Tolta la HTTP Basic. Quando la protezione è attiva, chi apre una pagina senza lo sblocco vede la pagina
  **"Vetta in costruzione"**: profilo delle montagne con il sentiero, una frase in tema e il campo **Parola segreta**.
- La parola giusta lascia un cookie `tq_beta` firmato con HMAC-SHA256 (HttpOnly, Secure, SameSite=Lax, 30 giorni)
  e riporta alla pagina che si voleva aprire. Il cookie vale per pagine, file e API.
- Senza il cookie le API e gli altri file rispondono 401 senza contenuti, come prima.
- Matteo (stesso giorno) vuole cambiare parola e accendere o spegnere la protezione da Google Sheets: scheda **Sito**
  nel foglio soci, righe `Protezione` (ON/OFF) e `Parola segreta`. La sincronizzazione del foglio (ogni ora o con
  "Sincronizza ora") le copia nella tabella `impostazioni` che esiste già: l'interruttore e l'impronta SHA-256 della
  parola, mai il testo. Un refuso nell'interruttore vale ON; scheda assente o illeggibile: restano gli ultimi valori.
- Senza valori dal foglio vale il secret `BETA_PAROLA` del Worker, oppure `BETA_PASSWORD` della vecchia protezione,
  così pubblicare questa versione non lascia mai il sito aperto. `BETA_UTENTE` non serve più.
- Cambiare la parola invalida tutti i cookie già dati (la chiave di firma dipende dalla parola).
- Tentativi limitati: al massimo 30 parole sbagliate ogni 15 minuti dallo stesso indirizzo IP, con la tabella
  `tentativi_login` che esiste già (nessuna modifica allo schema).
- Restano libere le stesse risorse senza dati (`/img/`, `/fonts/`, `/manifest.webmanifest`) e il dominio del quiz.

Impatto: zona sensibile (accesso). Nessun cambio a schema, workflow o `wrangler.jsonc`. Il login dei soci, l'accesso
con Google (il ritorno da Google è una navigazione GET, che porta il cookie SameSite=Lax) e le anteprime delle PR
(senza secret, restano aperte) non cambiano.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `piattaforma-sicurezza`: la protezione della beta passa da HTTP Basic a pagina con parola segreta e cookie firmato,
  con interruttore e parola nella scheda Sito del foglio soci.

## Impact

`src/worker/lib/beta.ts`, nuovo `src/worker/lib/pagina-beta.ts`, `src/worker/segreti.d.ts`,
`src/worker/soci-foglio.ts`, `tests/api/beta.test.ts`, `tests/api/soci-foglio.test.ts`, `docs/foglio-soci.md`, `LEGGIMI.md`, `README.md`, `docs/contributi-e-segreti.md`.
