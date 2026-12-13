# Design

## 1. Dove sta il controllo

Nello stesso middleware `protezioneBeta` di oggi (`src/worker/lib/beta.ts`), registrato prima di CSRF e rotte.
`run_worker_first` in `wrangler.jsonc` fa già passare dal Worker tutti i file tranne `/img/`, `/fonts/` e il
manifest: non cambia.

## 2. Parola e cookie

- Interruttore e parola: dalla tabella `impostazioni` (chiavi `beta_protezione` = `1`/`0` e `beta_parola` = impronta),
  scritta dalla sincronizzazione del foglio soci; altrimenti `BETA_PAROLA`, poi `BETA_PASSWORD` (passaggio senza
  buchi). Ogni istanza del Worker tiene i valori in memoria per 30 secondi; la sincronizzazione svuota la copia.
- Confronto in tempo costante sulle impronte SHA-256 della parola normalizzata (spazi ai lati e doppi tolti,
  minuscole: dal telefono la prima lettera esce maiuscola).
- Cookie `tq_beta` creato con `firma()` di `lib/firma.ts` (JSON con scadenza, HMAC-SHA256), valido 30 giorni.
  Chiave: `beta|<parola>|<SESSION_SECRET o GOOGLE_CLIENT_SECRET>`. Cambiando la parola tutti i cookie decadono.
- `Path=/; HttpOnly; Secure; SameSite=Lax`. Lax e non Strict: il ritorno dall'accesso con Google è una navigazione
  da un altro sito e deve portare il cookie.

## 3. Risposte senza sblocco

- Navigazione (GET o HEAD, fuori da `/api/`, senza estensione di file): pagina HTML "Vetta in costruzione",
  stato 401, `cache-control: no-store`. Il service worker usa la rete prima per le pagine, quindi la mostra.
- `/api/*`: 401 JSON `{ errore }`; altri file: 401 testo. Mai contenuti del sito.
- Tutte le risposte, quando la protezione è attiva, hanno `x-robots-tag: noindex`.

## 4. Invio della parola

`POST /accesso-beta` (modulo HTML, nessuno script), campi `parola` e `ritorno`.
- Origine diversa dal sito: 403.
- Più di 30 errori in 15 minuti dallo stesso IP (`tentativi_login`, chiave `beta|<ip>`): pagina con l'avviso, 429.
  30 e non 8 come il login: stasera molte persone entrano dalla stessa rete.
- Parola sbagliata: pagina con l'errore, 401.
- Parola giusta: 303 verso `ritorno` (solo percorsi del sito: inizia con `/`, non con `//` o `/\`), altrimenti `/`.

## 5. Scheda Sito del foglio soci

`sincronizzaSoci` legge `'Sito'!A1:B20` subito dopo l'accesso al foglio, in un blocco a parte: un suo errore finisce
nel log e non ferma i soci. Righe riconosciute (titolo normalizzato): `Protezione` e `Parola segreta`. Cella della
parola vuota: si cancella `beta_parola` e torna a valere il secret. Nessuna modifica allo schema.

## 6. Pagina

HTML generato dal Worker (`lib/pagina-beta.ts`), CSS nel `<style>` della pagina, caratteri da `/fonts/caratteri.css`,
logo da `/img/`, montagne in SVG nel codice. CSP propria: `default-src 'none'`, stili e caratteri da `'self'`,
`form-action 'self'`, `frame-ancestors 'none'`. Testi in tema: "Vetta in costruzione", sentiero ancora da segnare,
"Incamminati".

Disposizione (rivista dopo la prima prova di Matteo sulla beta, 12 dicembre): da computer (da 900 px) le montagne
riempiono lo schermo e la scheda con il campo sta a sinistra, centrata in altezza, con la vetta a destra; campo e
pulsante restano nella prima schermata. Da telefono le montagne stanno in alto e la scheda si sovrappone sotto.
