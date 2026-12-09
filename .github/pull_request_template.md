## Cosa cambia

<!-- Una o due frasi semplici sul concetto della modifica, senza termini tecnici.
Questo paragrafo finisce nel registro dei cambiamenti (REGISTRO.md). -->

## Change OpenSpec

- [ ] Questa PR implementa la change `openspec/changes/<nome>/`
- [ ] Oppure è esente (refuso, dipendenze, bugfix verso le spec esistenti): motivo …

## Zone sensibili

<!-- Spunta solo se la PR le tocca. Ognuna deve essere prevista esplicitamente dalla change. -->

- [ ] Schema del database (`schema.sql`): l'`ALTER TABLE` per produzione e anteprima è scritto nella change
- [ ] Login, sessioni, ruoli o permessi
- [ ] Workflow GitHub, `wrangler.jsonc`, `vite.config.ts` o devcontainer
- [ ] Nuove dipendenze in `package.json`

## Prima del merge

- [ ] `npm run check` passa in locale
- [ ] Tutti i controlli della CI sono verdi
- [ ] Ho aperto l'anteprima (link nel commento automatico) e la modifica funziona da telefono e computer
- [ ] Nessun segreto e nessun dato reale dei soci nel codice
- [ ] `anteprima/index.html` allineata se è cambiato `src/pagina.html`
- [ ] `VERSIONE` in `public/sw.js` cambiata se sono cambiati `src/pagina.html` o `public/sw.js`
- [ ] `README.md` ancora vero dopo questa PR (comportamento, architettura, comandi, indirizzi, pubblicazione) e `docs/` aggiornati se serve

<!-- A CI verde: "Squash and merge", senza attendere approvazioni. -->
