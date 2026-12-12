# Proposal

## Why

Il quiz della cena sociale vive in una repo a parte (`mbbflash/app-quiz-annuale-3-5`): un solo `index.html` su
GitHub Pages, con Firebase Realtime Database per il gioco in diretta e un Google Sheet (Apps Script con PIN) per
domande e risultati. Ha tre limiti: punteggio e risposta giusta li calcola il telefono (si può barare), il tempo
dipende dall'orologio di ogni telefono, e vive su un secondo fornitore con chiavi, regole e PIN da tenere allineati.

Matteo (12 dicembre 2026) vuole il quiz nel sito, con la stessa architettura, mantenendo il Google Sheet. Una prima
versione "ponte" (PR 60: quiz originale servito dal Worker del sito su `quiz.beta`, Firebase invariato) è in `main`
ma non è mai stata pubblicata: per la cena del 12/12 si usa ancora la versione su GitHub Pages e il lavoro è ora per
il quiz del prossimo anno. Decisioni di Matteo dello stesso giorno:
- **tutto su Cloudflare** (circa 30 giocatori in contemporanea, largamente nel piano gratuito);
- **un'app unica**, nello stesso Worker del sito, ma su **`quiz.trequintitrekking.it`**;
- il quiz deve sembrare un **mondo a parte**: più giocoso, dinamico e interattivo, con animazioni a tema trekking,
  in contrasto con il sito tranquillo;
- un'**area amministrativa** del quiz, invece della regia nel pannello del direttivo;
- motore e grafica giocosa **in un'unica change**;
- dal pannello del direttivo del sito si **accende o spegne il pulsante "Quiz"** che porta al quiz;
- il **codice d'accesso** lo decide l'area amministrativa e viene dato **di persona alla serata**: gioca solo chi c'è.

## What Changes

- **Gioco in diretta su un Durable Object** (`PartitaQuiz`, archiviazione SQLite, disponibile nel piano gratuito):
  una partita = un oggetto. I telefoni si collegano con un WebSocket (API con ibernazione). Il server tiene lo stato,
  misura i tempi con il proprio orologio, calcola i punti e manda la risposta giusta solo dopo la rivelazione.
  Al tempo scaduto la domanda si chiude da sola (alarm del Durable Object).
- **Stesso Worker del sito, secondo dominio**: `quiz.trequintitrekking.it` sostituisce `quiz.beta` del ponte. Sul
  dominio del quiz il Worker serve solo il quiz; sugli altri indirizzi (anteprime delle PR, locale) il quiz è sotto
  `/quiz`. Stessa pubblicazione, stessa CI, stesse anteprime.
- **Release**: una sola serie di versioni. Quando una pubblicazione contiene modifiche al quiz, la release GitHub le
  elenca in una sezione "Quiz" a parte; il piè di pagina del quiz mostra versione e data.
- **Quiz in React e TypeScript strict**, nello stesso build del sito, con caratteri e icone del sito ma con un
  **mondo grafico suo**: classifica come salita verso la vetta con gli avatar sul sentiero, podio a tre cime, timer a
  sole che tramonta dietro il crinale, domande come tappe con segnavia, montagne in parallasse, coriandoli di foglie
  e fiori, suoni di scarponi e campanacci, colori più accesi accanto al bordeaux. Tutte le animazioni rispettano
  "riduci movimento". Prima di scrivere l'interfaccia si approva un prototipo navigabile.
- **Area amministrativa** su `quiz.trequintitrekking.it/admin` con le credenziali del sito (stesso login, sessione
  sul solo dominio del quiz): entrano i membri del direttivo e i soci che il direttivo nomina **organizzatori del
  quiz**, senza PIN. Da lì si creano le partite, si scrivono le domande, si conduce la serata e si salvano i risultati.
