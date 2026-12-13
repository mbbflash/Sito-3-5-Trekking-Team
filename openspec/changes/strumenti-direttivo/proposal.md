# Proposal

## Why

Il direttivo oggi usa due strumenti: l'area direttivo del sito (soci, uscite, iscritti, richieste) e la vecchia
**APP Direttivo 3/5** (repo `mbbflash/app-direttivo-3-5`, PWA su GitHub Pages collegata ai Fogli Google). Il confronto
fatto il 13 dicembre 2026 mostra che il sito copre la parte operativa ma non gli strumenti di controllo, analisi e
comunicazione dell'app direttivo. Matteo (13 dicembre 2026) ha chiesto di portarli tutti nel sito **con una change
unica**, così il direttivo lavora in un posto solo e la vecchia app si può spegnere.

## What Changes

**Soci e tessere**
- **Scadenza e numero della tessera**: la sincronizzazione legge anche le colonne "Data scadenza" e "Tessera n°" del
  Libro Soci e le salva in `utenti.scadenza` e `utenti.numero_tessera`. La data non dovrebbe mai mancare: se manca, il pannello avvisa di aggiungerla nel foglio
  (con i numeri di tessera) e intanto vale, come provvisoria, il 31 dicembre dell'anno di quota. Ogni socio ha uno stato: *Attiva*,
  *In scadenza* (0–30 giorni) o *Scaduta*.
- **Cruscotto** sopra l'elenco soci: totali, attive, in scadenza, scadute, da sollecitare; un clic su un contatore filtra.
- **Filtri e ordinamento**: filtri per stato, tipo di tessera e tessera cartacea, insieme a quelli che ci sono già;
  ordinamento cliccando sulle colonne; "Reset filtri"; su telefono ogni socio diventa una scheda.
- **Scheda del socio** per il direttivo (clic sul nome): dati, pulsanti Chiama, WhatsApp, Telegram, Email, curriculum
  delle uscite fatte sul sito, tessera cartacea, nota, solleciti, ritrovo e passaggio abituali.
- **Tessera cartacea** *Preparata* / *Consegnata*, condivisa nel direttivo.
- **Nota interna sul socio**, condivisa nel direttivo e mai visibile al socio.
- **Solleciti di rinnovo**: messaggio già pronto e modificabile; invio con WhatsApp, Telegram (testo copiato), Email,
  "Copia testo" e "Segna come sollecitato"; registro condiviso con data, canale e chi; filtro *Da sollecitare*
  (in scadenza o scaduti senza sollecito negli ultimi 14 giorni); **sollecito di gruppo** via email in CCN.
- **Esporta CSV** dell'elenco soci filtrato, con stato, spunte, note e ultimo sollecito.

**Uscite e partecipanti**
- **Stato dell'uscita** *Rimandata* o *Annullata*: resta in elenco con l'etichetta, non conta nelle statistiche, nel
  numero di uscite dei soci e nei curriculum.
- **Conferma e nota del direttivo** su ogni iscritto, condivise (la conferma vale come presenza effettiva).
- **Disdetto**: il direttivo segna un iscritto come disdetto; resta barrato in fondo all'elenco, non conta nei totali,
  negli avvisi, nella CCN, nell'export e nelle uscite fatte. *Prepara email di disdetta* apre la posta con il testo.
- **Avvisi dell'uscita**: soci iscritti con tessera scaduta o in scadenza prima della data dell'uscita, ospiti che
  risultano già soci o ex soci, iscritti senza email, tessera cartacea ancora da consegnare.
- **N° uscite fatte** accanto a ogni iscritto (soci sempre; ospiti tramite email, nei limiti della conservazione).
- **Comunicazioni ai partecipanti**: copia email in CCN, apri in posta con CCN, condividi su Telegram, modelli di testo
  *annullamento* e *informazioni utili*.
- **Auto per l'uscita**: equipaggi formati da soli dalle iscrizioni (chi guida, posti, chi va direttamente alla
  partenza), modificabili con ritrovo e passaggio abituali del socio o scelti solo per quell'uscita; "Copia per il gruppo".
  Nel modulo di iscrizione del socio compare la scelta *Ritrovo* / *Vado direttamente alla partenza*.

