# Design

## Contesto

`Direttivo.tsx` apre oggi una finestra con tutti i campi dell'uscita (`POST /api/admin/eventi`); la pagina si crea
dopo con `Editor.tsx`, che parte da `modello(tipo)` in `editor-util.ts` con testi segnaposto. Le schede tecniche sono
già lette dal Worker per l'assistente (`FOGLIO_SCHEDE_ID`, cache 15 minuti, spec `assistente-uscite`).

## Decisioni

### Percorso a passi nello stesso pannello, non in una finestra
Il percorso occupa l'area della scheda "Uscite e pagine" (non una finestra sovrapposta), così da telefono ogni passo
ha lo schermo intero e il tasto Indietro del browser torna al passo precedente (`?passo=2` nell'indirizzo).
In fondo a ogni passo ci sono sempre gli stessi due pulsanti: *Indietro* e *Avanti* (al passo 4: *Salva come bozza*
e *Pubblica*).

### Da dove parti
- *Scheda tecnica*: il percorso legge le schede da `GET /api/admin/assistente`, la rotta che l'assistente usa già
  (nome, difficoltà, dislivello, durata, quote, ritrovo, descrizione e punteggio), senza una rotta nuova. Senza
  configurazione la scelta non compare.
- *Rifai un'uscita già fatta*: elenco delle uscite passate (ricerca per nome), copia di titolo, tipo, ritrovo, dati
  tecnici, posti e pagina; data, scadenza e iscrizioni no.
- *Da zero*: campi vuoti e pagina dal modello di oggi.

### Pagina compilata
`modello(tipo)` accetta i dati dell'uscita e della scheda: il blocco `dati` riceve durata e quote, il testo
"Descrizione del percorso" riceve la descrizione della scheda, "Auto e punti di ritrovo" riceve ritrovo e ora.
I testi senza dato restano segnaposto e il passo 4 li evidenzia ("3 testi da completare"), senza bloccare.

### Bozza dell'uscita
Colonna `eventi.bozza INTEGER NOT NULL DEFAULT 0`. Le query che servono pubblico e soci aggiungono `AND bozza = 0`:
calendario e home (`/api/eventi`), archivio, singola uscita e pagina, ICS, numeri, iscrizione e lista d'attesa,
statistiche, assistente, avvisi e solleciti. Per non dimenticarne una, le query pubbliche su `eventi` passano da una
vista SQL `eventi_pubblicati` (`CREATE VIEW ... WHERE bozza = 0`), e un test controlla che in `src/worker/` nessuna
query fuori dal pannello del direttivo legga direttamente `FROM eventi`.

Migrazione `migrations/0005_uscite_bozza.sql` (la 0004 è della change `pagine-modificabili`):
```sql
ALTER TABLE eventi ADD COLUMN bozza INTEGER NOT NULL DEFAULT 0;
CREATE VIEW IF NOT EXISTS eventi_pubblicati AS SELECT * FROM eventi WHERE bozza = 0;
```
e le stesse righe in `schema.sql` (il test `migrazioni.test.ts` controlla che coincidano).

Rotte del pannello: `GET /api/admin/eventi` (uscite future con le bozze; `?passate=1` tutte, per "Rifai"),
`POST /api/admin/eventi` con i campi `bozza` e `pagina` (blocchi della pagina compilata, salvati e pubblicati con
l'uscita) che restituisce l'`id`, e `POST /api/admin/eventi/:id/pubblica`. La pagina di un'uscita in bozza risponde
solo al direttivo.

Pubblicare una bozza la fa comparire in calendario; una volta pubblicata e con iscritti, l'uscita non può tornare
bozza (si usa *Annullata*).

### Salvataggio sul dispositivo
Ogni passo scrive i campi in `localStorage` sotto una chiave del pannello (`tq-nuova-uscita`), cancellata alla
pubblicazione, al salvataggio come bozza e al logout. Nessun dato dei soci.

### Limite della difficoltà
Il campo `difficolta` passa da 12 a 20 caratteri: il percorso offre le difficoltà del sito per nome e
"Medio-Difficile" (15) non entrava.

## Piano gratuito

Una colonna e una vista: nessun costo in più. Le schede tecniche sono già in cache.

## Rischi

- **Una query pubblica dimenticata** mostrerebbe una bozza: mitigato dalla vista e dal test sulle query.
- **Schede tecniche non configurate**: il percorso funziona lo stesso, senza la prima scelta.
