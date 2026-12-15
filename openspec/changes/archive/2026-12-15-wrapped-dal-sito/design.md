## Context

Il foglio "Tre Quinti Wrapped" (`FOGLIO_STATISTICHE_ID`) ha una scheda per anno `DatiEscursioniAAAA` con colonne A
Socio, B `=UPPER(A)`, C Data, D NomeEscursione, E Ore, F Km, G Dislivello, e una scheda Totali fatta di formule che
contano per nome. L'account di servizio del sito è già Editor. Oggi `src/worker/statistiche.ts` lo legge (cache 15
minuti) per Statistiche, curriculum e assistente, e `aggiungiPresenze` ci scrive a mano dal riquadro "Uscite mancanti".
La regola delle uscite fatte è `uscitaFatta()` in `src/worker/uscite-fatte.ts`; con la change `registro-presenze`
(PR 166) diventa "iscrizione valida e `assente = 0`" e arriva "Presenze a posto" (`POST /api/admin/eventi/:id/presenze`
con `a_posto: true`, in `src/worker/presenze.ts`). Gli eventi hanno km e dislivello ma non le ore.

## Goals / Non-Goals

**Goals:** il database come unica fonte delle presenze; il foglio aggiornato dal sito senza doppioni; le modifiche a
mano al foglio visibili e recuperabili con una scelta esplicita.

**Non-Goals:** sincronizzazione in tempo reale; cancellare o riscrivere righe del foglio; toccare Totali o altre schede;
anni senza scheda `DatiEscursioniAAAA`.

## Decisions

- **Presenze dal database.** Una funzione `presenzeSito(db)` produce le stesse righe `Presenza` di oggi (anno, socio,
  data, nome escursione, ore, km, dislivello) dalle iscrizioni dei soci (`utente_id` non nullo) con `uscitaFatta()` alle
  escursioni (`tipo = 'escursione'`), con `COALESCE` a 0 dei numeri. Così `riepilogo()`, grafico, classifica,
  `presenzeDi()` del curriculum e l'assistente restano uguali: cambia solo da dove arrivano le righe.
  `/api/admin/statistiche` risponde sempre `configurato: true`; il foglio serve solo a scrittura e controllo.
  Alternativa scartata: continuare a leggere il foglio e scriverci, con due fonti che possono non coincidere.
- **Quando si scrive.** Dentro la rotta di "Presenze a posto", dopo aver salvato, se la funzione è accesa e l'uscita è
  un'escursione passata con `stato = ''`: tentativo subito; la risposta dice `foglio: { scritte }` o
  `foglio: { rimandato: true }`. La colonna `eventi.wrapped_scritto` (data e ora) segna l'ultima scrittura riuscita e
  si azzera a ogni "Presenze a posto"; il giro orario (`CRON_SOCI`) riprova le escursioni con presenze controllate,
  funzione accesa e `wrapped_scritto` nullo degli ultimi 60 giorni. Alternativa scartata: scrivere a ogni spunta di
  presenza, troppe scritture e righe che andrebbero tolte.
- **Niente doppioni senza segni nel foglio.** Prima di scrivere si leggono le colonne A e C della scheda; una persona
  si salta se ha già una riga con la stessa data (chiave del nome di `src/shared/statistiche.ts`, senza maiuscole,
  accenti e ordine). Il formato del foglio resta identico, senza colonne di servizio. La grafia del nome è quella già
  usata nel foglio (`grafiaNelFoglio`), altrimenti "Nome Cognome" del socio.
- **Righe scritte.** Come fa oggi `aggiungiPresenze`: si legge la lunghezza della colonna A e si scrive con
  `values.update` subito sotto, `valueInputOption=USER_ENTERED`, data `gg/mm/aaaa` e B `=UPPER(An)` sul numero di riga
  effettivo. Scartato `values.append`, che non permette di sapere prima il numero di riga per la formula.
- **Scheda dell'anno.** Se manca, `batchUpdate addSheet` con titolo `DatiEscursioniAAAA` e poi la riga di intestazione
  `Socio | (vuota) | Data | NomeEscursione | Ore | Km | Dislivello`, come nelle schede esistenti.
- **Ore di cammino.** Colonna `eventi.ore REAL` facoltativa. Nel modulo dell'uscita c'è già il campo "Durata" (testo
  libero, per esempio "4,30 h", che finisce nella descrizione): le ore si ricavano da lì con `ore()` di
  `src/shared/assistente.ts`, la stessa lettura usata per le schede tecniche, e riaprendo un'uscita la Durata si
  riempie dalle ore salvate. Niente secondo campo con lo stesso significato. Se è vuota e la funzione è accesa, la barra di "Presenze a posto" mostra un campo "Ore di
  cammino" e la rotta accetta `ore` facoltativo, che salva nell'evento prima di scrivere. Gli eventi passati restano
  senza ore; il controllo del foglio propone di prenderle dal foglio ("Aggiorna l'evento").
