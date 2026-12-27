# Design

## Decisioni

**`/sw.js` resta nel Worker.** Su `beta.` e `www.` quell'indirizzo risponde con il service worker che chiude la vecchia app. Anche
`/robots.txt` resta dov'è: viene chiesto di rado e la sua risposta segue le regole dei diversi domini.

**Niente cache di un anno.** I file hanno l'impronta nel nome, quindi una cache lunga sembrerebbe naturale. Nella prova locale
però Cloudflare mette l'intestazione di `_headers` anche sul 404. Un file chiesto nei secondi in cui esce una versione nuova può
non esserci ancora, e il browser ricorderebbe il "non trovato" per un anno. Resta la verifica a ogni uso, che ora non costa
richieste, e chi ha l'app legge i file dal telefono.

**Avviso di sito in costruzione.** Con l'avviso acceso i file di `/assets/` restano leggibili e senza `x-robots-tag`, come già
succede per immagini e caratteri.

**Cosa non si salva.** Solo pagine che senza rete non fanno nulla. Restano salvate l'area soci, il giorno dell'uscita e la scheda
del direttivo con le presenze, che funziona anche senza segnale. Con un file escluso e niente rete compare il messaggio che già
esiste per le pagine non caricate.

## Skill e guide

`workers-best-practices`, documentazione Cloudflare su `run_worker_first` e `_headers`. Guide web moderne: nessuna pertinente, il
codice del service worker non cambia.
