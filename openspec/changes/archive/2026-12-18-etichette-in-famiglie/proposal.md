# Proposal

## Why

Il terzo check grafico con Impeccable (17 e 18 dicembre 2026) ha trovato che le etichette (`.tag`) non hanno un
sistema di colori: "evento", "solo soci" e "quota da rinnovare" sono tutte ocra, mentre "in lista d'attesa" e "posto
confermato" sono rosa come "solo soci"; km e D+ hanno lo stesso peso delle informazioni importanti. I fondi verdi e
rossi sono scritti a mano in sei tinte diverse (#e8eee3, #e3efe0, #fbe9e7, #f9e1df, #f7e0dc, #2f5a2a) e il tema scuro
deve correggerli uno per uno; in più `stili.css` ripete tutti i colori come token Tailwind che nessuno usa e
`DESIGN.md` riporta un `--bordo` diverso dal codice. Matteo ha chiesto di applicare tutte le correzioni del check
(pacchetto B di sette) e ha scelto km e D+ neutri, con l'ocra solo per scadenze e sfide.

## What Changes

- **Cinque famiglie di etichette**: dato (`tag dato`, senza fondo con filo grigio: km, D+, prezzo, difficoltà),
  informazione (`tag`, rosa tenue: evento, solo soci, ospite), attenzione (`tag attenzione`, ocra: scadenze, lista
  d'attesa, completo, cose da fare, sfide), positivo (`tag ok`, verde lichene: posti liberi, sei iscritto, posto
  confermato, pubblicata), errore (`tag errore`, rosso: rimandata, annullata, non riuscita). Le classi vecchie
  (`terra`, `giallo`, `verde`, `rosso`, `grigio`, `stato-*`) restano come nomi delle stesse famiglie, definite in un
  solo punto.
- **Etichette riassegnate** nelle schede degli eventi, in I miei eventi, nella finestra Iscritti, nel direttivo
  (richieste, foglio soci, consumi) e in AICS secondo il loro significato.
- **Token** `--lichene-bg` e `--rosso-bg` (chiaro e scuro) al posto delle sei tinte scritte a mano; il tema scuro non
  ha più regole caso per caso per etichette e avvisi.
- **Pulizia**: tolti da `@theme` i colori Tailwind doppi (restano caratteri e raggi), le 64 `var(--color-*)` diventano
  le variabili del sito.
- `DESIGN.md`: tabella colori aggiornata (`--bordo` #e3dcdc come nel codice, lichene e rosso con il loro fondo, ocra
  come famiglia "attenzione") e nuova tabella delle etichette.

## Impact

- CSS: `stili-storici.css`, `stili.css`, `stili-editor.css`, `tema-scuro.css`, `componenti/dove-sono.css`,
  `pagine/area/uscita-senza-rete.css`.
- Componenti (solo classi): `Uscite.tsx`, `pagine/Uscite.tsx`, `BolloQuota.tsx`, `BlocchiSito.tsx`, `Aics.tsx`,
  `Disdici.tsx`, `Schede.tsx`, `IscrittiDirettivo.tsx`, `Direttivo.tsx`, `FoglioSoci.tsx`, `Consumi.tsx`.
- Nessun cambio di API, dati o testi; peso invariato.