- **Controllo del foglio.** `differenzeWrapped(env)` legge tutte le schede `DatiEscursioniAAAA` (una `batchGet`),
  scarta righe con "annullata"/"rimandata" nel nome, e confronta per anno con `presenzeSito()` raggruppate per data:
  - presenze solo nel foglio: per data e chiave del nome;
  - presenze solo sul sito: escursioni con `presenze_controllate` (quelle non ancora a posto non contano);
  - numeri: per data, ore/km/dislivello del foglio (prima riga della data) diversi dall'evento oltre 0,05, o evento
    senza il valore. Le uscite di più giorni del foglio si riconoscono con `raggruppa()` dell'import storico, così i
    numeri si confrontano sommati.
  Ogni differenza ha una chiave stabile (`tipo|data|chiave nome` o `numeri|data|campo`). Il risultato si tiene in
  Cache API 15 minuti, come la lettura di oggi; il giro notturno lo ricalcola e salva solo il numero in `impostazioni`
  (`wrapped_differenze`) per l'avviso nella scheda Uscite, così il pannello non legge il foglio a ogni apertura.
- **Applicare una differenza.** `POST /api/admin/wrapped/differenze` con un elenco di `{ chiave, azione, socio? }`:
  `porta_sul_sito` riusa l'abbinamento eventi e nomi di `storico-presenze` (evento per data e parola del titolo, creato
  se manca; socio per nome o scelto) e salva l'iscrizione con `assente = 0`; `scrivi_nel_foglio` usa la stessa scrittura
  di "Presenze a posto" per quella persona; `segna_assente` mette `assente = 1`; `aggiorna_evento` copia ore, km o
  dislivello; `ignora` inserisce la chiave in `wrapped_ignorate`. Tutto rilegge il foglio prima di agire. Il registro
  ha una voce con i soli numeri.
- **Interruttore.** Voce `wrapped` in `src/shared/funzioni.ts`, "Foglio Wrapped collegato al sito", `predefinita:
  false`. Spenta: niente scrittura, niente controllo, niente avviso. Le statistiche dal database valgono sempre.
- **Pannello.** Statistiche: in cima l'avviso con le differenze per uscita, azione per riga e "Applica" con `confirm()`
  del sito (doppio controllo come le altre azioni irreversibili); il riquadro "Uscite mancanti" sparisce. Barra presenze:
  il messaggio dell'esito del foglio. Modulo uscita: campo ore. Il server finto dell'anteprima risponde alle rotte nuove
  con dati inventati.

### Migrazione

Nuovo file `migrations/0023_wrapped.sql` (successivo all'ultimo su `main` quando è stato scritto il codice) e stesso
contenuto in `schema.sql`:

```sql
ALTER TABLE eventi ADD COLUMN ore REAL;
ALTER TABLE eventi ADD COLUMN wrapped_scritto TEXT;
CREATE TABLE IF NOT EXISTS wrapped_ignorate (
  chiave TEXT PRIMARY KEY,
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  autore_id INTEGER REFERENCES utenti(id) ON DELETE SET NULL
);
```

Le chiavi ignorate contengono la chiave del nome (minuscole, senza accenti): restano solo sul database del sito e si
cancellano dopo 24 mesi nel giro notturno, come il registro.

### Piano gratuito

Una lettura del foglio al giorno più quelle all'apertura di Statistiche (cache 15 minuti) e una o due scritture per
uscita: molto sotto i limiti di Google Sheets API e dei Worker gratuiti. Nessun servizio nuovo.

## Risks / Trade-offs

- [Qualcuno scrive nel foglio mentre il sito aggiunge righe] → si scrive subito sotto l'ultima riga letta un attimo
  prima; il rischio è lo stesso di oggi con "Aggiungi al foglio". Il controllo del giorno dopo mostra eventuali buchi.
- [Il direttivo accende la funzione prima di aver importato lo storico] → l'avviso mostra centinaia di presenze "solo
  nel foglio"; la guida e il testo dell'interruttore dicono di importare prima. "Porta sul sito" le recupera comunque.
- [Nomi scritti in modo diverso nel foglio e nel Libro Soci] → restano differenze finché il direttivo non sceglie il
  socio o "Ignora sempre"; il sito non indovina.
- [Due escursioni nello stesso giorno] → il confronto è per data; le righe del foglio con titolo che non ha parole in
  comune con l'evento finiscono tra le differenze "solo nel foglio".

## Migration Plan

1. Merge della change `registro-presenze` (PR 166).
2. Merge di questa change; pubblicazione solo su "pubblica" di Matteo; il workflow applica la migrazione.
3. Il direttivo importa lo storico (se non l'ha già fatto), poi accende "Foglio Wrapped collegato al sito".
4. Ritorno indietro: spegnere l'interruttore; le colonne nuove restano inutilizzate.
