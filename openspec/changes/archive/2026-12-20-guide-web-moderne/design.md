# Design

## Dove sta

`.claude/skills/modern-web-guidance/`, accanto a OpenSpec e Impeccable. Claude Code la carica da sola; gli altri
assistenti (Codex, Cursor...) la usano leggendo `SKILL.md` quando AGENTS.md lo indica. Non la duplichiamo in
`.agents/skills/`, come per Impeccable, per non avere due copie da allineare.

## Cosa copiamo

Dal pacchetto npm `modern-web-guidance` 1.0.5 (guide `2026_12_03-43a3eefc`, pubblicato il 14 dicembre 2026), che
coincide con il commit `f86bda7` della repo GitHub `GoogleChrome/modern-web-guidance`:

- `guides/`: 217 file markdown in 17 categorie, copiati senza modifiche così un aggiornamento si confronta con un diff;
- `LICENSE`: Apache 2.0, identico all'originale.

Generiamo noi:

- `INDICE.md`: una riga per guida (id, file, descrizione in inglese) presa da `gen/guides.json` del pacchetto. Sostituisce
  la ricerca semantica del comando `search`: si cerca con `grep` o con lo strumento di ricerca dell'assistente;
- `SKILL.md`: stesso nome e stessa descrizione dell'originale (che fa partire la skill su ogni lavoro HTML, CSS e JS del
  browser), sezione "Regole di questo progetto" in testa, flusso riscritto per leggere i file locali al posto di
  `npx ... search` e `npx ... retrieve`, il resto (adattamento a React, supporto dei browser) uguale all'originale;
- `PROVENIENZA.md`: fonte, versione, licenze, cosa abbiamo escluso, come aggiornare.

Le guide si richiamano tra loro con la frase `npx -y modern-web-guidance@latest retrieve "<id>"`: la sezione "Regole di
questo progetto" dice di leggere al suo posto `guides/<categoria>/<id>.md`. Abbiamo controllato che ogni id citato
esista come file.

## Cosa lasciamo fuori, e perché

- `modern-web.mjs`, `search.mjs`, `legacy-scan.mjs` (5 MB di codice compresso), `watchdog/`: il comando scarica il
  pacchetto da npm a ogni uso (`@latest`, quindi codice che può cambiare senza che nessuno lo rilegga) e, se non si
  spegne con `DISABLE_TELEMETRY=1`, avvia un processo che manda a `play.googleapis.com` dati d'uso (comandi, guide
  lette, agente usato). Stampa anche messaggi rivolti all'assistente ("insisti perché l'utente aggiorni") che non
  vogliamo nel nostro flusso.
- `gen/` (dati per la ricerca semantica): servono solo al comando.
- `skills/chrome-extensions/`: riguarda le estensioni di Chrome, non il sito.
- I file per gli altri marketplace e plugin (`.claude-plugin/`, `.codex-plugin/`, `policies/`...).

Senza `legacy-scan` la ricerca di codice vecchio da ammodernare si fa leggendo le guide e il codice. La scansione fatta
una volta per presentare le proposte iniziali a Matteo è stata eseguita fuori dalla repo, con la telemetria spenta.

## Quando è obbligatoria

Sui file che girano nel browser: `src/app/` (componenti, CSS, service worker in `src/app/pwa/`), `src/quiz/`, le tre
pagine HTML e `public/manifest.webmanifest`. Non su Worker, database, test, CI e documenti (la descrizione originale
della skill esclude backend, infrastruttura e strumenti). Tre momenti:

1. explore e design della change: si cercano le guide pertinenti e si citano in `design.md`;
2. scrittura del codice: si leggono per intero prima di scrivere, insieme alla guida generale della disciplina
   (`html`, `css`, `js`, `forms`, `accessibility`, `performance`, `security`...);
3. PR: sezione "Guide web moderne" con le guide usate, oppure "nessuna pertinente" o "non serve".

Nessun controllo in CI, come per Impeccable: la regola sta in AGENTS.md, CLAUDE.md, CONTRIBUTING.md e nel modello della
PR. Si può aggiungere un controllo più avanti con una change propria.

## Precedenze

- `DESIGN.md` prevale per la grafica (colori, forme, animazioni): le guide dicono *come* costruire un elemento con le
  funzioni del browser, Impeccable e `DESIGN.md` dicono *come deve apparire*.
- `AGENTS.md` prevale per sicurezza e dipendenze: una guida che suggerisce una libreria (polyfill) non basta per
  aggiungerla, serve una change che lo preveda.
- Supporto dei browser: vale la regola predefinita delle guide (funzioni "Baseline Widely available" senza
  alternative; quelle più recenti solo con l'alternativa indicata dalla guida o come miglioramento progressivo). I soci
  usano soprattutto il telefono, anche iPhone con Safari: la regola predefinita li protegge.

## Licenze

Il codice del progetto originale è Apache 2.0, le guide sono CC BY 4.0 (dichiarato nel README originale). Teniamo il
testo Apache nella cartella, l'attribuzione e il link alla CC BY 4.0 in `PROVENIENZA.md` e in `README.md`, e
dichiariamo che `guides/` non è modificata mentre `SKILL.md` è riscritta in parte e `INDICE.md` è derivato. Entrambe
sono compatibili con la licenza MIT della repo per file distribuiti insieme.

## Piano gratuito Cloudflare

Nessun impatto: i file stanno solo nella repo, non vengono pubblicati.
