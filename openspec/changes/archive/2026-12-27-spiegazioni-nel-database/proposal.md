# Nomi e spiegazioni dei secret nel database

## Why

In Avvisi tecnici le date e gli indirizzi stanno nel database, mentre nomi e spiegazioni di partenza sono scritti nel codice e il database
tiene solo quello che il direttivo cambia. Il direttivo vuole un posto solo: tutto nel database, senza elenchi nel codice.

## What Changes

- Le tre sezioni di Avvisi tecnici mostrano solo quello che c'è nel database.
- Una migrazione copia una volta sola nel database i nomi e le spiegazioni di oggi, senza toccare date, indirizzi e modifiche già fatte.
- **BREAKING** Spariscono "Torna al testo di partenza" e "Rimetti le voci tolte": una spiegazione cambiata o una voce tolta, una volta
  salvata, non si recupera dal pannello.
- Sparisce il controllo che teneva uguali guida e pannello. Il link alla guida completa resta.

Resta fuori:
- cambiare dal pannello i secret veri, che restano su Cloudflare e GitHub;
- aggiornare la guida del progetto con quello che si scrive dal pannello.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `gestione-direttivo`: spiegazioni ed elenchi dei secret letti solo dal database.

## Impact

- Database: migrazione `0041_spiegazioni_dei_secret.sql`, soli dati, sulla riga `avvisi_tecnici` di `impostazioni`. Lo schema non cambia. Si
  applica da sola, all'anteprima dopo il merge e alla produzione con la pubblicazione.
- Codice: `src/shared/avvisi-tecnici.ts`, `src/worker/avvisi-tecnici.ts`, la card `AvvisiTecnici.tsx`, i dati finti dell'anteprima. Si tolgono
  `src/app/chiavi-sito.ts`, `scripts/chiavi-guida.ts` e il suo passo in `npm run lint`.
- API: in `GET` e `PUT /api/admin/avvisi-tecnici` `fisse` e `impostazioni` diventano `senzaScadenza` e `impostazioniSegrete`, due elenchi
  semplici sempre presenti.
- Sicurezza: stessa rotta riservata al direttivo ed esclusa dal connettore, stesso freno sui valori. Nella migrazione solo testi già
  pubblici, mai date, indirizzi o valori.
- Documenti: `docs/api.md`, `docs/database.md`, `docs/contributi-e-segreti.md`.
