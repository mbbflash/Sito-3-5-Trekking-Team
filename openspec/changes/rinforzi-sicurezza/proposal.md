# Proposal

## Why

`docs/punti-aperti.md` elenca alcuni punti deboli di sicurezza emersi dalla revisione del codice. Matteo
(10 dicembre 2026) ha chiesto di portare avanti il lavoro in sospeso. Questa change raccoglie quelli che si
risolvono nel codice, senza servizi esterni, costi o azioni manuali su Cloudflare.

## What Changes

- **Intestazioni di sicurezza su ogni risposta del Worker** (pagine, API, file serviti dal Worker):
  `Strict-Transport-Security: max-age=31536000`, `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin`. La CSP e `X-Frame-Options` della pagina restano come sono.
- **Token di sessione salvati come hash**: nel cookie resta il token casuale, nella tabella `sessioni` si salva
  il suo SHA-256 (esadecimale). Chi legge il database non può usare le sessioni. Nessuna colonna nuova: la colonna
  `token` contiene l'hash.
- **Pulizia della tabella `tentativi_login`**: la pulizia notturna cancella le righe più vecchie della finestra di
  15 minuti, oltre all'azzeramento già fatto dopo un login riuscito.
- **CSV degli iscritti protetto**: le celle che iniziano con `=`, `+`, `-`, `@`, tabulazione o ritorno a capo
  ricevono un apostrofo davanti, così Excel non le esegue come formule; i telefoni come `+39 333...` restano come sono.

Scartati, con il motivo:
- `SETUP_CODE` obbligatorio: il database di produzione ha già gli utenti e il workflow di pubblicazione imposta il
  secret; renderlo obbligatorio complicherebbe sviluppo locale e test e2e senza ridurre un rischio reale.
- `'unsafe-inline'` negli stili: serve a React per gli attributi `style`; toglierlo richiede di riscrivere i
  componenti, non vale il rischio residuo (script già bloccati).
- Turnstile, rate limit distribuito, PBKDF2 oltre 100.000 iterazioni, CSRF senza `Origin`: servono servizi esterni o
  non sono possibili sui Workers; restano in `docs/punti-aperti.md`.

## Impact

- Zone sensibili toccate e previste da questa change: intestazioni di sicurezza, sessioni di login.
- Al primo deploy le sessioni esistenti non valgono più (il database ha i token in chiaro): ogni socio rientra una
  volta. L'area soci offline della PWA resta leggibile.
- Nessun `ALTER TABLE`, nessuna dipendenza nuova, nessun costo.

## Capabilities

### Modified Capabilities
- `piattaforma-sicurezza`: intestazioni su ogni risposta.
- `autenticazione`: token salvati come hash, pulizia dei tentativi.
- `gestione-direttivo`: CSV protetto dalle formule.
