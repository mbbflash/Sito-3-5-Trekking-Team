## Context

Il portale AICS Network (`aicsnetwork.net/AICSnw/`) è un'applicazione ASP.NET WebForms. Il modulo Nuovo socio
(`Circoli_Soci_Dettaglio.aspx?oper=I&...`) ha campi di testo, tendine semplici e tendine con casella di ricerca; alcune
tendine dipendono da altre (provincia di nascita e luogo di nascita, provincia e comune di residenza) e si ricaricano
dopo la scelta. In fondo ci sono le polizze facoltative e i pulsanti Conferma, Conferma e torna alla lista, Annulla.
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
Da decidere con la mappatura del modulo (task 1):
- se la tendina del luogo di nascita contiene tutti i comuni con il codice catastale (come "Lucca - E715") e non
  dipende dalla provincia, il segnalibro sceglie la voce che finisce con il codice e non serve altro;
- se dipende dalla provincia, il sito aggiunge una tabella compatta codice catastale → sigla di provincia dai dati
  pubblici ISTAT, caricata solo nel pannello del direttivo. Gli stati esteri (`Z...`) usano la voce estera della
  tendina (per esempio "EE"). Un comune soppresso non in tabella resta da scegliere a mano, evidenziato.

### 5. Il segnalibro
- Scritto in TypeScript in `src/app/aics/segnalibro.ts` come funzione autonoma (nessun import), trasformata al build
  in un link `javascript:` completo. Nessun `<script src>` e nessun `fetch`: tutto il codice sta nel link.
- React blocca gli `href` `javascript:`, quindi la pagina del segnalibro imposta l'attributo dopo il montaggio, sul
  solo link da trascinare. Accanto c'è "Copia il codice del segnalibro" per chi preferisce crearlo a mano.
- Controlli prima di toccare la pagina: dominio `aicsnetwork.net`, pagina di dettaglio soci in inserimento (`oper=I`),
  campo Cognome presente **e vuoto** (così non sovrascrive mai la scheda di un socio esistente). Altrimenti un
  messaggio e nient'altro.
- Compilazione campo per campo con una tabella di corrispondenza (id ASP.NET dei campi, preso dalla mappatura; se
  l'id non c'è, ricerca per etichetta). Per le tendine: scelta della voce (per codice, per testo uguale senza
  maiuscole, accenti e apostrofi), evento `change` (con jQuery se la pagina lo usa, per aggiornare la tendina con
  ricerca), poi attesa fino a 10 secondi che la tendina dipendente si ricarichi.
- I campi che non riesce a compilare vengono bordati di arancione; alla fine un riquadro dice cosa è stato compilato,
  cosa manca e ricorda "Controlla se il codice fiscale è duplicato, poi premi Conferma".
- Non tocca mai Conferma, Conferma e torna alla lista, Annulla, né le spunte delle polizze.
- Il codice del segnalibro ha una versione mostrata nel riepilogo; se AICS cambia il modulo si aggiorna la tabella di
  corrispondenza e il direttivo ritrascina il segnalibro.

### 6. Database
In `richieste`:
- `aics TEXT`: data e ora UTC in cui la richiesta è stata segnata fatta su AICS, `NULL` se da fare;
- `aics_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL`: chi l'ha segnata.

La pulizia dei 12 mesi non tocca queste colonne: lo stato resta anche quando i dati anagrafici spariscono.

Migrazione per i database esistenti, `migrations/0004_aics.sql`, applicata dal workflow come le altre:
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
- Test del segnalibro con Playwright su una copia **finta** del modulo AICS (`tests/fixtures/aics-nuovo-socio.html`),
  ricostruita dalla mappatura con le stesse strutture (id, tendine, ricaricamento simulato) ma senza dati del circolo
  né dei soci. Il test usa la funzione di compilazione senza il controllo del dominio.

### 9. Piano gratuito
Nessun servizio nuovo: una scrittura D1 per clic e una pagina statica in più. Resta ampiamente nei limiti gratuiti.

## Risks / Trade-offs

- **AICS cambia il modulo** → il segnalibro compila meno campi e li evidenzia; si aggiorna la tabella di
  corrispondenza. Non può mai salvare dati sbagliati da solo perché non preme Conferma.
- **CSP del portale AICS** che blocca i segnalibri (Chrome applica la CSP della pagina ai link `javascript:`) → da
  verificare nella mappatura; se succede, ripiego su pulsanti "copia campo" nel pannello.
- **Dati negli appunti** → restano solo il tempo tra i due clic; il segnalibro li svuota. Il pannello avvisa di non
  incollarli altrove.
- **Segnato per errore** → "Annulla" riporta a "da fare", con voce di registro.
- **Doppioni su AICS** → il controllo resta a chi preme Conferma, con il link "Controlla se il codice fiscale è
  duplicato" di AICS, ricordato nel riepilogo.

## Migration Plan

1. Merge con la migrazione `0004`: il workflow la applica all'anteprima.
2. Prova sull'anteprima con dati finti e, sul portale AICS vero, solo compilazione senza Conferma.
3. Pubblicazione quando Matteo scrive "pubblica"; la migrazione va in produzione con il workflow.
4. Primo socio vero insieme a Matteo.

Ritorno indietro: le colonne nuove non sono lette da nient'altro; basta togliere pulsanti e pagina.

## Open Questions

- Id e struttura dei campi del modulo Nuovo socio, dipendenza tra provincia e luogo di nascita, presenza di jQuery e
  di una CSP: dalla mappatura (task 1), con la pagina vuota salvata dal browser o con il computer di Matteo, senza
  premere Conferma.
