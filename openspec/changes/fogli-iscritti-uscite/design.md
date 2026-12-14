# Design

## Punto di partenza

- Il sito scrive già nei fogli Google con un account di servizio (`GOOGLE_SA_EMAIL`, `GOOGLE_SA_KEY`): iscrizioni
  all'associazione (`src/worker/foglio.ts`), libro soci (`soci-foglio.ts`), copia dei dati di gestione (`copia-fogli.ts`).
  Scrive solo in file esistenti condivisi con lui.
- Gli account di servizio recenti hanno zero spazio su Drive: un file creato nel loro Drive, o in una cartella
  condivisa da un account Gmail, fallisce con `storageQuotaExceeded`. In un **Drive condiviso** invece i file
  appartengono al Drive condiviso e il problema non c'è.
- Scelta di Matteo (14 dic 2026): Drive condiviso del Workspace @trequintitrekking.it, con trequintitrekking@gmail.com
  tra i membri; aggiornamento immediato; righe barrate per chi si disiscrive.
- Basta che l'account di servizio sia **membro del Drive condiviso** (Gestore contenuti): non serve la delega a livello
  di dominio per Drive, che darebbe accesso a tutto il Drive di un utente. La delega resta solo per l'invio email, se
  la change delle email la usa.

## Configurazione

- `FOGLI_USCITE_CARTELLA`: id del Drive condiviso o di una cartella al suo interno (dall'indirizzo, dopo `/folders/`).
  Segreto di Cloudflare come gli altri id dei fogli. Senza, la funzione è spenta e il pannello non mostra link.
- Token Google: `tokenGoogle` di `foglio.ts` accetta l'elenco degli ambiti; qui `spreadsheets` e `drive` (prima `drive.file`, vedi in fondo)
  (accesso solo ai file creati dal sito).

## Database

```sql
CREATE TABLE IF NOT EXISTS fogli_uscite (
  evento_id INTEGER PRIMARY KEY REFERENCES eventi(id) ON DELETE CASCADE,
  file_id TEXT,                 -- id del foglio Google, NULL finché non è creato
  nome TEXT,                    -- nome dato al file, per rinominarlo se cambiano titolo, data o stato
  occupato_fino TEXT,           -- blocco: un solo aggiornamento alla volta per uscita (UTC)
  da_rifare INTEGER NOT NULL DEFAULT 0, -- un cambiamento è arrivato durante un aggiornamento
  errore TEXT,                  -- ultimo errore, NULL se l'ultimo aggiornamento è riuscito
  aggiornato TEXT               -- ultimo aggiornamento riuscito (UTC)
);
```

Migrazione `0012_fogli_uscite.sql` con lo stesso `CREATE TABLE`; il test delle migrazioni lo controlla.

## Quali uscite

Pubblicate (`bozza = 0`) con data da 7 giorni fa in poi (fuso Europe/Rome), escursioni ed eventi. Il file si crea
alla prima occasione dopo la pubblicazione, anche senza iscritti, così il direttivo ha subito il link. Oltre i 7 giorni
il file resta com'è e il sito non lo tocca più.

## Il foglio di ogni uscita

Colonne del sito, sempre A–L, intestazione in grassetto e prima riga bloccata:

| A | B | C | D | E | F | G | H | I | J | K | L |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Iscritto il | Partecipante | Socio/Ospite | Telefono | Email | Ritrovo | Auto | Posti offerti | Lista d'attesa | Note | Stato (sito) | Chiave (sito) |

- Socio: "Cognome Nome", telefono ed email da `utenti`. Ospite: `nome_ospite`, `telefono_ospite`, `email_ospite`.
- **Mai** nel foglio: contatto di emergenza, nota del direttivo, conferma, passaggio, numero di tessera, zona di partenza.
  La query sceglie le colonne una per una.
- Dalla colonna M in poi il foglio è del direttivo: il sito non legge e non scrive mai lì.
- Le righe si ritrovano per **chiave** (colonna L, `sito:<id iscrizione>`), quindi il direttivo può riordinare o filtrare.
- Testi scritti come testo (apostrofo iniziale, come in `foglio.ts`) per non rovinare telefoni e formule.

## Aggiornamento di un'uscita (`allineaUscita`)

1. Prende il blocco: `UPDATE fogli_uscite SET occupato_fino = now+60s, da_rifare = 0 WHERE evento_id = ? AND
   (occupato_fino IS NULL OR occupato_fino < now)`. Se è occupato, segna `da_rifare = 1` ed esce: ci pensa chi lo tiene.
2. Se manca il file lo crea con l'API di Drive (`files.create`, tipo foglio Google, `parents` = cartella,
   `supportsAllDrives=true`), scrive intestazione e formato. Se il nome atteso è cambiato, lo rinomina
   (aggiunge " (ANNULLATA)" o " (RIMANDATA)" se serve).
