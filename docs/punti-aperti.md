# Punti aperti

Problemi noti e miglioramenti emersi dalla revisione del codice (dicembre 2026).
Ognuno, se si decide di affrontarlo, passa da una change OpenSpec.

## Configurazione e deploy
- `wrangler.jsonc` contiene ancora `database_id = "INCOLLA-QUI-L-ID-DEL-DATABASE"`: la configurazione di produzione non è nella repo.
- Nessun ambiente di staging; il deploy è manuale. I test automatici coprono per ora solo le API pubbliche e la home (crescono con la fase 1 della migrazione).
- Il dominio `trequintitrekking.it` punta ancora a Google Sites; la migrazione è descritta in LEGGIMI.md ma non fatta.
- Mancano le foto `home.jpg` e `associazione.jpg` in `public/img/`.
- `anteprima/index.html` è una copia manuale di `src/pagina.html` e tende a disallinearsi.

## Sicurezza
- `SETUP_CODE` è facoltativo nel codice: se non viene impostato, chiunque arrivi per primo sul sito appena pubblicato può creare l'account del direttivo.
- Il limite tentativi è per IP + email: non frena attacchi distribuiti su una stessa email né password spraying su molte email.
- I token di sessione sono salvati in chiaro nel database (meglio salvarne l'hash) e durano 30 giorni.
- Mancano `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`; la CSP permette `'unsafe-inline'` negli script.
- Il controllo CSRF accetta richieste senza intestazione `Origin` (mitigato da `SameSite=Lax`).
- I moduli pubblici hanno solo un campo trappola: valutare Cloudflare Turnstile.
- L'esportazione CSV non neutralizza le celle che iniziano con `=`, `+`, `-`, `@` (CSV injection in Excel).
- PBKDF2 a 100.000 iterazioni è il massimo consentito dai Workers ma sotto le raccomandazioni OWASP attuali.

## Dati personali (GDPR)
- Nessuna regola di conservazione: richieste rifiutate, iscrizioni degli ospiti e soci disattivati restano per sempre.
- La tabella `tentativi_login` viene ripulita solo dopo un login riuscito.

## Manutenzione
- Le foto su R2 non vengono mai cancellate, anche se nessuna pagina le usa più.
- Tutto il backend è in un file e tutto il frontend in un altro: con nuove feature conviene dividerli in moduli.
- Il sito non è ancora una PWA (manca manifest, service worker, funzionamento offline).
