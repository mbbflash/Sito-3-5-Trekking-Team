# Design

**Partenza.** `eventi.partiti` tiene il giorno dell'evento in cui è stato premuto "Partiamo". Vale solo se è uguale alla data
dell'evento, così un evento spostato riapre da solo. La stessa regola vale per chi è già segnato assente il giorno stesso. Il
messaggio è uguale nei due casi, perché le presenze non si mostrano al socio. Il direttivo può sempre togliere o correggere.

**Coda.** `promuoviDaCoda` e `scadiConferme` guardano lo stato dell'evento. Quando torna in programma, `riprendiCoda` ricalcola
il tempo per confermare e fa subentrare chi può. `PIENO_SQL` conta come pieno anche un evento con qualcuno in coda che può
subentrare; un ospite che non ha confermato l'email o un disdetto non bloccano gli altri.

**Diretta.** Il Durable Object ricorda l'impronta della sessione di ogni collegamento e la rilegge dal database prima di
mandare lo stato, al massimo una volta al minuto. Chi non passa viene chiuso con 4003. Se il database non risponde lo stato
non parte. Alternativa scartata: avvisare il Durable Object da ogni punto che chiude un accesso, facile da dimenticare.

**Traccia.** L'editor ricostruisce il file dai punti letti (coordinate con sei decimali, quota con uno) e il Worker rifiuta
un file con altri elementi. I file caricati prima vanno ricaricati dall'editor.

**CSV.** Oltre all'inizio della cella, l'apostrofo si mette dopo una virgola, un punto e virgola, una tabulazione o un a capo
quando segue un segno da formula. Un numero (come un telefono) resta com'è.

Guide web moderne: `security`, `trusted-types` (il GPX si legge con `DOMParser` e la politica che c'è già), `js`, `privacy`.
