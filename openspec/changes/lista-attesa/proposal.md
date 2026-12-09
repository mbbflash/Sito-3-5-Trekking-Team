## Why

Le uscite con posti limitati si riempiono in fretta e oggi chi arriva tardi riceve solo "Posti esauriti.". Quando poi
qualcuno annulla, il posto resta vuoto oppure il direttivo deve ricordarsi chi aveva chiesto e cercarlo a mano su
WhatsApp. Matteo (9 dicembre 2026) ha scelto la lista d'attesa come prossima funzione: chi trova l'uscita piena si
mette in coda e, se si libera un posto, subentra il primo della fila senza che nessuno debba fare nulla.
Matteo ha poi chiesto (9 dicembre 2026, 23:10) di poter scegliere **uscita per uscita** se la lista è attiva, per chi
e se chi subentra deve confermare, con la lista **disattivata di default** come oggi.

## What Changes

- **Impostazione per uscita** nel modulo del direttivo: "Lista d'attesa" con tre valori, **Disattivata** (default, come
  oggi), **Per tutti** (soci e, se l'uscita è aperta ai non soci, ospiti), **Solo soci**; più la casella
  **"Chi subentra deve confermare entro 24 ore"**, spenta di default. Le uscite esistenti restano senza lista.
- **Coda per uscite piene** (solo dove la lista è attiva): quando i posti sono esauriti il socio (dall'area soci) e,
  con "Per tutti", l'ospite delle uscite aperte ai non soci possono mettersi in **lista d'attesa** invece di ricevere solo il rifiuto. Si vede la propria posizione
  in coda.
- **Subentro automatico**: quando un iscritto annulla, o il direttivo elimina un'iscrizione o aumenta i posti, il primo
  in coda (in ordine di arrivo) diventa iscritto. Il socio lo vede in "Le mie uscite" con l'etichetta
  "Posto confermato dalla lista d'attesa"; il direttivo lo vede nell'elenco iscritti.
- **Conferma a tempo** (se la casella è attiva): il socio che subentra ha il posto tenuto da parte e deve premere
  "Confermo il posto" entro 24 ore, e comunque entro le 20 del giorno prima dell'uscita; se non conferma il posto
  passa al successivo. Gli ospiti, che non hanno un account, sono confermati subito e il direttivo li avvisa.
  Il direttivo può confermare al posto del socio.
- **Uscire dalla coda** in qualsiasi momento con lo stesso pulsante "Annulla".
- **Uscite e cartello**: per un'uscita piena si legge "Completa, N in lista d'attesa" e il pulsante diventa
  "Mettiti in lista d'attesa".
- **Pannello direttivo**: l'elenco iscritti mostra a parte la lista d'attesa con posizione, contatti e data di
  richiesta; il CSV ha una colonna "Stato" (iscritto, in attesa, subentrato). Il direttivo può togliere una persona
  dalla coda.
- **Nessuna email**: il sito oggi non spedisce messaggi. Gli ospiti che subentrano compaiono evidenziati al direttivo,
  che li avvisa come fa oggi. Le notifiche sul telefono potranno appoggiarsi a questa coda in una change futura.
- Il contratto attuale resta: senza la richiesta esplicita di attesa, un'iscrizione a uscita piena riceve ancora
  "Posti esauriti.". Chi è in coda non conta negli iscritti né nei numeri della comunità.

## Capabilities

### Modified Capabilities
- `iscrizioni-uscite`: coda d'attesa per soci e ospiti, subentro automatico, uscita dalla coda.
- `gestione-direttivo`: impostazione della lista e della conferma per ogni uscita, lista d'attesa nell'elenco iscritti, CSV con stato, subentro all'aumento dei posti.
- `sito-pubblico`: uscite piene con conteggio della coda e pulsante per mettersi in attesa.

## Impact

- **Schema** (zona sensibile, prevista da questa change): colonne nuove `lista_attesa` e `conferma_subentro` in
  `eventi`, `in_attesa`, `subentrato` e `conferma_entro` in `iscrizioni`; `ALTER TABLE` per produzione e anteprima in `design.md`.
- API: `POST /api/eventi/:id/iscrivi` e `POST /api/eventi/:id/ospite` accettano `attesa: true`;
  `GET /api/eventi`, `GET /api/eventi/:id` e `GET /api/mie` restituiscono i campi della coda; rotte del direttivo su
  iscritti ed eventi.
- File: `src/worker/rotte/soci.ts`, `pubbliche.ts`, `direttivo.ts`, `src/shared/schemi.ts`, frontend React
  (`src/app`), anteprima React (`src/app/anteprima/server.ts`), sito attuale `src/pagina.html` e
  `anteprima/index.html`, test in `tests/api/` e `tests/e2e/`.
- Costi: nessuno, resta tutto nel piano gratuito (qualche riga in più su D1).
