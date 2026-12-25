# Design

## Allegato alla release, non nella repo

Lo SBOM è un file generato di circa 700 KB: nella repo invecchierebbe al primo aggiornamento delle dipendenze e
riempirebbe le PR. Sulla release resta legato alla versione che descrive.

## Dopo la release, nello stesso job

Il job `release` è l'unico che può scrivere nella repo (change `pubblicazione-protetta`) e parte solo a sito pubblicato.
I passi nuovi stanno lì, dopo la creazione della release, con `continue-on-error`.

- **Allegarlo già in `gh release create`**: scartato. Se il caricamento fallisce la release non esce, e la copia
  settimanale del database usa proprio l'ultima release per scegliere il codice da eseguire.
- **Un job a parte**: scartato. Servirebbe un secondo job con il permesso di scrittura, oppure un passaggio di file.

Il job non esegue `npm ci`, quindi accanto al permesso di scrittura non gira codice delle dipendenze: `npm sbom
--package-lock-only` legge soltanto il lockfile. Il token è dato solo al passo che carica il file.

Se un giorno si attivano le release immutabili di GitHub, un file non si può più aggiungere dopo: il passo lascerebbe un
avviso e l'ordine andrebbe rivisto.

## Correzioni all'uscita di `npm sbom`

- `package.json` non ha una versione e senza `npm sbom` si ferma. Lo script lavora su una copia temporanea con una
  versione provvisoria e poi scrive quella pubblicata. La copia serve anche perché le nostre versioni possono avere uno
  zero iniziale (`2026.01.09`), che npm rifiuta.
- npm segna come facoltativo tutto ciò che sta in `devDependencies`, ma le librerie `workbox-*` finiscono nel service
  worker e `tailwindcss` nei fogli di stile. Lo script cerca quali di quei pacchetti sono importati da `src/` e li segna
  come necessari, insieme a ciò da cui dipendono (per esempio `idb`). Niente elenco scritto a mano da ricordarsi di
  aggiornare.
- Il commit pubblicato è indicato come riferimento al codice sorgente.

Prima di scrivere il file lo script controlla che ogni dipendenza del sito sia presente e segnata come necessaria.

Lo SBOM descrive tutto il lockfile, compresi gli strumenti di sviluppo, che restano segnati come facoltativi: chi cerca
solo ciò che è online filtra per `scope: required`.

Piano gratuito di Cloudflare: nessun effetto. Database: nessuna migrazione.
