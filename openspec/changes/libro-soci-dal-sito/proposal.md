## Why

Il Libro Soci dell'associazione prende quasi tutte le colonne con formule (CERCA.VERT sulle risposte del modulo di iscrizione, con il numero di tessera come chiave). Per questo oggi, quando il direttivo approva una richiesta "Diventa socio", il sito si ferma con la nota "da completare nel foglio": qualcuno deve aprire le risposte, scegliere il numero di tessera, scriverlo nella colonna A e aggiungere a mano la riga nel Libro Soci. Il direttivo vuole che lo faccia il sito al momento dell'approvazione, con una copia di sicurezza del foglio prima di ogni scrittura per non fare danni se qualcosa va storto.

## What Changes

- **Numero di tessera assegnato dal sito**: all'approvazione di una richiesta di adesione il sito prende il numero più alto già usato (nel Libro Soci e nella colonna A delle risposte) e assegna il successivo. Se più richieste vengono scritte insieme, i numeri seguono l'ordine in cui le persone si sono iscritte. Un blocco impedisce che due scritture contemporanee usino lo stesso numero.
- **Risposte del modulo**: il numero va nella colonna A della riga di quella richiesta (la riga che il sito ha già scritto nelle colonne F–W). Se il direttivo ha già messo un numero in quella cella, il sito usa quello e non ne assegna un altro.
- **Libro Soci**: il sito aggiunge la riga sotto l'ultimo socio con il numero di tessera, la DATA TESSERAMENTO (data dell'approvazione, che il direttivo fa quando ha ricevuto il pagamento) e le stesse formule della riga sopra. Non scrive mai sopra una formula, non cancella righe e lascia vuota la Data scadenza, che il direttivo mette a mano da AICS. Dopo la scrittura rilegge la riga e controlla che le formule mostrino l'email del socio.
- **Scrittura subito**: dopo l'approvazione la scrittura parte in sottofondo, senza aspettare la sincronizzazione dell'ora dopo, che resta come rete di sicurezza per gli errori temporanei.
- **Backup a ogni scrittura**: prima di scrivere nel Libro Soci o nelle risposte (soci nuovi e telefoni approvati) il sito copia i file interi in una sottocartella "Foglio soci" della cartella di backup nel Drive condiviso del Workspace (`BACKUP_CARTELLA`, la stessa delle copie del database, change `copie-database`). Se il backup non riesce il sito non scrive nulla e la modifica resta aperta con il motivo. Le copie restano tutte per 60 giorni, poi una al mese fino a 24 mesi; le più vecchie vanno nel cestino del Drive condiviso.
- **Conferma del pagamento**: premendo "Approva" il direttivo deve confermare di aver già ricevuto il pagamento; la finestra dice che il socio verrà scritto nel Libro Soci con il numero di tessera successivo.
- **Aggiunta a mano dal pannello**: resta per chi è già nel Libro Soci e non ha ancora l'account sul sito. Accanto al modulo una riga spiega che un socio nuovo passa dal modulo "Diventa socio" (anche compilato dal direttivo per lui), così finisce nel Libro Soci con tutti i dati che servono.
- **Informativa privacy**: dice che il sito tiene copie di sicurezza del foglio soci nel Drive dell'associazione e per quanto.

Resta fuori:
- **Rinnovi**: chi rinnova mantiene la sua riga nel Libro Soci e il suo numero di tessera, senza riga nuova (in passato si faceva diversamente, per questo nel Libro ci sono soci su più righe). Oggi il sito non approva una richiesta con l'email di un socio; i rinnovi si faranno con una change successiva, che aggiornerà la riga esistente. Questa change non aggiunge mai una seconda riga per un socio già nel Libro (scenario "Socio già nel foglio").
- **Data scadenza**: la mette sempre il direttivo, leggendola da AICS.
- **Backup per le richieste appena inviate**: la riga nuova nelle risposte, scritta quando un visitatore invia il modulo, non fa partire un backup (è solo un'aggiunta in fondo, e un modulo pubblico non deve poter creare copie a piacere). Il backup successivo la comprende.
- **Soci aggiunti a mano non presenti nel Libro**: non vengono scritti nel Libro Soci (non hanno una riga nelle risposte da cui le formule leggono i dati); la modifica resta aperta con la nota "da completare nel foglio" come oggi.
- Libro Soci senza formule: continua a funzionare come oggi (riga scritta direttamente), con in più il backup.

## Capabilities

### New Capabilities

- `backup-foglio-soci`: copie di sicurezza del foglio soci e delle risposte del modulo, fatte dal sito prima di ogni sua scrittura, con conservazione limitata nel tempo.

### Modified Capabilities

- `sincronizzazione-soci`: con il Libro Soci a formule il socio nuovo approvato viene scritto dal sito (numero di tessera, risposte del modulo, riga nel Libro) invece di restare "da completare"; la scrittura parte subito dopo l'approvazione ed è preceduta dal backup.
- `adesione-soci`: l'approvazione chiede la conferma del pagamento ricevuto e la data dell'approvazione diventa la data di tesseramento.
- `gestione-direttivo`: l'aggiunta a mano di un socio spiega che serve per chi è già nel Libro Soci.
- `privacy`: l'informativa indica le copie di sicurezza del foglio soci e la loro durata.

## Impact

- Worker: `src/worker/soci-foglio.ts` (assegnazione del numero, scrittura nelle risposte e nel Libro con le formule copiate, blocco, backup prima della prima scrittura); nuovo `src/worker/backup-foglio-soci.ts` (copia dei file con l'API di Drive e pulizia delle copie vecchie nel cron notturno); `src/worker/rotte/direttivo.ts` (id della richiesta nella modifica, scrittura in sottofondo dopo l'approvazione); `src/worker/index.ts` (pulizia notturna). Riusa `tokenGoogle` e la funzione per la sottocartella di backup della change `copie-database`, che deve essere in `main` prima del codice.
- Il token Google per il backup chiede l'ambito `drive` (per leggere il file del Libro Soci da copiare e creare le copie nella cartella Backup; vedi design). Nessuna nuova dipendenza, nessun nuovo segreto oltre a `BACKUP_CARTELLA` già introdotto da `copie-database`.
- Schema del database: nessuna modifica. L'id della richiesta si salva nel campo `valore` della modifica `nuovo`, oggi vuoto.
- Frontend: testo della conferma di "Approva" e riga di spiegazione in "Aggiungi socio a mano" (`src/app/pagine/area/Direttivo.tsx`), informativa in `src/app/dati.ts`. Passa dalla revisione di design con Impeccable.
- Documentazione: `docs/foglio-soci.md` (sezione "Libro Soci con formule" e backup), README se cambia la descrizione del foglio soci.
- **Dati personali (GDPR)**: nessun dato nuovo raccolto. Si creano però copie complete del foglio soci (dati di tutti i soci) nel Drive condiviso dell'associazione, visibili solo ai suoi membri, per al massimo 24 mesi e via via diradate. Una richiesta di cancellazione resta valida anche sulle copie, che scadono da sole; l'informativa lo dice. Il numero di tessera è un dato già presente nel Libro Soci.
- **Sicurezza**: l'account di servizio ottiene la lettura dei file Drive che gli sono stati condivisi (oggi solo il foglio soci e le risposte del modulo). Nessuna scrittura sopra le formule, nessuna cancellazione di righe; un errore lascia la modifica aperta con il motivo, senza riprovare all'infinito sulla stessa riga.
- Piano gratuito di Cloudflare: poche chiamate in più a Google per ogni approvazione, una pulizia notturna; nessun limite superato.
