# Design

## Context

`paginaApp()` in `src/worker/index.ts` serve `index.html` per ogni indirizzo del frontend e `conMeta()`
(`src/worker/meta-pagine.ts`) ne riscrive l'intestazione con HTMLRewriter. Il corpo è `<div id="radice"></div>`,
riempito da React con `createRoot().render()`, che alla prima scrittura toglie quello che il contenitore aveva dentro.
I blocchi delle pagine sono già normalizzati da `pulisciPagina()`/`pulisciBlocchi()` e i loro testi usano la piccola
formattazione di `formatta()` (`**grassetto**`, `[parole](indirizzo)`, elenchi con `- `).

## Goals / Non-Goals

**Goals:**
- Chi legge l'HTML senza eseguire JavaScript trova il testo vero delle pagine pubbliche.
- Un indice per LLM (`/llms.txt`) e un testo completo (`/llms-full.txt`) sempre aggiornati dal database.
- Nessun cambiamento visibile per chi usa il sito con JavaScript, nessun lampo all'avvio.

**Non-Goals:**
- Rendering lato server dell'app React (troppo pesante per il piano gratuito e per il codice attuale).
- Privacy e statuto nel testo del server (vedi proposta).

## Decisions

1. **Un solo modulo per i contenuti pubblici** (`src/worker/contenuti-pubblici.ts`). Trasforma blocchi ed eventi in
   una lista di nodi semplici (titolo, paragrafo, elenco, link) e da lì produce sia l'HTML per `#radice` sia il
   Markdown per `llms-full.txt`. Così le due uscite dicono la stessa cosa. In alternativa si poteva scrivere due
   convertitori separati, ma divergerebbero.
2. **HTML sicuro**: i paragrafi passano da `formatta()`, gli elenchi da `formattaRiga()`, titoli e link da `esc()`;
   i link restano quelli già ammessi dalla normalizzazione dei blocchi (`/`, `https:`, `mailto:`, `tel:`).
3. **Dove va il testo**: HTMLRewriter su `#radice` con `setInnerContent(..., { html: true })`, dentro un
   `<div class="testo-server">` con una piccola navigazione e un `<main>` con un solo `<h1>` (guida `html`:
   un `h1` per pagina, titoli in ordine, landmark semantici). React lo sostituisce al primo render.
4. **Nascosto a chi ha JavaScript, senza lampi**: in `stili.css` `.testo-server { display: none }` e
   `@media (scripting: none) { .testo-server { display: block } }`. Il foglio di stile è nell'intestazione e blocca
   il primo disegno, quindi il testo non si vede mai prima di React. I browser che non conoscono `scripting` (guida
   `css`, miglioramento progressivo) restano col testo nascosto, come oggi. I lettori AI non applicano CSS e leggono
   l'HTML. Il contenuto è lo stesso che React mostra, quindi non è testo nascosto ingannevole.
5. **Indirizzi**: home (blocchi della home, con al posto dei blocchi automatici l'elenco dei prossimi eventi),
   `/eventi` (prossimi eventi), `/eventi?vista=archivio` (ultimi 300 passati), `/eventi/<id>` (dettagli, descrizione e
   blocchi della pagina pubblicata), pagine del sito pubblicate (stessa logica della guida per la prima uscita usata
   per i metadati). Le altre pagine (404, area soci, privacy, statuto) non ricevono testo.
6. **llms.txt e llms-full.txt**: rotte `GET` nel Worker, `text/plain` (il Markdown è testo), cache pubblica di un'ora
   come la mappa del sito. Indirizzi assoluti su `https://trequintitrekking.it` (stessa `origineCanonica()`).
   `llms-full.txt` ha la home, le pagine del sito e i prossimi eventi con pagina pubblicata, al massimo 30.
7. **robots.txt**: resta un file statico; si aggiunge `Content-Signal: search=yes, ai-input=yes, ai-train=yes` nel
   gruppo `User-agent: *` e un commento con l'indirizzo di `llms.txt`.

Guide web moderne lette: `guides/html/html.md` (titoli e landmark), `guides/css/css.md` (miglioramento progressivo
delle media query), `guides/accessibility/accessibility.md` (il testo nascosto con `display: none` non arriva ai
lettori di schermo, e React lo sostituisce prima che serva).

## Risks / Trade-offs

- Qualche lettura in più dal database per pagina (al massimo due query leggere): resta nel piano gratuito di D1.
- Se il database non risponde la pagina parte senza testo, come oggi parte senza metadati.
- Nessuna migrazione del database.
