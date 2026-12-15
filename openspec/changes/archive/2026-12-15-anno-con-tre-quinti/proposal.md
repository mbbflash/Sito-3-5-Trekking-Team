## Why

Lo storico delle presenze è stato importato (change storico-presenze) e "I miei eventi" ha già riepilogo, traguardi e
compagni di viaggio, ma su tutta la vita da socio. A fine anno manca un modo semplice e piacevole per rivedere il
proprio anno e condividerlo, che fa anche un po' di passaparola per l'associazione (proposta 18 del documento delle
proposte, scelta dal direttivo).

## What Changes

- In "I miei eventi", dal 1° dicembre al 31 gennaio, una scheda "Il tuo anno con 3/5": a dicembre l'anno in corso,
  a gennaio quello appena chiuso. Compare solo se il socio ha almeno un evento fatto in quell'anno.
- Dentro: eventi fatti, km a piedi, metri di salita, l'escursione con più dislivello, il mese più attivo, i traguardi
  raggiunti in quell'anno e i compagni di viaggio più frequenti dell'anno (con le stesse regole dei compagni di
  viaggio: chi ha scelto di non comparire resta "Un'altra persona").
- Un pulsante prepara un'immagine verticale 1080 × 1920 da scaricare o condividere nelle storie, disegnata nel browser
  con lo stesso stile delle copertine social. Nell'immagine solo i numeri del socio e il suo nome, nessun compagno
  di viaggio e nessun confronto con altri soci.
- Un interruttore "Il tuo anno con 3/5" nella card "Funzioni del sito" del direttivo (acceso di partenza) la
  nasconde a tutti.
- `GET /api/mie/compagni` accetta `?anno=AAAA` per contare solo le uscite di quell'anno.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `iscrizioni-uscite`: riepilogo personale dell'anno in "I miei eventi".

## Impact

- Codice condiviso: `src/shared/anno.ts` (calcolo puro, testato in `tests/unit/anno.test.ts`).
- Worker: parametro `anno` di `/api/mie/compagni` (`compagniDi` in `src/worker/viaggi-auto.ts`).
- Frontend: scheda in `src/app/pagine/area/Storico.tsx`, disegno dell'immagine in
  `src/app/componenti/copertina-anno.ts`; server finto dell'anteprima.
- Nessun cambio a schema del database, login, permessi, workflow o configurazione Cloudflare. Nessuna dipendenza.
- Dati personali: niente di nuovo lascia il server; l'immagine nasce nel browser del socio e resta lì finché non
  sceglie di condividerla.
