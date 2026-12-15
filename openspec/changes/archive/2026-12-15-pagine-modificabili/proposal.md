# Proposal

## Why

Seconda tappa dell'area di modifica del sito chiesta da Matteo il 13 dicembre 2026 (prima: `uscite-guidate`,
terza: `storico-pagine`). Oggi i testi di home, Associazione (storia e direttivo), Convenzioni, FAQ e Contatti sono
costanti nel codice (`src/app/dati.ts`, `Home.tsx`, `Statiche.tsx`): per cambiare una virgola, una convenzione o un
membro del direttivo serve uno sviluppatore e una pubblicazione. Il direttivo deve poterli cambiare da solo, dal
telefono o dal computer, vedendo la pagina com'è davvero, e decidere quando le modifiche vanno online.

L'obiettivo dichiarato è fare **meglio di Google Sites** per un gruppo come il nostro:

| Google Sites | Il nostro editor |
|---|---|
| Da telefono si può solo guardare | Si modifica anche dal telefono |
| Temi generici | Blocchi già nello stile Tre Quinti (cartello, segnavia, fasce foto): impossibile "rompere" la grafica |
| Le uscite vanno ricopiate a mano | Blocchi che si aggiornano da soli: prossima uscita, calendario, numeri della comunità |
| Pubblica tutto il sito insieme | Ogni pagina ha la sua bozza e si pubblica quando è pronta |
| Video e mappe di Google dentro la pagina | Niente servizi di terzi che tracciano i visitatori (spec `privacy`): mappe e video con un pulsante-link |
| Nessun controllo prima di pubblicare | Controlli prima di pubblicare: foto senza descrizione, link vuoti, testi di esempio rimasti |

## What Changes

- **Pagine del sito a blocchi**: Home, Associazione, Convenzioni, FAQ e Contatti diventano pagine a blocchi salvate
  nel database. Finché una pagina non viene modificata, il sito mostra il contenuto di oggi (preso dal codice), così
  il passaggio non cambia nulla per i visitatori.
- **Pagine nuove**: il direttivo può creare una pagina (per esempio "Corso base" o "Ciaspolate"), scegliere
  l'indirizzo e se mostrarla nel menu, ed eliminarla. Le pagine di base non si possono eliminare.
- **Scheda "Pagine del sito"** nel pannello direttivo: elenco delle pagine con stato (*Pubblicata*, *Modifiche non
  pubblicate*, *Bozza*), chi l'ha modificata e quando, e il pulsante per aprirle.
- **Editor visuale** (lo stesso per pagine del sito e pagine delle uscite, evoluzione di quello di oggi):
  - si modifica direttamente la pagina com'è, con la grafica vera;
  - pannello **Aggiungi** con le miniature dei blocchi divisi per tipo (Testo, Foto, Sentiero e uscite, Associazione);
  - pannello **Impostazioni del blocco** a lato (da telefono: un foglio che sale dal basso);
  - **Annulla / Ripeti** (anche Ctrl+Z / Ctrl+Y);
  - vista **Telefono / Computer**;
  - **salvataggio automatico** della bozza pochi secondi dopo ogni modifica ("Salvato alle 21:04");
  - **Anteprima**: la pagina come la vedrà il visitatore, con la fascia "Anteprima: non ancora pubblicata";
  - **Pubblica**: riepilogo di cosa cambia e controlli (foto senza descrizione, pulsanti senza link, titoli vuoti,
    testi di esempio); gli avvisi non bloccano, gli errori sì;
  - **Scarta le modifiche**: torna all'ultima versione pubblicata.
- **Bozza separata dalla versione pubblicata** anche per le pagine delle uscite: oggi "Salva" su una pagina visibile
  la cambia subito online; da ora si salva la bozza e i visitatori vedono la versione pubblicata finché non si preme
  *Pubblica*.
- **Blocchi nuovi nello stile del sito**: intestazione con foto, fascia fotografica, punti con icona, testo e foto
  affiancati, persone (direttivo), domande frequenti, convenzioni, contatti, invito "Diventa socio", e blocchi
  automatici (prossima uscita a cartello, uscite successive, ultima escursione, numeri della comunità).
- **Permessi**: modificare e pubblicare le pagine è riservato al ruolo `direttivo`, come il resto del pannello.
- **Registro**: creazione, pubblicazione ed eliminazione di una pagina finiscono nel registro del direttivo.

## Capabilities

### New Capabilities
- `pagine-sito`: pagine del sito a blocchi, modificabili dal direttivo con bozza, anteprima e pubblicazione.

### Modified Capabilities
- `sito-pubblico`: home e pagine informative lette dalle pagine a blocchi, con il contenuto attuale come partenza;
  pagine nuove nel menu.
- `pagine-uscite`: editor comune con annulla, vista telefono, salvataggio automatico, anteprima e bozza separata
  dalla versione pubblicata.

## Cosa resta fuori

- **Privacy e Statuto** restano nel codice: sono testi legali legati alla change `privacy` e allo statuto approvato
  in assemblea; un cambio passa da una change.
- Menu e piè di pagina (dati legali, contatti, social) restano fissi; si possono solo aggiungere al menu le pagine nuove.
- Nessun HTML libero, nessun codice incorporato, nessun video o mappa di altri siti dentro le pagine.
- Storico delle versioni, confronto, ripristino e avviso di modifica in contemporanea: tappa 3 (`storico-pagine`).
  In questa tappa, se due persone pubblicano la stessa pagina, la seconda riceve un avviso invece di sovrascrivere.
- Pulizia delle foto non più usate su R2: non in questa change.
- Area soci, quiz e moduli di adesione e iscrizione non diventano modificabili.

## Impact

- **Database**: tabella nuova `pagine` e colonna `eventi.pagina_bozza`, migrazione `NNNN_pagine_sito.sql` (numero successivo).
- **Codice**: `src/shared/blocchi.ts` (tipi nuovi, validazione), `src/shared/pagine-predefinite.ts` (contenuto di
  oggi come blocchi), `src/app/componenti/Blocchi.tsx`, `src/app/pagine/` (Home e pagine informative lette dai
  blocchi), `src/app/pagine/area/Editor.tsx` (editor comune), nuove rotte `src/worker/rotte/pagine.ts`, server finto
  dell'anteprima. `dati.ts` resta come contenuto di partenza.
- **Dati personali (GDPR)**: il blocco "Persone" mostra nome, ruolo e foto dei membri del direttivo come oggi. Prima
  di caricare foto riconoscibili di persone il direttivo deve avere il loro consenso: l'editor lo ricorda quando si
  carica una foto in un blocco Persone. Nessun dato dei soci nelle pagine.
- **Sicurezza**: tutto il contenuto passa da `pulisciBlocchi` sul server (tipi ammessi, lunghezze, URL sicure, foto
  solo da `/foto/`), il testo è sempre escapato, indirizzi delle pagine nuove controllati e con nomi riservati.
  Nessun cambio a CSP, login o sessioni. Rotte di modifica sotto `/api/admin/` (solo direttivo).
- **Piano gratuito Cloudflare**: una lettura D1 per pagina visitata, con cache di 60 secondi; pagine di pochi KB.
  Ampiamente nei limiti.
