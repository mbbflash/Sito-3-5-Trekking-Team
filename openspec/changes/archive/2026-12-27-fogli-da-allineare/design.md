## Context

`index.ts` aveva un middleware su `/api/*` che, dopo una risposta riuscita, chiamava `usciteToccate(metodo,
percorso)`: un'uscita dall'indirizzo, oppure "tutte" per ogni scrittura sotto `/api/admin/(eventi|iscrizioni|soci)`,
`/api/profilo` e `/api/ospite/disdici`. "Tutte" voleva dire `allineaTutte`, fino a 6 fogli a turno, anche per un
cambiamento che non tocca nessun foglio.

## Goals / Non-Goals

**Goals:** riaggiornare esattamente i fogli con un dato cambiato, qualunque sia la strada del cambiamento; non dover
più tenere allineato un elenco di indirizzi.

**Non-Goals:** cambiare il contenuto dei fogli, il limite di 6 uscite per giro, la copia sulla vecchia app.

## Decisions

1. **Trigger SQLite in D1.** Sono la sola cosa che vede ogni scrittura, anche quelle del cron e della
   sincronizzazione del foglio soci. Le condizioni `WHEN OLD.x IS NOT NEW.x` limitano i trigger di modifica alle
   colonne che il foglio mostra (iscrizione: socio, ospite, auto, posti, note, ordine, lista d'attesa, disdetto,
   partenza; socio: nome, cognome, email, telefono, scadenza, quota, zona; uscita: titolo, data, stato, bozza).
   Wrangler e `tests/sql.ts` dividono già le istruzioni tenendo insieme i corpi `BEGIN ... END`.
2. **Coda con chiave sull'uscita.** `INSERT OR IGNORE` su `evento_id`: dieci cambiamenti alla stessa uscita prima
   del giro sono una riga sola, con la data del primo.
3. **Presa atomica.** `DELETE ... RETURNING` toglie le uscite mentre le legge: due richieste insieme non prendono la
   stessa. Se Google non risponde l'errore resta in `fogli_uscite` come prima e il giro orario a turno la riprende.
4. **Finestra.** Dalla coda passano le uscite pubblicate della finestra di 7 giorni e quelle più vecchie che hanno
   già un foglio; le altre (bozze, uscite cancellate, vecchie senza foglio) si buttano.
5. **Un controllo per scrittura.** Il middleware fa una sola query (`DELETE ... RETURNING`) dopo ogni richiesta che
   scrive, solo se i fogli sono configurati: qualche lettura in più su D1, molto meno delle chiamate a Google
   risparmiate.

## Risks / Trade-offs

- I trigger lavorano anche dove i fogli non sono configurati → la coda resta piccola (una riga per uscita) e il giro
  orario la svuota.
- Una colonna nuova nel foglio va aggiunta anche alla condizione del trigger → scritto nel commento della migrazione
  e in `docs/fogli-uscite.md`; il test dei trigger copre le colonne di oggi.
- D1 conta in `meta.changes` anche le righe scritte dai trigger → controllati tutti gli usi di `meta.changes` del
  Worker: l'unico su un'istruzione che fa scattare un trigger era l'importazione dello storico presenze (inserimento in
  `iscrizioni`), che ora conta le righe con `RETURNING id`. Le altre letture di `meta.changes` su `utenti`,
  `iscrizioni` ed `eventi` cambiano colonne che i trigger non guardano.
