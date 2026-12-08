# Sito Tre Quinti Trekking Team

Sito pubblico di Tre Quinti Trekking APS con calendario delle uscite, richieste di adesione,
area soci con login e pannello del direttivo. Gira su **Cloudflare Workers + D1**.

- Istruzioni per pubblicarlo: [LEGGIMI.md](LEGGIMI.md)
- Regole grafiche (colori del logo, caratteri, componenti): [DESIGN.md](DESIGN.md)
- Anteprima con dati di esempio, apribile nel browser senza server: `anteprima/index.html`
  (area soci: demo@trequinti.it / sentieri)

## Struttura
- `src/index.js` – server: API, login, sessioni, calendario .ics
- `src/pagina.html` – tutte le pagine del sito
- `schema.sql` – tabelle del database; `seed.sql` – contenuti iniziali dal vecchio sito
- `public/img/` – logo e foto
