## Why

Chi usa il telefono in modalità scura, all'apertura del sito vede per un attimo la pagina bianca: il tema scuro lo
sceglie lo script, che arriva dopo il primo disegno. Mentre scaricano i caratteri Barlow, poi, il testo compare in
Arial o nel carattere di sistema, più largo: le righe vanno a capo in punti diversi e la pagina salta quando Barlow
arriva. Proposte 6 e 7 del documento "Proposte di ammodernamento con le guide web moderne", scelte da Matteo.

## What Changes

- `<meta name="color-scheme" content="light dark">` nelle pagine d'ingresso e, nel foglio di stile, fondo scuro
  finché lo script non ha scelto il tema, se il dispositivo è in modalità scura.
- Caratteri di riserva "Barlow riserva" e "Barlow Semi Condensed riserva": Arial ridotto con `size-adjust` per avere la
  stessa larghezza di Barlow, messi subito dopo Barlow in tutte le liste di caratteri.
- Precaricamento (`preload`) dei due caratteri più usati: Barlow normale per il testo e Barlow Semi Condensed grassetto
  per i titoli.

## Capabilities

### New Capabilities

### Modified Capabilities

- `sito-pubblico`: nuovi requisiti "Avvio senza lampo bianco" e "Caratteri di riserva della stessa larghezza".

## Impact

- `index.html`, `anteprima.html`, `public/fonts/caratteri.css`, `src/app/stili.css`,
  `src/app/pagine/area/storia-anno.css`.
- Nessuna dipendenza, nessuna zona sensibile (niente script in linea: la CSP resta com'è), peso del JavaScript
  invariato. A caratteri caricati il sito è identico a prima.
