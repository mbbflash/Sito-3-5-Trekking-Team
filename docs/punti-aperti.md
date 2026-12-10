# Punti aperti

Problemi noti e miglioramenti emersi dalla revisione del codice (dicembre 2026).
Ognuno, se si decide di affrontarlo, passa da una change OpenSpec.

## Da riprendere (stato al 10 dicembre 2026)
- Foglio soci: per la riga 97 (email condivisa da due persone) il direttivo chiede un'email personale e la scrive nel
  foglio; la regola resta un account per email (decisione di Matteo, 10 dicembre 2026). Aggiungere il secret
  `FOGLIO_VOLONTARI_SCHEDA` = "Libro Volontari" se non c'è. Verificare sul foglio vero che un telefono approvato
  finisca nelle risposte del modulo (vedi docs/foglio-soci.md, "Libro Soci con formule").
- Change ancora aperte: `modulo-iscrizione-integrato` (prova sul foglio vero e chiusura del modulo Google, non urgente)
  e `lista-attesa` (colonne già create su entrambi i database; manca la prova su beta, poi si archivia). Le altre sono archiviate in `openspec/changes/archive/`.
- Archivio del vecchio sito importato sulla beta il 10 dicembre 2026 (70 uscite, 90 foto). Il branch
  `claude/foto-vecchio-sito` resta come copia delle foto originali e serve al workflow **Importa vecchio sito**.

## Configurazione e deploy
- La pubblicazione su `beta.trequintitrekking.it` è manuale (workflow **Pubblica in produzione**); ogni PR ha la sua anteprima con dati finti. I test coprono tutte le API (`tests/api/`) e le schermate principali (`tests/e2e/`).
- Il dominio `trequintitrekking.it` punta ancora a Google Sites; la migrazione è descritta in LEGGIMI.md ma non fatta.

## Sicurezza
- `SETUP_CODE` è facoltativo nel codice: se non viene impostato, chiunque arrivi per primo sul sito appena pubblicato può creare l'account del direttivo.
- Il limite tentativi è per IP + email: non frena attacchi distribuiti su una stessa email né password spraying su molte email.
- I token di sessione sono salvati in chiaro nel database (meglio salvarne l'hash) e durano 30 giorni.
- Mancano `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`; la CSP permette `'unsafe-inline'` negli stili (negli script no, tranne in `vite dev`).
- Il controllo CSRF accetta richieste senza intestazione `Origin` (mitigato da `SameSite=Lax`).
- I moduli pubblici hanno solo un campo trappola: valutare Cloudflare Turnstile.
- L'esportazione CSV non neutralizza le celle che iniziano con `=`, `+`, `-`, `@` (CSV injection in Excel).
- PBKDF2 a 100.000 iterazioni è il massimo consentito dai Workers ma sotto le raccomandazioni OWASP attuali.

## Dati personali (GDPR)
- La pulizia automatica (12 mesi) cancella iscrizioni degli ospiti e richieste rifiutate e svuota le richieste approvate; i soci disattivati invece restano per sempre.
- La tabella `tentativi_login` viene ripulita solo dopo un login riuscito.

## Manutenzione
- Le foto su R2 non vengono mai cancellate, anche se nessuna pagina le usa più.
