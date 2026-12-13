# Design

## Decisioni

### Tabella delle versioni
```sql
CREATE TABLE IF NOT EXISTS versioni_pagine (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT NOT NULL,                   -- 'pagina' | 'uscita'
  rif TEXT NOT NULL,                    -- slug della pagina o id dell'uscita
  titolo TEXT NOT NULL,
  blocchi TEXT NOT NULL,                -- JSON dei blocchi pubblicati
  nota TEXT,                            -- facoltativa, massimo 200 caratteri
  autore_id INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  creato TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS versioni_rif ON versioni_pagine(tipo, rif, creato);
ALTER TABLE pagine ADD COLUMN in_modifica_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL;
ALTER TABLE pagine ADD COLUMN in_modifica_dal TEXT;
ALTER TABLE eventi ADD COLUMN in_modifica_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL;
ALTER TABLE eventi ADD COLUMN in_modifica_dal TEXT;
```
Migrazione `migrations/0005_storico_pagine.sql` con le stesse righe; `schema.sql` aggiornato. La pubblicazione
scrive pagina, versione e registro nello stesso `batch` D1.

Alla prima pubblicazione di una pagina di base si salva prima, come versione 0, il contenuto predefinito del codice
("Contenuto originale del sito"), così si può sempre tornare al punto di partenza.

### API (solo direttivo)
- `GET /api/admin/pagine/:slug/versioni` e `GET /api/admin/eventi/:id/versioni`: elenco senza i blocchi.
- `GET /api/admin/versioni/:id`: blocchi di una versione, per anteprima e confronto.
- `POST /api/admin/versioni/:id/ripristina`: copia i blocchi nella bozza (con il controllo di versione della tappa 2).
- Il salvataggio della bozza aggiorna `in_modifica_da` e `in_modifica_dal`; `GET .../bozza` restituisce anche chi
  sta modificando se l'ultimo salvataggio di un altro è di meno di 5 minuti fa.

### Confronto
Funzione pura in `src/shared/confronto-blocchi.ts`: allinea i blocchi per posizione e tipo (sottosequenza comune più
lunga) e li segna come aggiunti, tolti, spostati o cambiati; per i testi mostra prima e dopo. Usata dal pannello
Storico e dal riepilogo prima di pubblicare (che nella tappa 2 conta solo i blocchi).

### Pulizia
La pulizia giornaliera esistente cancella le versioni più vecchie di 24 mesi tenendo sempre le ultime 10 di ogni
pagina; l'eliminazione di un'uscita o di una pagina nuova cancella le sue versioni.

## Piano gratuito

Righe piccole e rare; una query in più nella pulizia giornaliera.

## Rischi

- **Confronto poco chiaro** con molti blocchi spostati: l'anteprima della versione intera resta sempre disponibile.
