# Design

## Context

Vedi proposal.md per il perché. Stato attuale del codice:

- `scriviApprovate` in `src/worker/soci-foglio.ts` scrive le modifiche `approvata` della tabella `modifiche_foglio` all'inizio di ogni sincronizzazione (cron orario e "Sincronizza ora"). Per `nuovo` con la colonna email a formula oggi lancia l'errore "da completare nel foglio"; per `telefono` a formula scrive già nelle risposte del modulo cercando la riga per numero di tessera (`telefonoNelleRisposte`).
- `accodaNuovoSocio` crea la modifica `nuovo` (stato `approvata`) dopo l'approvazione di una richiesta o l'aggiunta a mano, conoscendo solo l'utente.
- `copiaRichiesta` in `src/worker/foglio.ts` scrive la richiesta nelle colonne F–W delle risposte appena inviata; le colonne A–E sono del direttivo, la A è il numero di tessera e la chiave dei CERCA.VERT del Libro Soci.
- La change `copie-database` (PR 139, in `main`) introduce `BACKUP_CARTELLA` (cartella "Backup" nel Drive condiviso "Condiviso 3/5", dove l'account di servizio è Gestore contenuti, letta con `configBackupDrive(env).backup`) e `sottocartellaBackup(f, token, backup, nome)` in `src/worker/copie-database.ts`, che trova o crea una sottocartella con l'ambito `drive.file`. Questa change la riusa con il nome "Foglio soci" e documenta la sottocartella in `docs/database.md` e `docs/contributi-e-segreti.md`, senza un secret nuovo.
- Struttura del Libro Soci vero (da una copia mandata da Matteo, nessun dato copiato qui): file a sé, scheda "Libro Soci", numero in A ("TESSERA n°"), colonne B–N calcolate riga per riga con `IFERROR(UPPER(VLOOKUP($An, IMPORTRANGE(<file risposte>, 'Risposte del modulo 1'!A:T), k, FALSE)))`, età calcolata, DATA TESSERAMENTO e DATA SCADENZA scritte a mano, stato tessera e giorni calcolati, due caselle (mail e messaggio di rinnovo) e note. Nessuna riga preparata in anticipo sotto l'ultimo socio: ogni riga nuova va creata copiando la riga sopra. L'email calcolata è in maiuscolo.

## Goals / Non-Goals

**Goals:**
- Socio nuovo nel Libro Soci a formule senza passaggi a mano, con numero progressivo senza doppioni.
- Nessuna scrittura senza un backup appena fatto.
- Errori sempre visibili nella scheda Foglio soci, mai dati rovinati.

**Non-Goals:**
- Rinnovi, data di scadenza, soci aggiunti a mano non presenti nel Libro (vedi proposal.md, "Resta fuori").
- Ripristino automatico da un backup: si fa a mano da Drive (File > Crea una copia o copia e incolla delle righe).

## Decisions

### 1. Id della richiesta nella modifica `nuovo`, senza migrazione
L'approvazione salva `valore = 'richiesta:<id>'` nella modifica `nuovo` (oggi il campo è vuoto per `nuovo`). Così `scriviApprovate` legge data di invio, email e data di approvazione dalla richiesta, e ordina i soci nuovi per `richieste.creato`. L'aggiunta a mano lascia `valore` vuoto e quindi segue il percorso di oggi ("da completare nel foglio").
Alternativa scartata: colonna nuova `richiesta_id` in `modifiche_foglio`, che vorrebbe una migrazione per un dato che entra benissimo nel campo esistente.

### 2. Riga della richiesta nelle risposte
Si leggono le risposte `A1:W`. La riga giusta è quella con email (colonna G) uguale a quella della richiesta e data e ora (colonna F) uguale a `dataOraFoglio(creato)`, cioè quello che il sito stesso ha scritto. In mancanza (riga ritoccata a mano), l'ultima riga con quell'email e la colonna A vuota. Se la richiesta non è ancora nelle risposte (`foglio_stato` diverso da `ok`) si prova prima `copiaRichiesta`.

### 3. Numero di tessera
`max` dei numeri interi nella colonna "Tessera n°" del Libro Soci e nella colonna A delle risposte, più uno. Le celle non numeriche si ignorano; se non c'è nessun numero la modifica resta aperta ("nessun numero di tessera trovato"), perché partire da 1 sarebbe quasi certamente sbagliato. Il numero si scrive nelle risposte prima della riga nel Libro: se il passo dopo fallisce, il giro successivo ritrova il numero già scritto (scenario "Numero già messo") e non ne consuma un altro.

### 4. Blocco contro numeri doppi
Una riga in `impostazioni` (`libro_soci_blocco`) presa con `INSERT ... ON CONFLICT DO UPDATE ... WHERE valore < ora` all'inizio di `scriviApprovate` e tolta alla fine; scade da sola dopo 120 secondi se il Worker si interrompe. Se il blocco è occupato il giro salta la scrittura (le modifiche restano `approvata` e le scrive chi ha il blocco o il giro dopo). Stesso schema del blocco di `fogli_uscite`, ma senza tabella nuova.

### 5. Riga nel Libro Soci
- Riga di modello: l'ultima riga con un numero di tessera. Riga di destinazione: quella subito sotto.
- La destinazione deve essere vuota in tutte le colonne che nel modello non sono formule; altrimenti errore (scenario "Riga sotto l'ultimo socio occupata").
- Per le colonne che nel modello sono formule e nella destinazione no, si usa `spreadsheets.batchUpdate` con `copyPaste` (`PASTE_FORMULA`) a gruppi di colonne contigue: Fogli sposta i riferimenti relativi (`A215` diventa `A216`) come un copia e incolla fatto a mano. Le celle che hanno già una formula (righe preparate in anticipo) non si toccano. Se la destinazione supera le righe della griglia, prima `appendDimension` di una riga.
- Poi si scrivono i valori: numero di tessera e, se non è una formula, la data di tesseramento (`gg/mm/aaaa` della data di approvazione a Roma, la stessa forma di `oggiFoglio`). Tutto il resto resta vuoto, compresa la scadenza.
- Prima delle formule si copiano formato (`PASTE_FORMAT`, per le date) e convalide (`PASTE_DATA_VALIDATION`, per le caselle di rinnovo), così la riga nuova è uguale a quelle scritte a mano.
- Infine si rilegge la riga con i valori calcolati, fino a quattro volte a 1,5 secondi di distanza perché IMPORTRANGE ci mette un po', confrontando l'email senza badare alle maiuscole: se non la mostra, la modifica resta aperta con "controlla la riga nel Libro Soci". Al giro dopo il numero è già nelle risposte e la riga con quel numero è già nel Libro: il sito rifà solo il controllo, senza scrivere né fare backup, quindi non accoda righe ripetute.

Alternativa scartata: costruire le formule a mano sostituendo i numeri di riga nel testo, fragile con formule che citano altre righe o schede.

### 6. Backup con `files.copy`
Il backup usa l'API di Drive `files.copy` con `supportsAllDrives=true` e `parents=[<sottocartella "Foglio soci">]`: copia formule, formattazione e tutte le schede. Ambiti del token: `drive.file` (creare nella sottocartella, vedere solo i file del sito) più `drive.readonly`, che serve perché il file del Libro Soci non l'ha creato il sito. Il nome è `AAAA-MM-GG HH.MM - <titolo originale>`. Si copia `FOGLIO_SOCI_ID` e, se diverso, `FOGLIO_ISCRIZIONI_ID`. Un solo backup per giro, fatto appena prima della prima scrittura e solo se ci sono modifiche da scrivere; se manca `BACKUP_CARTELLA` o la copia fallisce, nessuna scrittura (anche per i telefoni) e la modifica resta `approvata` con il motivo.
Alternativa scartata: esportare i valori in un foglio nuovo con l'API di Fogli, che perde formule e formattazione e non servirebbe per ripristinare.

### 7. Pulizia delle copie
Nel cron notturno già esistente (`scheduled`, pulizia dei dati scaduti): elenco dei file della sottocartella con `drive.file` (vede solo quelli creati dal sito), raggruppamento per mese di `createdTime`; si tengono tutti quelli degli ultimi 60 giorni e il più recente di ogni mese fino a 24 mesi; gli altri `PATCH trashed=true` (il Gestore contenuti può cestinare; il cestino di un Drive condiviso si svuota da solo dopo 30 giorni). Un errore della pulizia si registra nel log senza dati e non ferma le altre pulizie.

### 8. Scrittura subito dopo l'approvazione
La rotta di approvazione, dopo `accodaNuovoSocio`, chiama `c.executionCtx.waitUntil(sincronizzaSoci(env))`. La risposta al direttivo non aspetta Google; il risultato si vede nella scheda Foglio soci. Il blocco del punto 4 evita sovrapposizioni con il cron.

### 9. Interfaccia
- `confirm()` di "Approva" con il nuovo testo: "Confermi di aver già ricevuto il pagamento della quota? Il socio verrà scritto nel Libro Soci con il numero di tessera successivo." È già un `confirm` nativo oggi: si cambia solo il testo, niente componenti nuovi.
- Riga di spiegazione sotto il titolo "Aggiungi socio a mano".
- Informativa in `src/app/dati.ts`, sezione adesione.

## Risks / Trade-offs

- [Struttura del Libro Soci diversa da quella immaginata, per esempio una formula ARRAYFORMULA in testa alla colonna] → la regola "mai sopra una formula o una cella piena" e la verifica finale fermano la scrittura con un motivo chiaro; prima prova con una copia del foglio (task 5.2) e solo dopo con il foglio vero.
- [Numero di tessera sbagliato se il direttivo scrive a mano un numero mentre il sito scrive] → il blocco copre solo il sito; la finestra è di pochi secondi e la verifica finale con l'email lo segnala. Si documenta che i numeri li assegna il sito.
- [Copie con i dati di tutti i soci] → solo nel Drive condiviso dell'associazione, diradate e cestinate dopo 24 mesi; informativa aggiornata.
- [`drive.readonly` dà all'account di servizio la lettura di tutti i file condivisi con lui] → oggi sono solo i fogli che già legge con l'ambito `spreadsheets`; nessun accesso nuovo nella pratica.
- [Senza `BACKUP_CARTELLA` anche i telefoni approvati smettono di essere scritti] → è voluto (nessuna scrittura senza backup); la nota "backup non configurato" lo dice nella scheda Foglio soci e la guida spiega come configurarlo.

## Migration Plan

1. PR 139 (`copie-database`) in `main` e `BACKUP_CARTELLA` configurato da Matteo.
2. Questa change in `main`, poi prova su una copia del Libro Soci e delle risposte con dati finti collegata all'anteprima.
3. Pubblicazione solo quando Matteo scrive "pubblica". Per tornare indietro basta ripubblicare la versione precedente: nessuna modifica al database.

Piano gratuito di Cloudflare: per ogni approvazione una decina di chiamate a Google in `waitUntil` (tempo di rete, poca CPU) e una pulizia notturna; nessun limite superato.

## Permesso negato su Drive (14 dicembre)

Alla prima prova vera dei fogli delle uscite Google ha risposto "permesso negato" con l'ambito `drive.file`: con quel
ambito l'app vede solo i file creati da lei e non può usare come destinazione una cartella creata a mano dal direttivo,
come la cartella Backup. Le copie del database e quelle del foglio soci passano quindi all'ambito `drive`
(`AMBITO_DRIVE` in `copie-database.ts`, che sostituisce anche `drive.readonly`). Senza delega di dominio l'account di
servizio vede comunque solo i Drive condivisi di cui è membro e i file condivisi con lui. Con l'ambito più ampio la
pulizia vede anche i file messi a mano nelle sottocartelle: le copie del database si riconoscono dal nome completo
(`tre-quinti-db-AAAA-MM-GG.sql.gz`), quelle del foglio soci dal segno in `appProperties`. Gli errori riportano il motivo
dato da Google e, sul permesso negato, l'email dell'account di servizio.
