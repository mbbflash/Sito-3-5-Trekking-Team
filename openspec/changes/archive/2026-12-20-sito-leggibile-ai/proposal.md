# Proposal

## Why

Il sito deve essere leggibile liberamente da LLM e assistenti AI (GPTBot, ClaudeBot, PerplexityBot, Google-Extended,
ricerche web dei chatbot). Oggi nessuno li blocca: su Cloudflare "Block AI bots", AI Crawl Control, Bot Fight Mode e
robots.txt gestito sono spenti, e `robots.txt` lascia entrare tutti tranne le aree riservate. Però il frontend è
un'applicazione React a pagina singola: chi non esegue JavaScript, cioè quasi tutti i lettori AI, riceve solo
titolo, descrizione e dati strutturati, con il corpo della pagina vuoto. Le pagine si trovano ma il testo non c'è.

## What Changes

- Il Worker scrive dentro `index.html`, per ogni indirizzo pubblico (home, eventi, archivio, pagina di un evento,
  pagine del sito), una versione semplice del contenuto in HTML: titolo, testi dei blocchi, elenco degli eventi, link.
  React la sostituisce appena parte. Nel browser con JavaScript resta nascosta, in quello senza JavaScript si vede.
- Nuovo `/llms.txt` (formato llmstxt.org) con chi è l'associazione, le pagine pubbliche e i prossimi eventi, e
  `/llms-full.txt` con il testo completo delle pagine pubbliche e dei prossimi eventi, in Markdown.
- `robots.txt` dichiara che i contenuti pubblici si possono usare per ricerca, risposte AI e addestramento
  (`Content-Signal: search=yes, ai-input=yes, ai-train=yes`, scelta di Matteo) e indica `/llms.txt`.

Resta fuori:
- informativa privacy e statuto, che sono testi del frontend (`src/app/dati.ts`): per ora solo titolo, descrizione e
  link, il loro testo resta visibile solo con JavaScript;
- nessuna impostazione Cloudflare cambia;
- l'avviso "Vetta in costruzione", se riacceso, continua a fermare anche i lettori AI;
- area soci, pannello del direttivo, `/api/`, `/primo-accesso` e `/disdici` restano esclusi come oggi.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `sito-pubblico`: robots.txt con i segnali per le AI; nuovi requisiti per il testo delle pagine nell'HTML del server
  e per `/llms.txt` e `/llms-full.txt`.

## Impact

- `src/worker/contenuti-pubblici.ts` (nuovo), `src/worker/index.ts` (rotte e riscrittura di `#radice`),
  `src/worker/meta-pagine.ts` (funzione comune per leggere i blocchi di una pagina), `public/robots.txt`,
  `src/app/stili.css` (regola che nasconde il testo del server a chi ha JavaScript), test in `tests/api/`, README.
- Dati personali (GDPR): nessun dato nuovo esce. Il testo del server contiene solo quello che le pagine pubbliche e
  le API pubbliche già mostrano (testi delle pagine, eventi pubblicati con data, ritrovo e descrizione). Niente
  iscritti, nomi dei soci, contatti del giorno o bozze.
- Sicurezza: il testo dei blocchi passa da `esc()`/`formatta()` prima di finire nell'HTML; nessuna nuova rotta che
  scrive. Peso: un po' di HTML in più per pagina, nessun JavaScript in più nel primo caricamento.