**Analisi**
- **Statistiche** dal foglio "Tre Quinti Wrapped – Foglio Calcolo" (schede `DatiEscursioniAAAA`), letto con
  l'account di servizio: anno o tutti gli anni, ricerca, totali (uscite, presenze, escursionisti, media, km, dislivello,
  ore), grafico delle presenze per uscita, classifica ordinabile, elenco uscite. Il curriculum del socio mostra le
  presenze vere del foglio con km, dislivello e ore.
- **Uscite non ancora nel foglio**: il sito segnala le uscite passate che mancano e, con *Aggiungi al foglio*, propone
  le righe (iscritti confermati più eventuali presenti senza iscrizione, ore, km, dislivello) e le scrive solo dopo
  conferma, nello stesso formato di oggi e con la grafia dei nomi già usata nel foglio.
- **Assistente prossima uscita**: legge (solo lettura) il foglio "Tre Quinti Trekking – Schede Tecniche Escursioni" e
  propone i percorsi con punteggio 0–100 e motivazioni (stagione e quota, tempo dall'ultima volta, partecipazione media,
  varietà di difficoltà, +20 per le uscite rimandate o annullate da recuperare), filtri, uscite già in programma e
  *Copia annuncio*. Regole fisse nel codice, nessun servizio di intelligenza artificiale.

**Lavoro di squadra e interfaccia**
- **Registro delle modifiche** del direttivo (chi e quando) per spunte, note, solleciti, conferme, disdette, stati delle
  uscite e righe scritte nei fogli; scheda *Registro* nel pannello.
- **Notifiche con la campanella** (solo direttivo, con il sito aperto anche in background): nuove iscrizioni alle
  uscite, nuove richieste di adesione, nuove proposte. Controllo ogni 3 minuti e, alla riapertura, avviso di quanto è
  arrivato nel frattempo.
- **Copia sui Fogli Google** (Matteo, 13 dicembre 2026): D1 resta la base del pannello, ma tessere cartacee, note,
  solleciti, conferme e disdette e il registro vengono copiati anche nel foglio della vecchia app
  (*NON TOCCARE - DATABASE APP DI GESTIONE*), in schede proprie con le stesse colonne di oggi, per poterli guardare
  se qualcosa non torna. Copia in un verso solo, pochi secondi dopo ogni modifica e comunque ogni ora; se Google non
  risponde la modifica resta salvata nel sito e il pannello lo segnala.
- **Passaggio dalla vecchia app**: importazione una tantum di spunte delle tessere, note e solleciti già presenti nel
  foglio della vecchia app, abbinati per numero di tessera, con anteprima prima di salvare.
