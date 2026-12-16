## Context

D1 esegue ogni istruzione in modo atomico ma non offre transazioni interattive dal Worker: una lettura seguita da una scrittura lascia spazio a un'altra richiesta nel mezzo. Il controllo dei posti stava proprio così (conteggio, poi `INSERT`).

## Goals / Non-Goals

**Goals:** posti mai superati da iscrizioni contemporanee; un ospite non iscritto due volte; presenza passata non cancellabile dal socio; ricevuta del secondo invio non persa.

**Non-Goals:** cambiare la lista d'attesa, i subentri o le email; cambiare l'interfaccia (i messaggi di errore esistono già).

## Decisions

- **Un solo frammento SQL per "uscita piena"** (`PIENO_SQL` in `lista-attesa.ts`): `?6 > 0 AND (SELECT COUNT(*) ... in_attesa = 0 AND disdetto IS NULL) >= ?6`, usato dentro `INSERT ... SELECT ... FROM (SELECT PIENO AS pieno) p WHERE NOT p.pieno OR ?8` e dentro l'`UPDATE` della nuova iscrizione dopo una disdetta. Il valore di `in_attesa` scritto è lo stesso `pieno`, letto con `RETURNING`. Alternativa scartata: un vincolo o un trigger nel database, che richiederebbe una migrazione per un problema risolvibile nella query.
- **Socio già iscritto**: resta `ON CONFLICT(evento_id, utente_id) DO NOTHING`, quindi se due richieste dello stesso socio arrivano insieme ne passa una sola e l'altra riceve "Risulti già iscritto a questa uscita.".
- **Ospite**: `NOT EXISTS` sulla stessa email (senza distinguere maiuscole) nella stessa istruzione dell'`INSERT`.
- **Annullamento**: `DELETE ... WHERE NOT EXISTS (uscita con data < oggi a Roma)`. Il giorno dell'uscita si può ancora annullare, come oggi; dal giorno dopo no.
- **Ricevuta**: `UPDATE richieste SET ricevuta = ? WHERE id = ? AND ricevuta IS NULL`; se non cambia nulla (un altro invio l'ha già scritta) il file appena salvato in R2 si cancella.

## Risks / Trade-offs

- [Un socio che vuole togliersi da un'uscita passata] → deve scrivere al direttivo, che corregge le presenze dal pannello come già fa.
- [Query un po' più lunghe] → il conteggio è sullo stesso indice di prima, una sola volta per richiesta.
