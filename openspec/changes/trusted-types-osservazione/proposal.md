## Why

Il sito scrive HTML in una quindicina di punti (`dangerouslySetInnerHTML`, `innerHTML`, `DOMParser`) e carica due
script da indirizzi calcolati (service worker e Turnstile). Oggi la sicurezza di questi punti dipende solo dal fatto
che il testo passi da `esc()` o `formatta()`: se un giorno un punto nuovo dimentica di farlo, nessuno se ne accorge.
Trusted Types fa segnalare al browser ogni scrittura di questo tipo che non passa da una politica dichiarata. Proposta 8
del documento "Proposte di ammodernamento con le guide web moderne", scelta da Matteo: prima solo in osservazione.

## What Changes

- **Zona sensibile, intestazioni di sicurezza**: il Worker aggiunge alle pagine del sito
  `Content-Security-Policy-Report-Only: require-trusted-types-for 'script'`. Non blocca nulla; la CSP vera resta
  identica. Il quiz non cambia.
- Nuovo `src/app/fidato.ts` con la politica `tq`: `htmlFidato()` per l'HTML già reso sicuro, `scriptFidato()` che
  ammette solo script del sito e di Turnstile. Tutti i punti che scrivono HTML o indirizzi di script passano da lì.
- Il frontend ascolta `securitypolicyviolation` e porta le violazioni nel registro degli errori (solo tipo di scrittura
  e file, mai il testo).
- Zod in modalità `jitless`: non prova più `new Function`, che la CSP vieta già e che Trusted Types segnalerebbe.

## Capabilities

### New Capabilities

### Modified Capabilities

- `piattaforma-sicurezza`: nuovo requisito "Trusted Types in osservazione".

## Impact

- `src/worker/index.ts` (intestazione), `src/app/fidato.ts`, `src/app/segnala-errori.ts`, i componenti con
  `dangerouslySetInnerHTML`, `gpx.ts`, `AntiRobot.tsx`, `pwa/registra.ts`, `anteprima/avvio.ts`, `src/shared/schemi.ts`.
- `AGENTS.md` (regola sull'HTML) e `docs/architettura.md`.
- Nessuna dipendenza, nessun cambiamento visibile, peso del JavaScript quasi invariato.
