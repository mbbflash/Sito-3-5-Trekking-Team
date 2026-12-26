# Design

## Da dove nasce il numero

`main` è protetto: ci si arriva solo con una PR e con "Esito CI" verde. Questo decide quasi tutto.

- **Scelta: il numero sta in cima a `CHANGELOG.md`** e ci arriva con una piccola PR preparata da `npm run versione` quando
  qualcuno chiede di pubblicare. Le PR normali non toccano il changelog, quindi non vanno in conflitto tra loro. Il
  testo si rilegge prima che vada online e changelog e README su `main` sono già giusti al momento della pubblicazione.
- **Numero calcolato dal workflow e changelog scritto dopo**: scartato. Il workflow non può scrivere su `main`; servirebbe
  un'eccezione alla protezione o un token in più, solo per un file di testo.
- **Numero alzato in ogni PR**, in `package.json` o nel changelog: scartato. Due PR aperte insieme prenderebbero lo stesso
  numero e andrebbero in conflitto a ogni merge.
- **Un file di nota per ogni PR** (come Changesets): scartato. È un passo in più in ogni PR, facile da dimenticare, e la
  raccolta richiede comunque una PR finale.

Il costo è una PR in più a ogni pubblicazione. Essendo di soli documenti la sua CI è breve, ma il workflow non trova i
test di quella PR e rifà `npm run check`: la pubblicazione passa da uno a circa tre minuti.

## Difficile da sbagliare

Il workflow esegue `npm run versione -- pubblica` appena installato Node, prima di dipendenze, database e deploy. Usa
solo git e i file della repo. Si ferma se:

- la versione in cima al changelog è già uscita e da allora sono arrivate PR con codice;
- una PR con codice uscirebbe senza essere nel changelog (per esempio unita dopo la PR della versione);
- il numero non è quello che segue al precedente, con una novità senza il secondo numero alzato o il contrario;
- la tabella del README non coincide con il changelog;
- manca la release della versione prima, quindi non si sa da dove ripartire.

Contano come codice i file fuori da `*.md`, `docs/` e `openspec/`, la stessa regola della CI. Le PR di soli documenti
non finiscono nel changelog e non richiedono una versione.

Se si ripubblica senza codice nuovo (per esempio dopo aver cambiato un secret) la versione resta la stessa e non nasce
un'altra release. Se il sito è uscito ma la release no, il job diventa rosso e si rilancia solo quello: prima restava un
avviso, ma ora il tag segna quale numero è già stato usato.

## Il comando

`npm run versione` si può rilanciare quante volte serve. La prima volta scrive in cima "Prossima versione" con le PR
sotto "Da ordinare", titolo e autore compresi. Chi prepara la pubblicazione sposta le voci sotto Novità, Correzioni e
miglioramenti o Dietro le quinte, le rende leggibili e scrive una riga di riassunto. Al secondo lancio il comando assegna
numero e data e aggiorna il README. `npm run versione -- grande` alza il primo numero. Gli assistenti AI fanno tutto da
soli quando una persona chiede di pubblicare.

L'autore è il login GitHub nel commento `claude-projects-attribution` della PR, se c'è, altrimenti chi l'ha aperta. Per i
bot si scrive "automatico". I nomi sono link al profilo senza chiocciola, così nessuno riceve notifiche.

## Storia ricostruita

Le 53 pubblicazioni vengono dalle run di `produzione.yml`; la prima, del 9 dicembre, non aveva ancora una release. Le date sono in ora
italiana. Una pubblicazione con almeno una novità alza il secondo numero. I tag vecchi non si toccano (la copia
settimanale del database e lo SBOM li usano) e ogni versione ricostruita dice il nome di allora e il commit. Il commit
serve anche al comando per ripartire dalla 1.18.3, che non ha un tag suo.

## Chi legge la versione

- Piè di pagina del sito (il quiz per ora non la mostra): `VITE_VERSIONE_SITO` e `VITE_DATA_SITO`, come prima.
- SBOM: riceve il numero nuovo; il commit c'è già nel file.
- Copia settimanale del database: parte dal tag dell'ultima release e accettava solo data e codice. Senza una correzione
  si sarebbe fermata alla prima versione nuova: ora accetta i due formati. La release resta segnata come `--latest`.
- App installata: usa l'impronta dei file, non la versione. Il connettore ha una versione sua. Non cambiano.

## Changelog e registro

Restano tutti e due e si citano a vicenda. `REGISTRO.md` è automatico, con ogni PR unita e le righe cambiate. `CHANGELOG.md` racconta cosa è
andato online, versione per versione, per chi non legge il codice.

## Skill e guide

Nessun file dell'interfaccia né del server cambia comportamento, quindi le guide web moderne, le skill Cloudflare e
Impeccable non servono. Nessuna modifica al database.
