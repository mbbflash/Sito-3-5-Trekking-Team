## Context

Il portale AICS Network (`aicsnetwork.net/AICSnw/`) è un'applicazione ASP.NET WebForms. Il modulo Nuovo socio
(`Circoli_Soci_Dettaglio.aspx?oper=I&...`) ha campi di testo, tendine semplici e tendine con casella di ricerca
(jQuery 3.5 e select2). La mappatura della pagina vuota (14 dicembre 2026) ha mostrato che **non ci sono aggiornamenti
parziali**: la scelta di provincia di nascita, provincia di residenza, qualifica sociale, attività sociale e la modifica
del codice fiscale ricaricano **tutta la pagina** (`__doPostBack`). Il luogo di nascita si carica solo dopo la
provincia di nascita, il comune di residenza dopo la provincia di residenza. Non c'è `__EVENTVALIDATION` e nella pagina
non c'è una CSP. In fondo ci sono le polizze facoltative e i pulsanti Conferma, Conferma e torna alla lista, Annulla.
Il direttivo entra con codice circolo e password.

Il sito ha già nella tabella `richieste` tutti i dati che servono (change `modulo-iscrizione-integrato`) e
`GET /api/admin/richieste` li restituisce già al pannello del direttivo. Mancano solo sesso e provincia di nascita, che
si ricavano dal codice fiscale.

Lo studio di fattibilità (14 dicembre 2026) ha escluso per ora il robot sul server (credenziali del circolo nel sito,
nessun ambiente di prova, rischio di blocchi e captcha) e GitHub Actions (repo pubblica, log leggibili da chiunque).
Il direttivo ha scelto la compilazione assistita nel proprio browser.

## Goals / Non-Goals

**Goals**
- Ridurre l'inserimento su AICS di un nuovo socio partecipante a: un clic nel sito, un clic sul segnalibro, controllo,
  Conferma.
- Nessuna credenziale AICS fuori dal browser del direttivo; il clic su Conferma resta sempre a una persona.
- Sapere dal sito chi è già stato inserito su AICS.

**Non-Goals**
- Rinnovi, sostenitori, soci senza richiesta dal modulo, importazione da file, menu TESSERE.
- Funzionamento da telefono.
- Qualsiasi chiamata del Worker verso AICS.

## Decisions

### 1. Passaggio dei dati con gli appunti
"Compila AICS" scrive negli appunti un testo `TQAICS1:` seguito dal JSON dei dati (versione 1 del formato). Il
segnalibro lo legge con `navigator.clipboard.readText()`; se il browser non lo permette chiede di incollarlo in una
finestrella (`prompt`). Dopo la lettura il segnalibro scrive negli appunti un testo vuoto.

Alternative scartate: far chiamare al segnalibro un'API del sito (servirebbero CORS e cookie tra siti diversi, cioè
aprire l'area direttivo a un altro dominio); mettere i dati nel link del segnalibro (un segnalibro per socio, dati
personali salvati nei preferiti).

Il prefisso con la versione permette al segnalibro di riconoscere i dati del sito e di rifiutare formati vecchi o
testo qualsiasi.

### 2. Contenuto del JSON
```json
{ "v": 1, "cognome": "", "nome": "", "sesso": "M|F", "nascita": "gg/mm/aaaa", "catastale": "E715",
  "provinciaNascita": "LU|EE|null", "cf": "", "indirizzo": "", "cap": "", "provincia": "LU", "comune": "",
  "email": "", "cellulare": "", "qualifica": "Socio",
  "attivita": "TURISMO - Escursionismo turistico - T0005", "daStampare": true }
```
Nomi, cognomi, indirizzi e comuni vanno in maiuscolo solo se la mappatura mostra che AICS li vuole così; altrimenti
come scritti nella richiesta.