- **Tema chiaro / scuro / automatico** per tutto il sito e scorciatoie **/** (cerca) ed **Esc** (chiude la scheda).

**Fuori da questa change**
- Il **bot Telegram** per i gruppi delle uscite: nell'app direttivo era solo una proposta mai realizzata.
- La **creazione dei Google Form** e la ricerca dei fogli "Iscrizioni AAAA.MM.GG": nel sito le uscite e le iscrizioni
  nascono già nel sito.
- La **coda offline** delle modifiche: il pannello direttivo non conserva dati sul dispositivo (spec `pwa`), quindi
  senza rete le modifiche non partono e il pannello lo dice.
- Le **notifiche con il sito chiuso** (Web Push): restano come nella vecchia app, solo con il sito aperto.
- La finestra *Novità della versione*: oggi c'è già il piè di pagina con versione e la release GitHub.

## Capabilities

### New Capabilities
- `solleciti-rinnovo`: scadenza e stato della tessera, soci da sollecitare, messaggio pronto, canali, registro, sollecito di gruppo.
- `statistiche-uscite`: lettura del foglio Wrapped, riepilogo e grafici, curriculum con presenze, aggiunta delle uscite mancanti.
- `assistente-uscite`: proposta motivata della prossima uscita dalle schede tecniche.
- `registro-direttivo`: storico delle modifiche del direttivo, notifiche con la campanella, copia sui Fogli Google e
  importazione dalla vecchia app.

### Modified Capabilities
- `gestione-direttivo`: elenco soci con cruscotto, filtri, ordinamento, scheda socio, tessera cartacea, nota, CSV;
  iscritti con conferma, nota, disdetto, avvisi, n° uscite, comunicazioni, equipaggi; stato delle uscite; nuove schede
  del pannello.
- `sincronizzazione-soci`: legge anche la data di scadenza della tessera.
- `iscrizioni-uscite`: scelta del ritrovo nel modulo di iscrizione.
- `privacy`: l'informativa cita note interne, solleciti, registro e presenze; conservazione di solleciti e registro.
- `sito-pubblico`: tema chiaro / scuro / automatico.

## Impact

- Zone sensibili previste da questa change: **schema del database** (colonne e tabelle nuove, sotto) e **permessi**
  solo nel senso che tutte le rotte nuove stanno sotto `/api/admin/` e quindi sono riservate al direttivo come le
  altre. Nessun cambio a login, sessioni, CSP o workflow. Nessuna dipendenza nuova: grafico in SVG scritto a mano.
- **Secret nuovi** (facoltativi, senza le schede spiegano cosa manca): `FOGLIO_STATISTICHE_ID` (foglio Wrapped, da
  condividere **in modifica** con l'account di servizio), `FOGLIO_SCHEDE_ID` (schede tecniche, condiviso **in sola
  lettura**) e `FOGLIO_DIRETTIVO_ID` (foglio *NON TOCCARE - DATABASE APP DI GESTIONE*, condiviso **in modifica**). Si impostano con `wrangler secret put`; li imposta Matteo.
- Schema nuovo, nella migrazione `migrations/0002_strumenti_direttivo.sql` (change migrazioni-database): la applica da
  solo il workflow Anteprima al merge e il workflow Pubblica sulla produzione. Il contenuto è questo:

  ```sql
  ALTER TABLE utenti ADD COLUMN scadenza TEXT;
  ALTER TABLE utenti ADD COLUMN numero_tessera TEXT;
  ALTER TABLE utenti ADD COLUMN ritrovo_abituale TEXT;
  ALTER TABLE utenti ADD COLUMN passaggio_abituale INTEGER REFERENCES utenti(id) ON DELETE SET NULL;
  ALTER TABLE eventi ADD COLUMN stato TEXT NOT NULL DEFAULT '';
  ALTER TABLE iscrizioni ADD COLUMN confermato INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE iscrizioni ADD COLUMN nota_direttivo TEXT;
  ALTER TABLE iscrizioni ADD COLUMN disdetto TEXT;
  ALTER TABLE iscrizioni ADD COLUMN partenza INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE iscrizioni ADD COLUMN passaggio_id INTEGER REFERENCES iscrizioni(id) ON DELETE SET NULL;
  CREATE TABLE IF NOT EXISTS schede_soci (
    utente_id INTEGER PRIMARY KEY REFERENCES utenti(id) ON DELETE CASCADE,
    tessera_preparata INTEGER NOT NULL DEFAULT 0,
    tessera_consegnata INTEGER NOT NULL DEFAULT 0,
    nota TEXT,
    aggiornato TEXT NOT NULL DEFAULT (datetime('now')),
    aggiornato_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL
  );
  CREATE TABLE IF NOT EXISTS solleciti (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
    canale TEXT NOT NULL,
    autore_id INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
    creato TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS solleciti_utente ON solleciti(utente_id, creato);
  CREATE TABLE IF NOT EXISTS registro_direttivo (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    autore_id INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
    azione TEXT NOT NULL,
    oggetto TEXT NOT NULL,
    dettaglio TEXT,
    creato TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS registro_creato ON registro_direttivo(creato);
  ```

- Piano gratuito Cloudflare: la campanella fa una richiesta ogni 3 minuti per scheda aperta del direttivo (poche
  centinaia al giorno); statistiche e schede tecniche restano in cache 15 minuti come la scheda Consumi; ogni modifica
  del direttivo aggiunge una riga al registro. Tutto ampiamente dentro i limiti.
- Il lavoro è grande: si implementa in più PR, una per gruppo di `tasks.md`, tutte sotto questa change; si archivia
  quando l'ultimo gruppo è pubblicato e provato sulla beta. Dopo, la vecchia app direttivo si può spegnere (GitHub Pages).
