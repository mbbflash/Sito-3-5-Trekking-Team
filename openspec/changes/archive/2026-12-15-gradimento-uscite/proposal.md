## Why

Il direttivo sceglie i percorsi da ripetere a sensazione: non ha un modo semplice per sapere com'è andata un'uscita
per chi c'era. Una domanda sola, facoltativa e anonima, dà un'indicazione utile senza pesare sui soci (proposta 20
del documento delle proposte, scelta dal direttivo; note anonime scelte da Matteo il 14 dicembre 2026).

## What Changes

- Nell'area soci (Bacheca e "I miei eventi"), dal giorno dopo l'uscita e per 14 giorni, chi c'era (stessa regola
  delle uscite fatte) trova "Com'è andata?" con un voto da 1 a 5 e una nota facoltativa (massimo 500 caratteri).
  Può cambiare il voto finché la domanda è aperta, oppure chiuderla con "Non ora" (resta chiusa sul dispositivo).
- Nel pannello del direttivo, scheda Statistiche, un riquadro "Gradimento delle uscite": per ogni uscita degli ultimi
  12 mesi con almeno un voto, la media, il numero di voti e le note, **senza nomi**. Nessuna classifica tra soci né
  tra accompagnatori.
- Il sito tiene il collegamento tra voto e socio solo per impedire il doppio voto e per lo scarico dei propri dati:
  30 giorni dopo l'uscita la pulizia notturna lo cancella e restano solo voto e nota anonimi. Se un socio viene
  cancellato i suoi voti restano anonimi.
- Interruttore "Gradimento dopo le uscite" nelle funzioni del sito del direttivo (acceso di partenza): spento, la
  domanda non compare e le rotte del socio rispondono che non è attivo; il riquadro del direttivo resta per i voti già
  dati.
- Una frase nell'informativa privacy.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `iscrizioni-uscite`: domanda di gradimento dopo l'uscita.
- `statistiche-uscite`: gradimento per uscita nel pannello del direttivo.
- `privacy`: gradimento anonimo nell'informativa e collegamento al socio cancellato dopo 30 giorni.

## Impact

- **Schema del database** (zona sensibile, prevista da questa change): tabella nuova `gradimenti` in `schema.sql` e
  migrazione `migrations/00NN_gradimenti.sql` col primo numero libero su `main` al momento del merge.
- Worker: `src/worker/gradimento.ts` (domande aperte, voto, riepilogo, pulizia), rotte `GET /api/mie/gradimento`,
  `POST /api/eventi/:id/gradimento`, `GET /api/admin/gradimento`; voce nello scarico dei propri dati; pulizia
  notturna.
- Frontend: domanda nell'area soci, riquadro nelle Statistiche, server finto dell'anteprima, informativa.
- Nessun cambio a login, permessi, workflow o configurazione Cloudflare. Nessuna dipendenza. Piano gratuito: poche
  righe per uscita.