### 3. Codice fiscale (modulo condiviso `src/shared/codice-fiscale.ts`)
Funzioni pure, testate con Vitest:
- sostituzione dell'omocodia (lettere `LMNPQRSTUV` al posto delle cifre nelle posizioni numeriche);
- sesso: giorno oltre 40 = F;
- giorno, mese (lettere `ABCDEHLMPRST`) e anno a due cifre; il secolo si sceglie con la data della richiesta, che
  resta la fonte della data;
- codice catastale (posizioni 12-15); `Z...` = nato all'estero.
Se la data della richiesta e quella del codice fiscale non coincidono, il pannello avvisa (requisito della spec).

### 4. Provincia di nascita
Il luogo di nascita dipende dalla provincia, quindi il sito ha una tabella compatta codice catastale → sigla di
provincia (`src/app/aics/catastali.ts`, dati pubblici ISTAT al 2020, circa 32 KB), caricata solo quando il direttivo
preme "Compila AICS". I nati all'estero (`Z...`) usano la provincia `EE` della tendina AICS. Un comune soppresso o non
in tabella resta da scegliere a mano, evidenziato. Il luogo si sceglie cercando il codice catastale nel testo della
voce ("Lucca - E715").

### 5. Il segnalibro
- Scritto in TypeScript in `src/app/aics/segnalibro.ts` come funzione autonoma (nessun import), il cui testo diventa
  un link `javascript:` completo. Nessun `<script src>` e nessun `fetch`: tutto il codice sta nel link.
- Poiché il modulo ricarica tutta la pagina, un segnalibro che lavorasse nella pagina stessa si fermerebbe al primo
  ricaricamento. Il segnalibro quindi apre **la stessa pagina Nuovo socio in una finestra nuova** (stessa origine, stessa
  sessione) e la compila da fuori, restando nella pagina di partenza: a ogni ricaricamento aspetta la pagina nuova e
  riprende. Si comporta come una persona: imposta i campi nell'ordine del modulo e, per quelli che ricaricano, lancia
  l'evento `change` che fa partire il ricaricamento del portale. Niente imitazioni del protocollo ASP.NET.
- A ogni pagina ricaricata ripassa tutti i campi: quelli già giusti li lascia, quelli mancanti li imposta. Un campo che
  ricarica la pagina si imposta una volta sola; se dopo il ricaricamento non è come voluto lo segnala.
- Controlli prima di toccare qualcosa: dominio `aicsnetwork.net`, pagina `Circoli_Soci_Dettaglio.aspx` con `oper=I`,
  campo Cognome presente **e vuoto**, sia nella pagina di partenza sia nella finestra nuova.
- Campi trovati per id ASP.NET (prefisso `ctl00_ContentPlaceHolder2_Tab1_Tab_Soci_DetSoci_`). Tendine: per valore
  (sesso, province, qualifica `SO`, attività `T0005`), per codice catastale (luogo di nascita) o per nome senza
  maiuscole, accenti e apostrofi (comune di residenza). Le tendine senza ricaricamento aggiornano anche la grafica di
  select2 con jQuery, se c'è.
- I campi che non riesce a compilare vengono bordati di arancione; alla fine un riquadro nella finestra nuova dice
  cosa manca e ricorda "Controlla se il codice fiscale è duplicato, poi Conferma".
- Non tocca mai Conferma, Conferma e torna alla lista, Annulla, la newsletter né le polizze.
- React blocca gli `href` `javascript:`, quindi la pagina del pannello imposta l'attributo dopo il montaggio, sul solo
  link da trascinare; accanto c'è "copia il codice".
- Il riquadro mostra la versione del segnalibro: se AICS cambia il modulo si aggiornano gli id e si alza la versione.

### 6. Database
In `richieste`:
- `aics TEXT`: data e ora UTC in cui la richiesta è stata segnata fatta su AICS, `NULL` se da fare;
- `aics_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL`: chi l'ha segnata.

La pulizia dei 12 mesi non tocca queste colonne: lo stato resta anche quando i dati anagrafici spariscono.

