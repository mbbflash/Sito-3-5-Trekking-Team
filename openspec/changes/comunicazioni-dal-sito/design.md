## Context

Gli avvisi automatici (change `avvisi-email-iscritti`) usano `avvisi_email`: una riga per iscrizione con il solo
riferimento, testo composto all'invio, invio subito dopo la richiesta (15 email, `PER_INVIO`) con `waitUntil` e il
resto al cron orario, limite di 400 in 24 ore insieme alle email di primo accesso, protezione dai doppi invii (la
riga passa a `inviato` prima della chiamata a Gmail). Una comunicazione scritta dal direttivo ha però un testo
libero, che va salvato da qualche parte finché l'ultima email non è partita.

## Goals / Non-Goals

**Goals:** spedire dal sito lo stesso testo che oggi si apre in posta, con un controllo esplicito prima e una
traccia dopo; nessuna logica di invio nuova.

**Non-Goals:** allegati, invii programmati, destinatari diversi da quelli di "Copia email in CCN".

## Decisions

1. **Testo in una tabella, invii nella coda esistente**:
   `comunicazioni(id, evento_id → eventi ON DELETE CASCADE, oggetto, testo, autore_id → utenti ON DELETE SET NULL,
   creato)` e `avvisi_email.comunicazione_id → comunicazioni ON DELETE CASCADE`, con tipo `comunicazione`. Così
   valgono già limite, tentativi, errori, riepilogo "Avvisi email agli iscritti" e pulizia.
2. **Destinatari letti all'invio**: alla richiesta si accoda una riga per iscrizione attiva (non in attesa, non
   disdetta) con email, una sola per indirizzo (la prima iscrizione per `lower(email)`). All'invio si salta chi nel
   frattempo ha disdetto o è passato in lista d'attesa. Nessun indirizzo copiato.
3. **Email com'è scritta**: oggetto e testo del direttivo senza saluto aggiunto (il modello ha già "Ciao a tutti");
   HTML con i paragrafi escapati e la nota automatica di sempre, che dice che rispondendo si scrive a
   trequintitrekking@gmail.com.
4. **Invio più veloce mentre la finestra è aperta**: la rotta di invio accoda e alza il segnale (15 email subito).
   Finché la comunicazione ha email in coda, la finestra chiama ogni 5 secondi `POST .../comunicazioni/continua`,
   che lancia un altro giro da 15 con `waitUntil` (ogni richiesta ha le sue 50 sottorichieste). Chiusa la finestra,
   finisce il cron orario.
5. **Conferma prima, controllo anche nel Worker**: la finestra mostra destinatari, oggetto, testo e tempi (dal
   margine di oggi, letto da `GET /api/admin/eventi/:id/comunicazioni`). Il Worker rifiuta con 409 la stessa
   comunicazione (stessa uscita, oggetto e testo) già inviata negli ultimi 10 minuti e con 400 un testo vuoto o
   un'uscita senza destinatari. Limiti: oggetto 150 caratteri, testo 5000.
6. **Interruttore** `comunicazioni_sito` nel registro `FUNZIONI` (predefinito acceso): il Worker risponde 403 se è
   spento, la finestra nasconde il pulsante.
7. **Storico**: `GET /api/admin/eventi/:id/comunicazioni` restituisce per ogni comunicazione data, oggetto, nome di
   chi l'ha inviata e conteggi per stato; più `configurato` e il margine delle 24 ore.
8. **Pulizia**: le righe di `comunicazioni` con più di 30 giorni si cancellano con la pulizia giornaliera degli
   avvisi (le righe della coda vanno via con loro).

## Migrazione

```sql
CREATE TABLE IF NOT EXISTS comunicazioni (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  evento_id INTEGER NOT NULL REFERENCES eventi(id) ON DELETE CASCADE,
  oggetto TEXT NOT NULL,
  testo TEXT NOT NULL,
  autore_id INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  creato TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS comunicazioni_evento ON comunicazioni (evento_id, creato);
ALTER TABLE avvisi_email ADD COLUMN comunicazione_id INTEGER REFERENCES comunicazioni(id) ON DELETE CASCADE;
```

Nel file con il primo numero libero di `migrations/` al momento del merge; `schema.sql` aggiornato uguale.

## Risks / Trade-offs

- Un'uscita con 40 iscritti a fine giornata può trovare il limite delle 24 ore quasi pieno: la conferma lo dice
  ("12 partono adesso, le altre 28 da domani mattina") e il direttivo può scegliere "Apri in posta".
- Il thread delle email di conferma aggiunge altri tipi alla stessa coda: si tocca la stessa `inviaAvvisi`, conflitti
  da risolvere al merge tenendo entrambi.

Resta nel piano gratuito di Cloudflare: solo D1 e sottorichieste già previste.
