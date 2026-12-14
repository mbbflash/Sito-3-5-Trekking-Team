## Context

Il modulo "Diventa socio" salva già la ricevuta del bonifico nel bucket R2 privato (`ricevute/<uuid>.<ext>`, colonna
`richieste.ricevuta`) e il direttivo la apre da `GET /api/admin/richieste/:id/ricevuta`. Il rinnovo non passa dal
sito: la scadenza arriva dal Libro Soci (`utenti.scadenza`), che il direttivo aggiorna a mano dopo aver visto il
pagamento, e il sito la legge con la sincronizzazione. Lo stato della tessera si calcola con `statoTessera()` di
`src/shared/tessera.ts` (bollino quota, solleciti).

## Goals / Non-Goals

**Goals:** il socio rinnova dal sito caricando la ricevuta; il direttivo ha un unico elenco dei rinnovi da
controllare; PayPal attivabile senza integrazioni; stesse regole sui file per adesione e rinnovo.

**Non-Goals:** scrivere la scadenza nel Libro Soci, verificare davvero il pagamento, email automatiche.

## Decisions

### Tabella `rinnovi`

```sql
CREATE TABLE IF NOT EXISTS rinnovi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  tessera TEXT NOT NULL,                     -- 'partecipante' | 'sostenitore'
  pagamento TEXT NOT NULL,                   -- 'bonifico' | 'paypal'
  ricevuta TEXT,                             -- chiave R2 (ricevute/rinnovi/...), NULL se il freno R2 era attivo
  stato TEXT NOT NULL DEFAULT 'da_controllare', -- 'da_controllare' | 'registrato' | 'scartato'
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  deciso TEXT,
  deciso_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS rinnovi_stato ON rinnovi (stato, creato);
CREATE INDEX IF NOT EXISTS rinnovi_utente ON rinnovi (utente_id, creato);
ALTER TABLE richieste ADD COLUMN pagamento TEXT NOT NULL DEFAULT 'bonifico';
```

Migrazione per i database esistenti: `migrations/0014_rinnovi.sql` con lo stesso SQL (il workflow la applica una
volta). Alternativa scartata: riusare `richieste` con un tipo "rinnovo", che mescolerebbe dati anagrafici e
copia nel foglio delle iscrizioni con un flusso che non ne ha bisogno.

Un socio ha al massimo un rinnovo `da_controllare`: un nuovo invio cancella il precedente (riga e file in R2).
Così un file sbagliato si corregge da solo e il direttivo non vede doppioni.

### Rotte

- `GET /api/rinnovo` (socio): ultimo rinnovo del socio (data, tessera, pagamento, stato, ricevuta sì/no).
- `POST /api/rinnovo` (socio, multipart, stessa origine): `tessera`, `pagamento`, `ricevuta` obbligatoria. Con il
  freno R2 attivo la riga si salva senza file e la risposta ha `ricevuta_caricata: false`, come in adesione.
- `GET /api/admin/rinnovi` (direttivo): da controllare più quelli decisi negli ultimi 60 giorni, con nome, cognome,
  numero di tessera e scadenza attuale del socio.
- `POST /api/admin/rinnovi/:id` (direttivo) `{ stato: 'registrato' | 'scartato' }`, con voce nel registro del
  direttivo.
- `GET /api/admin/rinnovi/:id/ricevuta` (direttivo): come la ricevuta delle richieste, `private, no-store`,
  `content-disposition: inline` con `x-content-type-options: nosniff` già globale.
- `GET /api/impostazioni` restituisce anche `paypal` (nome paypal.me oppure `null` se la funzione è spenta o il nome
  manca); gli interruttori arrivano già nel campo `funzioni` del registro comune.
- `GET/PUT /api/admin/impostazioni/paypal` `{ nome }` per il direttivo: chiave `paypal_nome` della tabella
  `impostazioni`, letta anche con PayPal spento.

### Interruttori

Regola di Matteo (15 dicembre): ogni funzione non essenziale si accende e spegne dal direttivo. Il rinnovo dal sito è
utile ma non essenziale (si può sempre pagare e mandare la ricevuta come oggi), quindi ha il suo interruttore, acceso
di default perché è il motivo della change. PayPal parte spento. Gli interruttori usano il registro comune della change
`funzioni-attivabili` (`src/shared/funzioni.ts`, chiavi `rinnovo` e `paypal`, valori `funzione:<chiave>` in
`impostazioni`, card "Funzioni del sito" in Pagine del sito); nella scheda Richieste resta solo il campo del nome
paypal.me. La ricevuta nel modulo di adesione esisteva già e
resta sempre disponibile (è facoltativa).

### File

Tipi ammessi: `application/pdf`, `image/jpeg`, `image/png`, `image/webp`, fino a 5 MB. Il server legge i primi byte
(`%PDF-`, `FF D8 FF`, `89 50 4E 47`, `RIFF....WEBP`) e rifiuta un file il cui contenuto non coincide con il tipo
dichiarato. Funzione comune in `src/worker/lib/ricevute.ts`, usata da adesione e rinnovo; tipi e limiti condivisi
con il frontend in `src/shared/ricevute.ts`.

### PayPal

Il direttivo scrive il nome paypal.me (o incolla il link: il sito ne prende il nome). Nome valido: lettere e numeri,
1-20 caratteri. Il link mostrato è `https://paypal.me/<nome>/<importo>EUR` con 15 o 10 € secondo la tessera. Il sito
non sa se il pagamento è arrivato: lo vede il direttivo dalla ricevuta e dal conto PayPal.

### Dove compare

```
Bacheca  [tessera in scadenza o scaduta]  -->  riquadro "Rinnova la tessera"  --+
Bollino "quota da rinnovare"                                                    +--> /area/profilo#rinnovo
Profilo  sezione "Quota e rinnovo" (sempre; da attiva dice "puoi rinnovare in anticipo")
```

Solo per chi è socio (`socio = 1`); chi è solo direttivo o volontario non vede la sezione.

### Conservazione

La pulizia giornaliera cancella i rinnovi decisi da più di 12 mesi e quelli mai decisi creati da più di 12 mesi,
con il file in R2. "Scarica i miei dati" elenca i rinnovi del socio senza il file.

## Risks / Trade-offs

- [PayPal "Amici e familiari" per le quote] Le condizioni di PayPal lo riservano a pagamenti tra persone e chi paga
  non ha la protezione acquisti. Mitigazione: funzione spenta di default, decisione del direttivo.
- [Ricevuta falsa o sbagliata] Il sito non verifica il pagamento. Mitigazione: il direttivo registra il rinnovo solo
  dopo averlo visto sul conto, come oggi.
- [Socio cancellato] `ON DELETE CASCADE` toglie la riga ma non il file in R2. Mitigazione: oggi i soci non si
  cancellano (si disattivano) e la pulizia dei 12 mesi tocca la riga prima; si annota tra le pulizie future.

## Migration Plan

`0014_rinnovi.sql` applicata dal workflow all'anteprima dopo il merge e alla produzione alla pubblicazione. Se un
altro thread prende 0014 prima del merge, si rinomina nel numero libero successivo.