3. Legge `A:L` del foglio e gli iscritti dal database; la funzione pura `piano(righe, iscritti, adesso)` dice:
   - iscritto nuovo: riga in coda (dopo l'ultima riga con una chiave);
   - iscritto cambiato: nuove celle A–K sulla sua riga;
   - chiave nel foglio ma non più tra gli iscritti: A–L barrate, stato "Disiscritto (visto il gg/mm/aaaa h.mm)";
   - iscritto segnato disdetto dal direttivo: barrato, stato "Disdetto"; se il direttivo toglie il disdetto, riga normale;
   - riga già barrata e disiscritta: nessun cambiamento.
4. Scrive tutto con una `values:batchUpdate` e una `batchUpdate` per il barrato; salva `aggiornato` o `errore`.
5. Lascia il blocco; se nel frattempo è arrivato `da_rifare = 1`, rifà un giro (al massimo uno).

Una nuova iscrizione della stessa persona ha una chiave nuova e quindi una riga nuova; la vecchia resta barrata.
Se il file viene cestinato a mano, al giro dopo Drive risponde 404 e il sito ne crea uno nuovo.

## Quando parte

- **Subito**: middleware su `/api/*` per le richieste che modificano, a risposta riuscita, con `waitUntil`:
  - `/api/eventi/:id/(iscrivi|ospite|...)` → solo l'uscita `:id`;
  - rotte del direttivo che toccano iscritti o uscite (`/api/admin/...`) → tutte le uscite della finestra, al massimo
    una volta al minuto (come `copia-fogli`), e comunque riprese dal giro orario.
- **Ogni ora** nel cron esistente, dopo `scadiConferme` (subentri scaduti dalla lista d'attesa): tutte le uscite.
- L'iscrizione non aspetta mai Google e non fallisce se Google non risponde.

## Pannello del direttivo

Nella scheda dell'uscita: link "Foglio iscritti" (apre il file in una scheda nuova) e, se `errore` è valorizzato, una
riga "Foglio non aggiornato: <motivo>. Riprova" con un pulsante che chiama `POST /api/admin/eventi/:id/foglio`.
`GET` delle uscite del direttivo restituisce `foglio_url` e `foglio_errore`. Anteprima con dati finti: link finto.

## Privacy

- Gli stessi dati andavano già nei fogli dei moduli Google; cambia solo chi li scrive. L'informativa aggiunge le
  iscrizioni alle uscite tra i dati copiati nei fogli del direttivo; Google è già indicato tra i fornitori.
- Gli ospiti vengono cancellati dal sito 12 mesi dopo l'uscita; nei fogli restano finché il direttivo non li toglie,
  come con i moduli Google. La guida lo ricorda.

## Rischi

- [Riga cancellata a mano] Al giro dopo il sito la riscrive in coda → la guida dice di non cancellare righe ma di usare
  una propria colonna.
- [Due aggiornamenti insieme] Righe doppie → blocco per uscita in `fogli_uscite`.
- [Membri esterni non permessi] Il Gmail non può entrare nel Drive condiviso → nella console di Workspace va permesso
  ai Drive condivisi di avere membri esterni; in alternativa il Gmail riceve i file in condivisione dalla cartella.
- [Limiti delle API] Fogli: 300 richieste al minuto per progetto; ogni aggiornamento ne usa 2–4.

## Formato come i vecchi fogli delle risposte (aggiunta del 14 dicembre)

Il direttivo vuole consultare i fogli come quelli che nascevano dai moduli Google delle escursioni, in versione estesa.

- Nome: "Iscrizioni AAAA.MM.GG - Titolo (Risposte)"; uscita annullata o rimandata: "(ANNULLATA)" o "(RIMANDATA)" prima di "(Risposte)". Scheda "Risposte".
- Colonne A–J, stessi testi del vecchio modulo (emoji comprese, sono testo del foglio e non icone del sito):

| Col. | Intestazione | Valore |
|---|---|---|
| A | Informazioni cronologiche | data e ora dell'iscrizione (ora italiana, formato del modulo) |
| B | Indirizzo email | email del socio o dell'ospite |
| C | Sei un/una tesserato/a ... tessera è ancora attiva? | SI per un socio con tessera non scaduta (`statoTessera`), altrimenti NO |
| D | 🆔 Nome e Cognome | "Nome Cognome" del socio o nome dell'ospite |
| E | 🏘 Città da dove parti: | zona di partenza del Profilo del socio; vuota per gli ospiti |
| F | 🚗 Sei automunito/a per questo evento? ... | SI / NO |
| G | 👥 Se si, saresti disposto/a a mettere il tuo mezzo a disposizione? ... | SI se offre almeno un posto, NO se è in auto senza posti, vuota senza auto |
| H | 🤝 Raggiungerai il punto di ritrovo con un altro partecipante ... | "Vado direttamente alla partenza" se l'ha scelto, altrimenti vuota |
| I | 📱Numero di telefono: | telefono |
| J | ✅ Con la compilazione di questo form garantisci la tua partecipazione all'evento. | Confermo |

- Colonne K–O del sito: Posti offerti, Lista d'attesa, Note, Stato (sito), Chiave (sito). Dalla P il foglio è del direttivo.
- La zona di partenza entra nei fogli (prima esclusa): il foglio lo vede solo il direttivo, che la vedeva già nel pannello;
  l'informativa lo dice.
- Aspetto: intestazione in grassetto, testo bianco su viola (`#4A2C82`, colore del foglio, non del sito), righe alterne
  bianco / grigio chiaro con `addBanding` su A:O, filtro di base su A:O, prima riga bloccata, colonne larghe 180 px.
  Niente "Tabella" di Google: con righe aggiunte via API il suo intervallo va aggiornato a ogni scrittura e si rompe facilmente.
- Formato precedente: se la riga 1 ha "Chiave (sito)" in L, il file viene rinominato con " (vecchio formato)", si
  azzera `file_id` e si crea il foglio nuovo nello stesso giro. Nessuna migrazione del database.


## Crea o apri il foglio dal pannello

Il giro automatico copre solo le uscite pubblicate da 7 giorni fa in poi; per un'uscita più vecchia, o se la prima
creazione non è andata, il direttivo ha nella finestra degli iscritti il pulsante "Crea foglio iscritti". Usa la stessa
rotta di "Riprova" (`POST /api/admin/eventi/:id/foglio`) e lo stesso giro: senza `file_id` il giro crea il file e scrive
tutte le righe che mancano, prese in ordine di `creato` (ordine di arrivo), con le disiscrizioni già barrate. La rotta
rifiuta le bozze (400) e risponde con `foglio_id`, così la finestra mostra subito "Apri foglio iscritti" senza aspettare
il ricaricamento dell'elenco. Se un altro aggiornamento della stessa uscita è in corso, `foglio_id` può essere ancora
vuoto: la finestra lo dice e il direttivo riprova dopo qualche secondo. Nessuna tabella nuova.

## Permesso negato in produzione (14 dicembre)

Alla prima prova vera il Drive rispondeva "permesso negato" e il messaggio non diceva perché. Due correzioni:

- l'ambito passa da `drive.file` a `drive`: con `drive.file` l'app vede solo i file creati da lei e non può usare come
  cartella di destinazione quella creata a mano dal direttivo. Senza delega di dominio l'account di servizio vede
  comunque solo i Drive condivisi di cui è membro e i file condivisi con lui, quindi l'accesso reale non si allarga;
- il messaggio salvato riporta il motivo dato da Google (`errors[0].reason` e `message`) e, sul permesso negato, l'email
  dell'account di servizio da mettere nel Drive condiviso. È visibile solo al direttivo; l'email di un account di
  servizio non è un segreto.
