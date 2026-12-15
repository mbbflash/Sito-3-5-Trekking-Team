## Context

Le uscite fatte di un socio si riconoscono con `uscitaFatta()` (`src/worker/uscite-fatte.ts`). L'area soci legge con
`apiSocio` (copia offline) e le azioni richiedono la rete. La pulizia notturna gira dal cron giornaliero in
`src/worker/index.ts`. Il registro delle funzioni attivabili è in `src/shared/funzioni.ts`.

## Decisions

1. **Tabella** `gradimenti (id, evento_id → eventi ON DELETE CASCADE, utente_id → utenti ON DELETE SET NULL, voto 1-5,
   nota, creato, aggiornato)` con `UNIQUE (evento_id, utente_id)`: un voto per socio e uscita, e i voti restano anche
   quando il collegamento al socio sparisce (SQLite permette più righe con `utente_id` nullo).
2. **Finestra**: si può votare dal giorno dopo l'uscita fino a 14 giorni dopo (date in ora italiana), solo per le
   uscite fatte. Un secondo invio nella finestra aggiorna il voto.
3. **Anonimato verso il direttivo**: `GET /api/admin/gradimento` restituisce per uscita media (un decimale), numero
   di voti e le sole note non vuote, ordinate per testo (non per data, così l'ordine non rivela chi ha votato per
   primo). Mai `utente_id` né date dei voti.
4. **Anonimato nel tempo**: la pulizia notturna mette `utente_id = NULL` sui voti delle uscite di più di 30 giorni
   fa. Lo scarico dei propri dati include quindi solo i voti ancora collegati.
5. **"Non ora"** si ricorda nel `localStorage` per uscita (come altre preferenze del dispositivo già descritte
   nell'informativa): nessuna scrittura sul server.
6. **Interruttore** `gradimento` nel registro: spento, `GET /api/mie/gradimento` restituisce un elenco vuoto e
   `POST` risponde 403 con un messaggio chiaro.
7. **Dove si mostra**: in cima alla Bacheca (la prima scheda che il socio apre) e in cima a "I miei eventi"; la
   stessa richiesta, una sola scheda per uscita.

## Risks / Trade-offs

- Con pochi votanti una nota può far capire chi l'ha scritta: l'informativa lo dice e il riquadro del direttivo lo
  ricorda ("anonimi, ma con pochi voti si può intuire chi ha scritto").
- La migrazione deve prendere il primo numero libero al momento del merge: altri thread aggiungono tabelle.
