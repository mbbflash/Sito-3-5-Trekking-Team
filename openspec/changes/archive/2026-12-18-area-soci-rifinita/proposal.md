# Proposal

## Why

Il terzo check grafico con Impeccable (17 e 18 dicembre 2026) ha trovato nell'area soci: traguardi disegnati come
cerchi mentre i badge sono scudi; due riquadri con gli stessi tre numeri ("Il tuo anno" e "Riepilogo") che sembrano
contraddirsi perché il secondo non dice che conta tutti gli anni; un'etichetta lunghissima ("sei iscritto · porti
l'auto (2 posti liberi) · vai direttamente alla partenza"); testi sgrammaticati ("Iscrizioni dal domenica", "1 righe",
"1 volontari", "1 posti liberi"); nella storia del tuo anno zone da toccare invisibili, senza frecce; animazioni "in
diretta" che non si fermano mai. Matteo ha chiesto di applicare tutte le correzioni del check (pacchetto F di sette).

## What Changes

- **Traguardi a scudo**: in "Il tuo anno" e nei Traguardi di prima lo stesso scudo dei badge (pieno se preso,
  tratteggiato se da prendere), non più il cerchio.
- **Riepilogo** diventa "Riepilogo di tutti gli anni", così i numeri non sembrano in contrasto con quelli dell'anno.
- **Etichetta dell'iscrizione** solo "✓ sei iscritto"; auto e partenza accanto come testo.
- **Testi**: "Iscrizioni da domenica…" invece di "dal"; nuova funzione `plurale()` in `src/shared/formatta.ts` per
  posti liberi, iscritti, soci mostrati, righe del foglio, sincronizzazione del foglio soci, auto e passeggeri.
- **Storia del tuo anno**: frecce ‹ › da 44 px sulle zone che portano indietro e avanti (la freccia indietro non c'è
  sulla prima schermata).
- **Animazioni**: il pallino "in diretta" e l'onda di "Dove sono" battono cinque volte e si fermano (WCAG 2.2.2).

## Impact

- Codice: `Storico.tsx`, `TuoAnno.tsx`, `Schede.tsx`, `Apertura.tsx`, `Uscite.tsx`, `FoglioSoci.tsx`, `CopiaFogli.tsx`,
  `IscrittiDirettivo.tsx`, `Direttivo.tsx`, `shared/formatta.ts`. CSS: `stili.css`.
- Test e2e: "Iscrizioni da " al posto di "Iscrizioni dal". Nessuna API o dato cambia.
