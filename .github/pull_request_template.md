## Cosa cambia

<!-- Una o due frasi semplici sul concetto della modifica, senza termini tecnici.
Questo paragrafo finisce nel registro dei cambiamenti (REGISTRO.md). -->

## Change OpenSpec

- [ ] Questa PR implementa la change `openspec/changes/<nome>/`
- [ ] Oppure è esente (refuso, dipendenze, bugfix verso le spec esistenti): motivo …

## Guide web moderne

<!-- Obbligatoria se la PR cambia codice che gira nel browser: src/app/ (compresi CSS e service worker), src/quiz/,
index.html, quiz.html, anteprima.html, public/manifest.webmanifest (AGENTS.md, sezione "Guide web moderne").
Le guide si cercano in .claude/skills/modern-web-guidance/INDICE.md, senza usare npx. Altrimenti spunta "Non serve". -->

- [ ] Cercate e lette le guide pertinenti prima di scrivere il codice, e il codice le segue
- [ ] Non serve: la PR non tocca codice del browser, oppure è un refuso

Guide usate (o "nessuna pertinente"): …

## Skill Cloudflare (backend)

<!-- Obbligatoria se la PR cambia src/worker/ o wrangler.jsonc: workers-best-practices, e durable-objects se tocca quiz o
presenze in diretta (AGENTS.md, sezione "Skill Cloudflare"). Sono in .claude/skills/. Altrimenti spunta "Non serve". -->

- [ ] Letta `workers-best-practices` prima di scrivere il codice, e difetti introdotti dalla PR corretti
- [ ] Letta anche `durable-objects`: la PR tocca un Durable Object
- [ ] Non serve: la PR non tocca il backend, oppure è un refuso

Guide usate: …

## Revisione di design (Impeccable)

<!-- Obbligatoria se la PR cambia file in src/app/, src/quiz/, index.html, quiz.html, anteprima.html o public/img/
(AGENTS.md, sezione "Skill di design"). Altrimenti spunta "Non serve". -->

- [ ] Fatte `critique` e `audit` di Impeccable sulle schermate toccate (tutte quelle che mostrano un file cambiato, anche se cambia solo un testo), telefono e computer, tema chiaro e scuro
- [ ] Problemi P0 e P1 corretti (o scritti qui sotto come da fare, se escono dalla modifica)
- [ ] Non serve: la PR non tocca l'interfaccia, oppure è un refuso

Schermate guardate e esito: …

## Revisione di sicurezza

<!-- Obbligatoria se la PR tocca login, sessioni, permessi, database, dati dei soci o intestazioni di sicurezza
(AGENTS.md, sezione "Skill di sicurezza"). La repo è pubblica: qui non si scrivono risultati né falle trovate. -->

- [ ] Fatta la revisione della modifica con la skill `security-audit`, difetti introdotti dalla PR corretti
- [ ] Non serve: la PR non tocca queste parti

## Zone sensibili

<!-- Spunta solo se la PR le tocca. Ognuna deve essere prevista esplicitamente dalla change. -->

- [ ] Schema del database (`schema.sql`): c'è la migrazione nuova in `migrations/` (la applica il workflow)
- [ ] Login, sessioni, ruoli o permessi
- [ ] Workflow GitHub, `wrangler.jsonc`, `vite.config.ts` o devcontainer
- [ ] Nuove dipendenze in `package.json`

## Prima del merge

- [ ] `npm run check` passa in locale
- [ ] Tutti i controlli della CI sono verdi
- [ ] Ho aperto l'anteprima (link nel commento automatico) e la modifica funziona da telefono e computer
- [ ] Nessun segreto e nessun dato reale dei soci nel codice
- [ ] `README.md` ancora vero dopo questa PR (comportamento, architettura, comandi, indirizzi, pubblicazione) e `docs/` aggiornati se serve

<!-- A CI verde: "Squash and merge", senza attendere approvazioni. -->
