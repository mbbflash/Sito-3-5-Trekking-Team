## Why

Il direttivo pubblica sui social, oltre alle uscite, annunci, caroselli, curiosità e consigli, oggi fatti a mano su Canva. Vuole un generatore nel sito con lo stesso stile delle copertine delle escursioni, con testi già proposti da modificare, e un calendario del mese in cui sceglie lui quali uscite mettere.

## What Changes

- Nel gruppo **Sito** del direttivo una voce nuova, **Post social**, con quattro tipi:
  - **Annuncio** (una immagine: titolo, sottotitolo, testo breve, eventuale data e pulsante "Iscriviti dal link");
  - **Carosello** (da 3 a 8 schede: copertina, schede di contenuto con titolo e testo, scheda finale con invito a seguirci);
  - **Curiosità** e **Consiglio** (una immagine o un breve carosello, con un'etichetta "Lo sapevi?" / "Consiglio dello zaino").
- Stile delle copertine delle escursioni: foto a tutta pagina scelta dal telefono con velo bordeaux in basso, titolo grande in maiuscolo, etichette a pillola, logo bianco; senza foto, fondo bordeaux con montagne. Contrasto dei testi almeno 4,5:1.
- Formati: **post 1080×1350** (4:5) e **storia 1080×1920** con spazio per lo sticker link; ogni scheda si scarica o si condivide, il carosello anche tutto insieme.
- **Testi proposti**: una raccolta di testi pronti scritti per Tre Quinti (curiosità su Apuane, Garfagnana e montagna, consigli di sicurezza e attrezzatura, annunci tipo per tesseramento, cene, novità del sito, e caroselli completi). Si sceglie, si modifica e si genera; oppure si scrive da zero. Accanto, il **testo della didascalia** per Instagram/Telegram, modificabile e da copiare.
- **Calendario del mese**: resta lo stile deciso, ma prima di generare l'anteprima mostra le uscite del mese con una casella ciascuna (tutte spuntate) e si sceglie quali mettere; si possono aggiungere a mano voci non presenti sul sito (data, titolo, località, difficoltà).
- Nessuna API nuova e nessun dato salvato sul server: tutto nel browser.

## Capabilities

### New Capabilities

### Modified Capabilities
- `copertine-social`: generatore di post social e scelta delle uscite del calendario.

## Impact

- Nuova pagina `Social.tsx` (caricata a parte), `componenti/post-social.ts` (disegno), `componenti/testi-social.ts` (testi proposti), `CalendarioSocial.tsx` (scelta delle uscite), menu in `Area.tsx`, rotta in `main.tsx`, test unitari ed e2e. Peso del primo caricamento invariato.
