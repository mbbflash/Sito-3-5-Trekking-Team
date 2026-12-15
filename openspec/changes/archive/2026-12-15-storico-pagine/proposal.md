# Proposal

## Why

Terza tappa dell'area di modifica del sito chiesta da Matteo il 13 dicembre 2026 (dopo `uscite-guidate` e
`pagine-modificabili`). Con più persone del direttivo che modificano le pagine servono due reti di sicurezza:
poter tornare indietro dopo una pubblicazione sbagliata e non pestarsi i piedi quando si lavora insieme. Google
Sites ha la cronologia delle versioni ma non dice chi sta lavorando su quale pagina; noi facciamo entrambe le cose,
in modo semplice.

## What Changes

- **Storico delle versioni**: ogni pubblicazione di una pagina del sito o di una pagina di uscita salva una versione
  con chi, quando e una nota facoltativa ("Aggiornato il direttivo dopo l'assemblea").
- **Pannello Storico** nell'editor: elenco delle versioni, anteprima di una versione, confronto con quella
  pubblicata (blocchi aggiunti in verde, tolti in rosso, cambiati in giallo, con il testo prima e dopo).
- **Ripristina**: copia una versione vecchia nella bozza; poi si controlla e si preme *Pubblica* come sempre. Il
  ripristino non pubblica da solo e non cancella le versioni successive.
- **Chi sta modificando**: aprendo una pagina che un altro membro del direttivo ha modificato negli ultimi 5 minuti,
  compare "Mattia sta modificando questa pagina (2 minuti fa)". Si può continuare lo stesso: l'avviso evita di
  sovrascriversi, il controllo della versione della tappa 2 resta come garanzia.
- **Registro**: anche il ripristino finisce nel registro del direttivo.
- **Permessi**: restano solo per il ruolo `direttivo` (scelta di Matteo): nessun ruolo nuovo di "redattore".

## Capabilities

### New Capabilities
<!-- nessuna -->

### Modified Capabilities
- `pagine-sito`: storico, confronto, ripristino e avviso di modifica in corso, anche per le pagine delle uscite.

## Cosa resta fuori

- Modifica in contemporanea "dal vivo" (cursori degli altri, come Google Docs): troppo complessa per il beneficio.
- Ruoli diversi dal direttivo che possano modificare (per esempio i volontari sulle pagine delle loro uscite):
  si può proporre in futuro con una change apposta.
- Storico dei dati dell'uscita (data, posti, ritrovo): c'è già il registro del direttivo per le modifiche importanti.
- Versioni delle bozze salvate in automatico: si conservano solo le versioni pubblicate.

## Impact

- **Database**: tabella `versioni_pagine` e colonne `in_modifica_da`, `in_modifica_dal` su `pagine` ed `eventi`,
  migrazione `NNNN_storico_pagine.sql` (numero successivo).
- **Codice**: rotte in `src/worker/rotte/pagine.ts`, pannello Storico in `EditorBlocchi`, pulizia giornaliera in
  `src/worker/index.ts`, server finto dell'anteprima.
- **Dati personali (GDPR)**: ogni versione conserva chi l'ha pubblicata (`autore_id`, che diventa vuoto se l'account
  viene cancellato) e il contenuto della pagina, già pubblico. Conservazione: 24 mesi, tenendo sempre le ultime 10
  versioni di ogni pagina; le versioni di un'uscita eliminata si cancellano con l'uscita. Da aggiungere ai tempi di
  conservazione dell'informativa.
- **Sicurezza**: lo storico è leggibile solo dal direttivo; il ripristino passa dalla stessa validazione dei blocchi.
- **Piano gratuito Cloudflare**: una riga di pochi KB a ogni pubblicazione; anche con 1.000 pubblicazioni l'anno
  pochi MB su 5 GB.
