# Design

## Dati

```sql
CREATE TABLE IF NOT EXISTS doppioni_scartati (
  a INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  b INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  autore_id INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (a, b),
  CHECK (a < b)
);
```

Una riga per coppia di persone, sempre con l'id più piccolo in `a`. In `schema.sql` e nella migrazione
`0003_doppioni_scartati.sql` (il test delle migrazioni controlla che coincidano).

## API (direttivo)

- `GET /api/admin/doppioni-scartati` → `[{ a, b }]`. Se la tabella non esiste ancora risponde `[]`.
- `POST /api/admin/doppioni-scartati` `{ ids: number[] }` (da 2 a 20 id diversi, tutti esistenti) → salva tutte
  le coppie del gruppo con `INSERT OR IGNORE`, autore chi chiama. Errori: "Scegli almeno due righe diverse.",
  "Socio non trovato." (404).
- `DELETE /api/admin/doppioni-scartati` → cancella tutte le coppie ("Mostrale di nuovo").

## Calcolo dei gruppi (frontend, `src/shared/persone.ts`)

`possibiliDoppioni(lista, scartati)` restituisce gruppi `{ motivo: 'nome' | 'telefono', telefono?, righe }`:

1. per ogni riga le chiavi: nome e cognome normalizzati e, se ha almeno 6 cifre, il telefono (come oggi);
2. si raccolgono le righe per chiave, nell'ordine dell'elenco;
3. si scorrono i gruppi: si tolgono le righe già mostrate in un gruppo precedente; se ne restano almeno due e
   non tutte le coppie sono scartate, il gruppo si mostra.

`chiaveCoppia(a, b)` = `"min-max"`, la stessa usata per leggere la risposta del `GET`.

## Interfaccia

Nel riquadro **Possibili doppioni**: per ogni gruppo "Stesso nome e cognome:" oppure "Stesso telefono
(numero):", i nomi con le email, **Unisci** (solo per due righe, come oggi) e **Non è un doppione** /
**Non sono doppioni**. Sotto, se ci sono coppie scartate: "N coppie segnate come non doppioni. Mostrale di
nuovo". Nessuna conferma per lo scarto, perché si annulla con un clic.
