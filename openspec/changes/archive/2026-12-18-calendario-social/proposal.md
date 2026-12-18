## Why

A fine mese il direttivo sceglie le uscite del mese dopo e le annuncia sui social con una grafica a calendario, oggi fatta a mano su Canva. Come per le copertine delle escursioni, il sito può prepararla da solo con i dati già inseriti.

## What Changes

- In Uscite del direttivo, accanto a "+ Nuova uscita", il pulsante **Calendario del mese**: si sceglie il mese (proposto quello successivo) e si apre l'anteprima.
- Il sito genera nel browser due PNG nello stile scelto dal direttivo (cornice bordeaux, fondo bianco, righe con riquadro della data): **post 1080×1350** e **storia 1080×1920** con lo spazio per lo sticker link.
- Ogni riga: giorno e data, titolo, località di partenza (dalle box del percorso, se c'è) e difficoltà. Compaiono le uscite pubblicate del mese, bozze escluse, in ordine di data; da 1 a 8 per immagine (oltre, si riducono le righe).
- In alto i loghi AICS e Tre Quinti; sotto l'elenco "Eventi riservati ai soci" se tutte le uscite del mese sono solo per soci.
- **Testo per Telegram** pronto da copiare (mese, elenco con data, titolo e difficoltà, link al calendario del sito), con **Scarica**, **Condividi** e **Copia testo** come nelle copertine.
- Nessuna API nuova: usa le uscite già caricate nel pannello.

## Capabilities

### New Capabilities

### Modified Capabilities
- `copertine-social`: si aggiunge il calendario del mese.

## Impact

- `src/app/componenti/calendario-social.ts` (disegno, caricato a parte), `CalendarioSocial.tsx`, pulsante in `Direttivo.tsx`, logo AICS in `public/img/`, test unitari ed e2e.
