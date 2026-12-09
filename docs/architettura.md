# Architettura

## Schema generale

```
Browser (SPA in pagina.html)
   │  fetch JSON /api/*, cookie tq_sessione
   ▼
Cloudflare Worker (src/index.js) ── assets statici (public/img)
   │                    │
   ▼                    ▼
 D1 (SQLite)        R2 (foto pagine uscite)
```

- **Un solo Worker** gestisce tutto: pagina HTML, API, feed `.ics`, foto. Non ci sono server da mantenere.
- **Frontend**: `src/pagina.html` viene importato come testo (regola `Text` in `wrangler.toml`) e servito su `/`.
  È una single page app in JavaScript vanilla; la navigazione usa l'hash dell'URL (`#uscite`, `#area`, `#uscita-12`).
- **Assets**: i file in `public/` sono serviti direttamente da Cloudflare (`[assets]`), senza passare dal codice.
- **Database**: D1, cioè SQLite gestito da Cloudflare. Schema in `schema.sql`, nessun ORM.
- **Foto**: R2, caricate dall'editor delle pagine, salvate come `foto/<uuid>.<ext>` e servite su `/foto/<uuid>.<ext>`.

## Flusso di una richiesta

1. `/` e `/index.html` restituiscono la SPA con CSP e `X-Frame-Options: DENY`.
2. `/foto/*` legge da R2; `/calendario.ics` genera il feed.
3. `/api/*`:
   - richieste non GET con `Origin` diverso dal sito: 403;
   - API pubbliche (eventi, numeri, archivio, richiesta, iscrizione ospite, pagina uscita, setup, login, logout);
   - lettura della sessione dal cookie, poi API dei soci;
   - blocco se l'utente deve ancora cambiare la password temporanea;
   - API `/api/admin/*` solo per ruolo `direttivo`.
4. Errori non gestiti: log del Worker e 500 generico.

## Ruoli

| Ruolo | Come si ottiene | Cosa può fare |
|---|---|---|
| Visitatore | nessun login | sito pubblico, richiesta di adesione, iscrizione a uscite aperte |
| Socio | richiesta approvata o aggiunto a mano | area soci |
| Direttivo | primo avvio, oppure promosso da un altro membro del direttivo | tutto, incluso il pannello di gestione |

## Contenuti

- **Nel database**: uscite, pagine delle uscite (JSON a blocchi in `eventi.pagina`), soci, richieste, iscrizioni, avvisi, documenti, proposte.
- **Nel codice** (`src/pagina.html`): direttivo, convenzioni, FAQ, contatti, link Telegram. Per cambiarli serve un deploy.

## Deploy e ambienti

Un solo ambiente di produzione, pubblicato a mano con `wrangler deploy`. Non c'è staging.
Per lo sviluppo si usa `wrangler dev` con D1 locale. GitHub Actions valida solo le spec OpenSpec.

## Limiti del piano gratuito (indicativi, da verificare sulla documentazione Cloudflare)

Workers 100.000 richieste al giorno, D1 5 GB e 5 milioni di letture al giorno, R2 10 GB.
Per un'associazione con qualche centinaio di soci sono ampiamente sufficienti.
