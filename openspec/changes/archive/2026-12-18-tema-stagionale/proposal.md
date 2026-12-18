## Why

Matteo ha chiesto un tema del sito che cambia con il periodo dell'anno: Natale, inverno, estate, autunno, primavera,
Pasqua e altre ricorrenze. Le feste rendono il sito più vivo e riconoscibile, ma devono restare leggere (limite di
200 KB gzip sul primo caricamento), gentili con chi soffre il movimento e coerenti con `DESIGN.md`.

Explore: proposta 2 della pagina "Migliorie per l'area soci" (15 dicembre 2026, mockup in
`anteprime/migliorie-area-soci/temi.png`), approvata da Matteo insieme alla proposta 12 (aspetto del sito per ognuno).
Natale va pronto subito, perché il periodo finisce il 6 gennaio.

## What Changes

- **Decorazioni di stagione** nella fascia bordeaux in alto (`Hero`), attorno al profilo delle montagne: non coprono
  testi, foto o pulsanti e i lettori di schermo le ignorano. Dodici ricorrenze, una sola per giorno in ordine di
  priorità: ricorrenza a scelta, compleanno del gruppo (21 aprile, prima uscita del 2018), Capodanno, Giornata internazionale della montagna,
  notte di San Lorenzo, Pasqua (dalle Palme a Pasquetta, calcolata), Carnevale (dal giovedì al martedì grasso,
  calcolato), Natale, inverno, primavera, estate, autunno.
- Ogni decorazione è un piccolo pezzo di codice a parte (SVG e CSS, 1-2 KB) che si scarica solo nel periodo giusto.
  Le animazioni muovono solo posizione e trasparenza, si fermano dopo 30 secondi e non partono con "riduci movimento".
- **Interruttore** "Decorazioni di stagione" in Funzioni del sito (acceso).
- **Calendario delle decorazioni** nella scheda Pagine del sito: il direttivo accende o spegne ogni ricorrenza, ne
  cambia le date (non quelle calcolate), dà nome e date alla ricorrenza a scelta e sposta il compleanno, e apre
  l'anteprima di ognuna (`/?stagione=<chiave>`). Si salva in `impostazioni` con la chiave `stagioni`.
- **Aspetto per ognuno** nel menu utente, accanto al tema chiaro e scuro: decorazioni sì o no, animazioni sì o no,
  testo più grande. Le scelte restano sul dispositivo e valgono anche per chi non ha fatto l'accesso.
- `GET /api/impostazioni` restituisce anche `stagione`, la decorazione del giorno (ora di Roma) o `null`.

## Capabilities

### New Capabilities

### Modified Capabilities
- `sito-pubblico`: decorazioni di stagione nella testata e scelte personali sull'aspetto.
- `gestione-direttivo`: calendario delle decorazioni con date modificabili.

## Impact

- Nuovi: `src/shared/stagioni.ts`, `src/worker/stagioni.ts`, `src/app/aspetto.ts`,
  `src/app/componenti/Stagione.tsx`, `src/app/componenti/stagioni/*`, `src/app/pagine/area/StagioniSito.tsx`.
- Modificati: `src/shared/funzioni.ts`, `src/worker/quiz/rotte.ts` (`/api/impostazioni`), `src/worker/index.ts`,
  `src/app/componenti/Pagina.tsx`, `MenuUtente.tsx`, `src/app/tema.ts`, `src/app/tipi.ts`, `stili.css`,
  `src/app/pagine/area/PagineSito.tsx`, server finto dell'anteprima, `README.md`.
- Limiti agli input: la nuova rotta del direttivo controlla e limita ricorrenze, date e nome (`controllaCalendario`, `testo()`). Nessun
  cambiamento a schema del database (usa la tabella `impostazioni`), login, permessi, workflow o configurazione.
- Peso: nel primo caricamento entra solo il componente che sceglie la decorazione (meno di 1 KB); ogni decorazione
  si scarica a parte. Nessuna dipendenza nuova, nessun costo Cloudflare.