Migrazione per i database esistenti, `migrations/0006_aics.sql` (la `0004` e la `0005` sono state prese nel frattempo da
`pagine-modificabili` e `uscite-guidate`), applicata dal workflow come le altre:
```sql
ALTER TABLE richieste ADD COLUMN aics TEXT;
ALTER TABLE richieste ADD COLUMN aics_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL;
```
`schema.sql` riceve le stesse colonne; `tests/unit/migrazioni.test.ts` controlla che coincidano.

### 7. API
`POST /api/admin/richieste/:id/aics` con corpo `{ "azione": "copiato" | "fatto" | "annulla" }` (schema Zod in
`src/shared/schemi.ts`), riservata al direttivo, controllo di origine come le altre rotte del pannello. Rifiuta con
400 una richiesta non approvata, sostenitore o senza codice fiscale (per `copiato` e `fatto`).
- `copiato`: solo voce di registro "dati copiati per AICS";
- `fatto`: `aics = datetime('now')`, `aics_da = utente`, voce "fatto su AICS";
- `annulla`: colonne a `NULL`, voce "segno AICS annullato".
Aggiornamento e voce di registro nella stessa batch. L'oggetto del registro è "Nome Cognome", mai dati anagrafici.
Il JSON per gli appunti lo prepara il frontend con i dati che ha già: il server non restituisce nulla di nuovo.

### 8. Anteprima e test
- Server finto `src/app/anteprima/server.ts`: la rotta nuova risponde `ok`; le richieste di esempio includono una
  partecipante approvata con dati inventati.
- Test API dagli scenari della spec in `tests/api/`.
- Test del segnalibro con Playwright su una copia **finta** del modulo AICS (`tests/e2e/aics-finto.ts`), servita al
  posto di `www.aicsnetwork.net` con `context.route` (nessuna richiesta esce): stessi id, stesse tendine dipendenti,
  ricaricamento completo a ogni scelta, nessun dato del circolo né dei soci. Il test prende il link del segnalibro dalla
  pagina del pannello, come lo trascina il direttivo, e controlla che Conferma non venga mai inviato.

### 9. Piano gratuito
Nessun servizio nuovo: una scrittura D1 per clic e una pagina statica in più. Resta ampiamente nei limiti gratuiti.

## Risks / Trade-offs

- **AICS cambia il modulo** → il segnalibro compila meno campi e li evidenzia; si aggiorna la tabella di
  corrispondenza. Non può mai salvare dati sbagliati da solo perché non preme Conferma.
- **CSP del portale AICS** che blocca i segnalibri (Chrome applica la CSP della pagina ai link `javascript:`) → nella
  pagina salvata non c'è; un'intestazione HTTP non si vede da lì e va verificata alla prima prova vera.
- **Finestre popup o lettura degli appunti bloccate** → il segnalibro lo dice; se gli appunti non si possono leggere
  chiede di incollare i dati in una finestrella.
- **Dati negli appunti** → restano solo il tempo tra i due clic; il segnalibro li svuota. Il pannello avvisa di non
  incollarli altrove.
- **Segnato per errore** → "Annulla" riporta a "da fare", con voce di registro.
- **Doppioni su AICS** → il controllo resta a chi preme Conferma, con il link "Controlla se il codice fiscale è
  duplicato" di AICS, ricordato nel riepilogo.

## Migration Plan

1. Merge con la migrazione `0006`: il workflow la applica all'anteprima.
2. Prova sull'anteprima con dati finti e, sul portale AICS vero, solo compilazione senza Conferma.
3. Pubblicazione quando Matteo scrive "pubblica"; la migrazione va in produzione con il workflow.
4. Primo socio vero insieme a Matteo.

Ritorno indietro: le colonne nuove non sono lette da nient'altro; basta togliere pulsanti e pagina.

## Open Questions

- Eventuale CSP inviata dal portale come intestazione HTTP: si vede alla prima prova vera di Matteo (task 6.3).
