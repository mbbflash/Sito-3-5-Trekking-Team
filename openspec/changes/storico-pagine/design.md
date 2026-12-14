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
CREATE INDEX IF NOT EXISTS versioni_rif ON versioni_pagine(tipo, rif, id);
ALTER TABLE eventi ADD COLUMN in_modifica_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL;
ALTER TABLE eventi ADD COLUMN in_modifica_dal TEXT;
```
Le pagine del sito hanno già `modificata` e `modificata_da` (tappa 2), aggiornati a ogni salvataggio della bozza:
servono anche per l'avviso, quindi le colonne nuove sono solo su `eventi`. L'indice è su `id` (cresce con il tempo)
per elencare le versioni dalla più recente e per la pulizia.

Migrazione `migrations/0008_storico_pagine.sql` con le stesse righe; `schema.sql` aggiornato. La pubblicazione
scrive pagina, versione e registro nello stesso `batch` D1.

Alla prima pubblicazione di una pagina di base si salva prima, come versione 0, il contenuto predefinito del codice
("Contenuto originale del sito"), così si può sempre tornare al punto di partenza.

### API (solo direttivo)
- `GET /api/admin/pagine-sito/:slug/versioni` (stesso prefisso delle altre rotte delle pagine del sito) e `GET /api/admin/eventi/:id/versioni`: elenco senza i blocchi.
- `GET /api/admin/versioni/:id`: blocchi di una versione, per anteprima e confronto.
- `POST /api/admin/versioni/:id/ripristina`: copia i blocchi nella bozza (con il controllo di versione della tappa 2).
- Il salvataggio della bozza aggiorna `in_modifica_da` e `in_modifica_dal` (per le pagine `modificata_da` e `modificata`); `GET .../bozza` restituisce anche chi
  sta modificando se l'ultimo salvataggio di un altro è di meno di 5 minuti fa.

### Confronto
Funzione pura in `src/shared/confronto-blocchi.ts`: allinea i blocchi per posizione e tipo (sottosequenza comune più
lunga) e li segna come aggiunti, tolti, spostati o cambiati; per i testi mostra prima e dopo. Usata dal pannello
Storico e dal riepilogo prima di pubblicare (che nella tappa 2 conta solo i blocchi). Per i testi lunghi l'editor
mostra solo il pezzo cambiato, a parole intere, con un po' di testo intorno.

### Pulizia
La pulizia giornaliera esistente cancella le versioni più vecchie di 24 mesi tenendo sempre le ultime 10 di ogni
pagina; l'eliminazione di un'uscita o di una pagina nuova cancella le sue versioni.

## Piano gratuito

Righe piccole e rare; una query in più nella pulizia giornaliera.

## Rischi

- **Confronto poco chiaro** con molti blocchi spostati: l'anteprima della versione intera resta sempre disponibile.
