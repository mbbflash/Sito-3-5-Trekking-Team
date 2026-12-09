## Decisioni

### Dati: due colonne in `iscrizioni`, non una tabella nuova
La coda è fatta di iscrizioni "non ancora valide". Restano nella stessa tabella così valgono già il vincolo
`UNIQUE(evento_id, utente_id)`, la cancellazione a cascata dell'uscita e il controllo sulla doppia email degli ospiti.

- `in_attesa INTEGER NOT NULL DEFAULT 0`: 1 finché la persona è in coda.
- `subentrato TEXT`: data e ora (UTC, `datetime('now')`) del passaggio dalla coda all'iscrizione; `NULL` per chi si è
  iscritto subito.
- Ordine della coda: `creato`, poi `id`. La posizione si calcola, non si salva.

Le query che oggi contano gli iscritti (`iscritti` in `/api/eventi`, controllo dei posti, numeri della comunità,
presenze) aggiungono `AND in_attesa = 0`.

### SQL per i database esistenti
Da eseguire **prima** del deploy del codice, prima sull'anteprima e poi in produzione, con un export del database
prima di quello di produzione (dashboard Cloudflare, D1, Console):

```sql
-- tre-quinti-db-anteprima, poi tre-quinti-db
ALTER TABLE iscrizioni ADD COLUMN in_attesa INTEGER NOT NULL DEFAULT 0;
ALTER TABLE iscrizioni ADD COLUMN subentrato TEXT;
CREATE INDEX IF NOT EXISTS iscrizioni_coda ON iscrizioni(evento_id, in_attesa, creato);
```

Le righe esistenti ricevono `in_attesa = 0`: nessun cambiamento per chi è già iscritto.

### API
- `POST /api/eventi/:id/iscrivi` (socio) e `POST /api/eventi/:id/ospite`: campo facoltativo `attesa: boolean`.
  Se l'uscita è piena e `attesa` è vero si salva la riga con `in_attesa = 1` e si risponde
  `{ ok: true, in_attesa: true, posizione: n }`. Se `attesa` manca la risposta resta "Posti esauriti." come oggi.
  Se ci sono posti, `attesa` è ignorato e l'iscrizione è normale.
- Un socio già in coda che richiama `iscrivi` aggiorna auto, posti auto e note senza perdere la posizione.
- `GET /api/eventi` e `GET /api/eventi/:id`: aggiungono `in_attesa` (numero di persone in coda).
- `GET /api/mie`: aggiunge per ogni riga `in_attesa`, `posizione` (solo se in coda) e `subentrato`.
- Direttivo: l'elenco iscritti aggiunge `in_attesa`, `posizione`, `subentrato`; il CSV aggiunge la colonna `Stato`.

### Subentro
Una funzione unica `promuoviDaCoda(db, eventoId)` in `src/worker/` riempie i posti liberi con i primi della coda:

```sql
UPDATE iscrizioni SET in_attesa = 0, subentrato = datetime('now')
WHERE id IN (SELECT id FROM iscrizioni WHERE evento_id = ?1 AND in_attesa = 1
             ORDER BY creato, id LIMIT max(0, ?2 - (SELECT COUNT(*) FROM iscrizioni
                                                    WHERE evento_id = ?1 AND in_attesa = 0)))
```

con `?2` = posti dell'uscita. Un solo statement: D1 esegue le scritture una alla volta, quindi due annullamenti
contemporanei non promuovono più persone dei posti liberi. Si chiama dopo:
- annullamento del socio (`DELETE /api/eventi/:id/iscrivi`) di un'iscrizione valida;
- eliminazione di un'iscrizione da parte del direttivo;
- modifica dell'uscita che aumenta i posti o li toglie (`posti` vuoto = senza limite: tutta la coda subentra).

Non si promuove per uscite già passate. Dopo la scadenza delle iscrizioni il subentro continua fino al giorno
dell'uscita: il posto era già stato chiesto in tempo.

### Interfaccia
- Nuovo frontend (React) e sito attuale (`src/pagina.html`, copiato in `anteprima/index.html`): stesse etichette.
  "Completa, 3 in lista d'attesa"; pulsante "Mettiti in lista d'attesa"; in "Le mie uscite" l'etichetta
  "In lista d'attesa, posizione 2" oppure "Posto confermato dalla lista d'attesa" (colore `--accento`, come le altre
  etichette informative di DESIGN.md).
- Ospite: dopo l'invio vede "Sei in lista d'attesa (posizione n). Se si libera un posto il direttivo ti contatta."
- Area soci offline (IndexedDB `tq-soci`): i nuovi campi di `/api/mie` si salvano come gli altri, niente di nuovo da
  gestire.

## Alternative scartate
- **Email automatica al subentro**: richiederebbe un servizio di invio (Cloudflare Email Routing invia solo a
  indirizzi verificati, gli altri servizi hanno costi o chiavi). Rimandata, eventualmente con le notifiche push.
- **Conferma del subentro entro un tempo limite**: più giusta ma più complessa da spiegare e da gestire; il gruppo
  è piccolo e chi non può più venire annulla come oggi.
