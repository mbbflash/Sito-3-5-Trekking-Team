# Design

## Context

Explore fatto con Matteo nel thread di lavoro (20 dic 2026): lui ha chiesto "una parte per le donazioni" con IBAN,
causale e l'indicazione che sono scaricabili. Dalle verifiche: l'associazione è una APS e il sito dice già che è
iscritta al RUNTS (pagina Associazione); l'IBAN della quota è la costante `IBAN` di `src/shared/solleciti.ts`, usata
da rinnovo e modulo di adesione; c'è già un modello per una pagina di base accesa o spenta da un interruttore (la
guida "La tua prima uscita": API 404, meta 404 e mappa del sito senza la pagina quando è spenta) e un pulsante
`Copia` in `src/app/componenti/Ricevuta.tsx`.

Regole fiscali verificate (dicembre 2026): art. 83 D.Lgs. 117/2017, detrazione 30% fino a 30.000 € oppure deduzione
nel limite del 10% del reddito complessivo; solo bonifico, carta, assegno o altri sistemi tracciabili; contanti e quote
associative esclusi; per redditi oltre 75.000 € la detrazione rientra nel tetto alle detrazioni introdotto dalla legge
di bilancio 2025, per questo il testo dice "nei limiti di legge".

## Goals / Non-Goals

**Goals:**
- Una pagina da condividere con un link, i cui testi il direttivo cambia dall'editor senza toccare il codice.
- IBAN sempre giusto e uguale a quello della quota.
- Niente online finché il direttivo non accende l'interruttore (deve prima decidere come rilasciare le ricevute).

**Non-Goals:**
- Pagamenti online, ricevute generate dal sito, registro delle donazioni, comunicazione all'Agenzia delle Entrate.
- Voce nel menu principale (da telefono è già piena).

## Decisions

- **Pagina di base `sostienici`** in `PAGINE_BASE` (non eliminabile, contenuto di partenza nel codice) invece di una
  pagina nuova creata dall'editor: così parte con testi fiscali corretti e "Torna al contenuto originale" li rimette.
  Servita da `/:indirizzo` come la guida, quindi nessuna rotta React nuova e nessun peso in più sul primo caricamento.
- **Interruttore `donazioni`, predefinito spento**, nel registro `src/shared/funzioni.ts`. Spento: `/api/pagine/sostienici`
  404 (Worker e server finto dell'anteprima), meta 404, fuori dalla mappa del sito, niente link nel piè di pagina.
  L'editor del direttivo la mostra comunque, così si può preparare prima di accendere.
- **Blocco `donazione`** con soli campi `causale` e `nota`; intestatario e IBAN vengono dal codice. Alternativa
  scartata: IBAN nelle impostazioni del direttivo. Sarebbe un secondo posto da tenere allineato con quota e solleciti e
  un campo che, sbagliato o cambiato da un account rubato, manderebbe i soldi altrove. Se il conto cambia si cambia la
  costante con una PR, insieme alla quota.
- **Pulsante Copia** riusato da `Ricevuta.tsx`, migliorato secondo la guida: messaggio in una zona `role="status"`
  fuori dal pulsante, messaggio anche quando la copia non riesce, ritorno all'etichetta dopo 2 secondi, pulsante mai
  disabilitato. L'IBAN si mostra a gruppi di 4 per leggerlo e si copia senza spazi.
- **Link nel piè di pagina** "Sostienici" accanto a Privacy e Statuto, solo con l'interruttore acceso.

Guide web moderne lette: `ui-components/copy-button` (pulsante Copia, stato annunciato, niente disabilitazione),
guida generale `accessibility` e `html`. Invoker Commands non si usano: in React il clic diretto è equivalente e
funziona anche sugli iPhone non aggiornati.

Piano gratuito Cloudflare: nessun impatto (una pagina in più nella tabella `pagine`, una riga in `impostazioni`).
Nessuna modifica allo schema del database, quindi nessuna migrazione.

## Risks / Trade-offs

- [Affermazione fiscale sbagliata] → testo di partenza limitato a quanto verificato, condizioni esplicite, "nei limiti di
  legge"; l'interruttore parte spento e Matteo conferma iscrizione RUNTS e testi prima di accenderlo.
- [Il direttivo cambia il testo e scrive qualcosa di inesatto] → è un testo come gli altri dell'editor, con storico e
  ripristino; la nota nel README lo ricorda.
- [Obbligo di comunicazione all'Agenzia dal 2027 non chiaro] → fuori da questa change, segnalato a Matteo da verificare
  con il commercialista.
