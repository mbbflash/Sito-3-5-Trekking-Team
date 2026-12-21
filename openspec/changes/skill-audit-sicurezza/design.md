# Design

## Cosa si copia

Da `skills/security-audit/` del progetto originale, solo un elenco chiuso di file:

- `*.md`, tranne `delegate/omp-audit-reader.md` e la cartella `examples/`;
- `*.cjs`, tranne `*.test.cjs`;
- i due schemi `report-schema.json` e `diff-review/review-schema.json`;
- `LICENSE` dalla radice del progetto.

Fuori: test (servono a chi sviluppa la skill), `examples/` e gli esempi di pipeline (non facciamo la revisione in CI),
`delegate/omp-source*.py` (solo per Oh My Pi), `bench/` e `containers/`. `PROVENIENZA.md` riporta commit, licenza ed
esclusioni.

Alternativa scartata: solo i testi, come per Impeccable. L'audit completo divide i file, unisce le risposte e controlla i
risultati con gli script, quindi senza script resterebbero solo i consigli. A differenza dello script di Impeccable, questi
non scaricano ed eseguono programmi.

## Cosa possono fare gli script

- `deps/scan-deps.cjs` è l'unico che contatta internet (OSV e registri dei pacchetti). Senza `--yes` stampa cosa
  manderebbe e si ferma. Scarica archivi solo da leggere, senza installarli.
- `delegate/run-agents.cjs` avvia altri agenti da riga di comando, anche questo solo con `--yes`. Gli agenti ereditano le
  variabili d'ambiente: per questo la sessione non deve avere segreti di produzione.
- L'autoprova di `run-agents.cjs` apre un server solo su 127.0.0.1 e prova a far scrivere un file nella repo per
  verificare il blocco; se la scrittura riesce lo cancella.
- Gli altri leggono la repo con git e scrivono nella cartella indicata da chi li lancia.

`--yes` si usa solo dopo il sì della persona, chiesto per quella esecuzione.

## Dove vanno i risultati

La cartella di uscita (`OUT`) è sempre fuori dalla repo: una cartella temporanea per la revisione di una PR, una
cartella privata concordata con chi cura la repo per un audit completo. Prima di partire la skill si copia in `OUT` e si
lancia da lì, come chiedono le sue istruzioni.

La skill cercherebbe `THREAT-MODEL.md` e `.security-audit/context.md` nella repo. Direbbero a chiunque cosa temiamo e
cosa abbiamo scelto di non correggere, quindi da noi stanno fuori. L'audit completo li riceve con `--threat-model` e
`--org-context`. La revisione di una PR invece ignora senza errore un modello di minaccia fuori dalla repo (provato):
lì si usa solo `--org-context`, che accetta un percorso esterno.

Gli script cercano il modello di minaccia per nome e troverebbero la guida `THREAT-MODEL.md` della skill (provato). La
sezione del progetto dà quindi sempre `--threat-model nessuno` per una PR e `--no-threat-model` per l'audit, quando non
c'è un modello esterno.

In `.gitignore`: `.security-audit/`, `THREAT-MODEL.md`, `FINAL-REPORT.md`, `review-packet.md`, `review-output.txt`,
`review-comment.md`, `review-result.json`, `baseline.json` e `*.sarif`.

## Audit completo sulla nostra repo

La repo contiene 7 collegamenti simbolici (le skill di OpenSpec) e lo script si ferma finché la persona non sceglie. Si
propone `--skip-symlinks`: i file veri stanno in `.agents/`. Le cartelle `.claude/` e `.agents/` si escludono con
`--exclude`, perché contengono le skill e non il sito.

## Revisione di una PR

Passi di `DIFF-REVIEW.md` con `OUT` temporanea: pacchetto, lettura, controllo del risultato. Nel template della PR si
scrive solo se è stata fatta. Un difetto introdotto dalla PR si corregge prima del merge. Una falla già presente in `main`
si riferisce solo alla persona, e la correzione si descrive in modo generico.

## Aggiornamento mensile

Il progetto originale non ha tag. In `versioni.json` la versione è la data del commit (`2026.12.17`) con accanto
`commit`. Lo script guarda i commit di `main` che toccano `skills/security-audit/`, scarta quelli con meno di 3 giorni e
quelli in `"salta"`, e prende il più recente. Così funzionano il confronto e la quarantena già presenti.

L'elenco chiuso dei file vale anche qui: un tipo di file nuovo ferma il workflow. La PR elenca gli script cambiati e dice
sempre che il merge lo decide chi cura la repo. Il codice della skill non viene mai eseguito dal workflow.
