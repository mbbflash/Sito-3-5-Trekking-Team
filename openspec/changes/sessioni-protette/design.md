## Context

Le sessioni stanno in `sessioni (token, utente_id, scadenza)`, con il token salvato come SHA-256
(`src/worker/lib/sessione.ts`). `utenteCorrente` legge la sessione per ogni richiesta dell'area; `direttivo()` in
`src/worker/comuni.ts` ripete la stessa query per le rotte del modulo d'iscrizione. Il cookie `tq_sessione` dura 30
giorni. Il ruolo è `utenti.ruolo` (`'direttivo'` per il direttivo).

## Decisions

1. **Colonne nuove** in `sessioni`: `creata INTEGER`, `ultimo_uso INTEGER`, `dispositivo TEXT`, `metodo TEXT`
   (ms come `scadenza`). Migrazione per i database esistenti:
   ```sql
   ALTER TABLE sessioni ADD COLUMN creata INTEGER;
   ALTER TABLE sessioni ADD COLUMN ultimo_uso INTEGER;
   ALTER TABLE sessioni ADD COLUMN dispositivo TEXT;
   ALTER TABLE sessioni ADD COLUMN metodo TEXT;
   ```
   Le sessioni già aperte hanno le colonne vuote: valgono fino alla loro `scadenza` e al primo uso ricevono
   `ultimo_uso`; per il limite dei 30 giorni del direttivo `creata` vuota vale come "adesso" (nessuno viene buttato
   fuori al rilascio).
2. **Un solo punto di controllo**: `utenteCorrente` decide se la sessione vale (scadenza, ruolo, inattività, età) e
   `direttivo()` la usa invece della sua query. Regole:
   - socio: valida se `scadenza > adesso`; usandola, `scadenza = adesso + 30 giorni`;
   - direttivo: in più `adesso - ultimo_uso < 7 giorni` e `adesso - creata < 30 giorni`; usandola,
     `scadenza = min(adesso + 7 giorni, creata + 30 giorni)`.
   L'aggiornamento (`ultimo_uso`, `scadenza`) si scrive solo se l'ultimo è di più di un'ora fa: al massimo una
   scrittura all'ora per sessione.
3. **Cookie**: resta di 30 giorni; `/api/me` lo rimanda a ogni apertura dell'app quando la sessione è valida, così la
   scadenza del browser segue quella del server. Decide sempre il server.
4. **Etichetta del dispositivo** ricavata dallo User-Agent con poche regole (browser: Edge, Firefox, Samsung
   Internet, Chrome, Safari; sistema: Android, iPhone, iPad, Windows, Mac, Linux), al massimo 60 caratteri; se non si
   riconosce, "Browser sconosciuto". Non si salvano lo User-Agent né l'IP.
5. **Rotte** (dopo il login, senza ruolo): `GET /api/sessioni` (id = `rowid`, mai il token né l'hash),
   `POST /api/sessioni/:id/esci` (solo sessioni dello stesso utente; per quella corrente si usa "Esci" del menu),
   `POST /api/sessioni/esci-altre`.
6. **Password del direttivo**: `LUNGHEZZA_PASSWORD = { socio: 10, direttivo: 14 }` in `src/shared/`. Si controlla in
   `POST /api/password` (per il ruolo dell'utente), `POST /api/setup` (crea un account del direttivo),
   `POST /api/primo-accesso` (ruolo dell'utente invitato). Al login con la password, se l'utente è del direttivo e la
   password è più corta di 14, si mette `cambio_password = 1`: l'area mostra il cambio obbligatorio con il motivo
   ("per il direttivo servono almeno 14 caratteri"). `/api/me` dice la lunghezza minima dell'utente
   (`utente.password_minima`).
7. **Avviso Google**: `/api/me` aggiunge `sessione: { metodo }`. L'area, per il direttivo con Google configurato e
   sessione `password`, mostra sotto le schede un avviso con il link al Profilo: "Collega Google" se non è collegato,
   altrimenti "La prossima volta entra con Google". Si può chiudere per la sessione del browser
   (`sessionStorage`), non per sempre.
8. **CSP**: si aggiungono `base-uri 'self'; form-action 'self'; object-src 'none'; frame-ancestors 'none'`. Tutti i
   moduli del sito si inviano con JavaScript e l'accesso con Google è un link, quindi `form-action` non blocca nulla.
   `X-Frame-Options: DENY` resta per i browser vecchi.

Resta nel piano gratuito di Cloudflare.

## Risks / Trade-offs

- Chi del direttivo non apre il sito per una settimana deve rientrare: è voluto.
- L'etichetta del dispositivo può sbagliare su browser rari: serve solo a riconoscere la sessione.
- Con il cambio obbligatorio chi del direttivo ha una password corta deve sceglierne una nuova al primo accesso dopo
  il rilascio: va detto al direttivo con la pubblicazione.
