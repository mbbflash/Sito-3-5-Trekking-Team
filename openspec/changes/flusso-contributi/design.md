# Design

## Context

Repo privata su GitHub Free, sito su Cloudflare Workers + D1 + R2 costruito con Vite e `@cloudflare/vite-plugin` v1. CI esistente in `.github/workflows/ci.yml` (tipi, lint, test API, spec, build, e2e). Deploy in produzione manuale. Un altro filone di lavoro sta migrando `src/` allo stack nuovo: questa change non tocca `src/` né `ci.yml`.

## Goals / Non-Goals

**Goals:** chiunque, anche senza competenze tecniche, porta una modifica online in autonomia; ogni modifica lascia traccia in una PR e nel registro; gli errori si fermano nei controlli automatici, non in una persona.

**Non-Goals:** review obbligatorie, deploy automatico in produzione, ambienti di anteprima con dati reali.

## Decisions

### 1. Squash merge fatto dall'autore, zero approvazioni
Ogni PR diventa un solo commit su `main` con il titolo della PR: lo storico resta leggibile e il registro ha una riga per PR. La protezione consigliata di `main` (quando disponibile) è: PR obbligatoria, 0 approvazioni, controlli "Tipi, lint, test API e spec" e "Test end-to-end" obbligatori, nessun CODEOWNERS, amministratori non vincolati. Su GitHub Free con repo privata la protezione non esiste; Matteo ha deciso (9 dicembre 2026) di restare privati senza Pro, quindi la regola resta scritta e i guardrail AI la ripetono.

Alternativa scartata: abilitare l'auto-merge con una Action. Un merge fatto con `GITHUB_TOKEN` non fa partire i workflow su `main` (registro e anteprima di base), quindi il merge lo avvia l'autore (o il suo assistente) dal pulsante o con `gh`.

### 2. Anteprime: un Worker separato e un alias per PR
Le preview URL di Cloudflare condividono i binding del Worker a cui appartengono: un alias del Worker di produzione userebbe il database dei soci. Per questo esiste l'ambiente `anteprima` in `wrangler.jsonc`, cioè un Worker `tre-quinti-trekking-anteprima` con D1 `tre-quinti-db-anteprima` e R2 `tre-quinti-foto-anteprima`.
- Su `main` (push o avvio manuale) il workflow fa `wrangler deploy` dell'ambiente: è anche il primo avvio del Worker.
- Su ogni PR fa `wrangler versions upload --preview-alias pr-<numero>`: l'indirizzo resta lo stesso per tutta la vita della PR e la versione attiva del Worker non cambia.
- Il build seleziona l'ambiente con `CLOUDFLARE_ENV=anteprima vite build`, come richiede il plugin Vite.
- Se mancano i secret o l'id del database è ancora quello segnaposto, il job finisce verde con un avviso: la CI non si blocca finché l'anteprima non è configurata.
- PR da fork: nessuna anteprima (GitHub non passa i secret).
- Tutte le PR condividono il database di anteprima: va bene perché contiene solo dati finti. Una PR che cambia lo schema documenta l'`ALTER TABLE` da lanciare anche lì.

### 3. Registro su un branch dedicato
`REGISTRO.md` viene rigenerato per intero a ogni push su `main` leggendo `git log --first-parent` (righe da `--numstat`, escluso `package-lock.json`) e, per i commit con `(#N)`, la sezione "Cosa cambia" della PR. Va sul branch `registro` e non su `main` perché:
- nessuna PR lo modifica, quindi niente conflitti tra PR aperte in parallelo;
- funziona anche il giorno in cui `main` verrà protetto (il bot non potrebbe scriverci).
Lo script è inline nel workflow (`actions/github-script`), senza dipendenze.

### 4. Guardrail AI in AGENTS.md
CLAUDE.md importa AGENTS.md, così valgono per Claude Code, Codex, Cursor e simili. Elenco esplicito di zone sensibili e di cose da non fare mai, e una sequenza fissa di lavoro (branch, change, codice, `npm run check`, PR, anteprima, merge).

### 5. Devcontainer
Immagine `mcr.microsoft.com/devcontainers/javascript-node:22`, `npm ci` e database locale alla creazione, porta 5173 inoltrata. Nessun segreto nel devcontainer.

## Risks / Trade-offs

- Senza protezione di `main` un push diretto o un merge con CI rossa restano possibili: mitigati dalle regole scritte e dai guardrail; risolti attivando la protezione (GitHub Pro o repo pubblica).
- Il token Cloudflare non è limitabile a un Worker: accesso in scrittura alla repo solo a persone fidate, token con i soli permessi Workers necessari, da ruotare se qualcuno lascia il progetto.
- Minuti di GitHub Actions: ogni push su una PR fa girare CI, e2e e anteprima. Con pochi contributor resta sotto i 2000 minuti gratuiti mensili.

## Migration Plan

Nessuna migrazione di dati. Passi una tantum per l'amministratore in `docs/contributi-e-segreti.md`: creare D1 e R2 di anteprima, incollare l'id in `wrangler.jsonc`, caricare schema e seed, creare il token e i secret GitHub, impostare il merge solo squash e la cancellazione dei branch.