- **Domande e risultati nel database del sito** (tabelle nuove `quiz_partite`, `quiz_domande`, `quiz_risultati`,
  `quiz_organizzatori` e `impostazioni` per l'interruttore del pulsante), divisi per partita: ogni evento ha la sua partita e resta lo storico.
- **Google Sheet tramite l'account di servizio del sito** (lo stesso di iscrizioni e soci): "Carica dal foglio"
  legge la scheda Domande, "Salva nel foglio" scrive le domande e "Salva risultati" aggiunge le righe alla scheda
  Risultati, con le stesse colonne di oggi. Sparisce l'Apps Script con il PIN.
- **Codice della serata deciso dall'area amministrativa**: ogni partita ha il suo codice, scritto da chi la
  organizza e dato di persona in sala. La schermata d'accesso lo chiede con un messaggio che invita a esserci
  (testo scelto da Matteo). Cookie firmato di 24 ore legato a partita e codice: cambiando il codice o chiudendo la
  partita gli accessi decadono. Il QR proiettato in sala può contenere il codice. Gli ospiti possono giocare. Sparisce
  il secret `QUIZ_PASSWORD` del ponte.
- **Pulsante "Quiz" nel sito**: voce nel menu (e riquadro in home) che porta a `quiz.trequintitrekking.it`, visibile
  solo quando il direttivo la accende dal pannello (scheda Contenuti). Spento di default.
- **Tutto sul dispositivo di ciascuno**: alla serata (al ristorante) non c'è uno schermo comune, quindi domanda,
  rivelazione con la distribuzione delle risposte, salita, podio e coriandoli stanno sul telefono o sul pc di ogni
  giocatore, in sincronia. Il codice si dà a voce o su un biglietto al tavolo; il QR resta facoltativo.
- **Vista da proiettore facoltativa** (`quiz.trequintitrekking.it/schermo`), per eventuali serate con uno schermo: domanda, timer, risposte arrivate, distribuzione
  dopo la rivelazione, classifica e podio, per lo schermo grande in sala.
- **Gestione della stanza** nell'area amministrativa: elenco dei giocatori con chi è collegato e chi ha risposto,
  togliere un singolo giocatore (il suo telefono non rientra in quella partita), cambiare un nome poco adatto,
  azzerare i punteggi tenendo i giocatori e svuotare la stanza. Le azioni che cancellano chiedono conferma.
- **Avatar più ricco**: editor a schede con anteprima grande e pulsante "a caso"; oltre a genere, pelle, capelli,
  barba, occhiali e cappello arrivano espressione, zaino, bastoncini, accessori da escursione (borraccia, binocolo,
  mappa, fiore all'occhiello), colori di cappello e zaino e uno sfondo a paesaggio (bosco, vetta, lago, tramonto).
  Gli avatar salvati col formato vecchio restano validi.
- **Escursionista a figura intera** (dal commento di Matteo sul prototipo): al posto dell'avatar tondo un omino
  stilizzato configurabile per intero, con pantaloni e scarponi, che cammina sulla barra del tempo e nella salita.
- Restano dal quiz originale: avatar disegnato, nome, suoni, coriandoli, modalità sincronizzata e libera,
  riconoscimenti speciali, meta del prossimo anno, Story 1080x1920 da scaricare o condividere.
- **Via il ponte**: tolti `public/quiz-file/` (gioco JavaScript, Firebase e qrcodejs copiati), le regole Firebase,
  l'Apps Script in `docs/quiz/` e le pagine `quiz.html`/`quiz-accesso.html` del ponte. Nessuna origine esterna nella
  CSP del quiz.
- `DESIGN.md`: sezione "Quiz" con il mondo giocoso, valida solo sul dominio del quiz.

Scartati: un Worker separato con pubblicazione e release proprie (secondo workflow, seconda anteprima, login da
duplicare: troppo per un'app usata una o due volte l'anno); tenere Firebase con l'interfaccia in React (per punteggi
calcolati dal server servirebbero le Cloud Functions, che richiedono il piano Blaze con carta).

## Impact

- Zone sensibili previste: `wrangler.jsonc` (dominio `quiz.trequintitrekking.it` al posto di `quiz.beta`, binding e
  migrazione del Durable Object anche per l'anteprima); `vite.config.ts` (pagina del quiz); workflow "Pubblica in
  produzione" (sezione Quiz nella release); schema del database (cinque tabelle nuove, solo
  `CREATE TABLE IF NOT EXISTS`); login e permessi (login sul dominio del quiz, organizzatori, codice della serata);
  protezione beta spenta sul dominio del quiz; CSP del quiz; una dipendenza nuova `uqr` (QR in SVG, MIT, nessuna
  dipendenza).
- Costi: zero. Durable Objects con SQLite sono nel piano Workers Free (100.000 richieste al giorno; i messaggi
  WebSocket in arrivo contano 1 su 20). Una serata con 30 telefoni usa poche migliaia di messaggi.
- Firebase non serve più: il progetto `quiz-tre-quinti` resta per la versione su GitHub Pages finché serve.
- Passi manuali di Matteo, dalla dashboard: secret `QUIZ_FOGLIO_ID` sul Worker, condivisione del
  foglio del quiz con l'email dell'account di servizio (Editor), nessun record DNS `quiz` già esistente; poi
  "Pubblica in produzione" (il dominio lo crea la pubblicazione).

## Capabilities

### New Capabilities
- `quiz-serata`: quiz in diretta delle serate dell'associazione su `quiz.trequintitrekking.it`, con area
  amministrativa e mondo grafico proprio.

### Modified Capabilities
- `piattaforma-sicurezza`: la protezione della beta non vale sul dominio del quiz.
- `sito-pubblico`: voce "Quiz" nel menu e riquadro in home, quando il direttivo la accende.
- `gestione-direttivo`: interruttore del pulsante "Quiz".
