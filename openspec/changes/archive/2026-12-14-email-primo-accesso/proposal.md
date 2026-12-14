# Proposal

## Why

Matteo (12 dicembre 2026) vuole che i soci possano creare da soli il primo accesso all'area soci, con Google o con
una password scelta da loro, partendo da un'email ricevuta dal sito. Oggi il sito non manda email: i soci creati dal
foglio soci non hanno una password utilizzabile e il direttivo deve generare una password temporanea, vederla in
chiaro e mandarla a mano (oppure il socio deve sapere che può entrare con Google se usa la stessa email del foglio).

Matteo ha scelto che l'invio non sia automatico ma parta sempre da un pulsante del direttivo:
- "Invia email primo accesso" sul singolo socio;
- "Invia a tutti i soci in regola mai entrati", per i soci con la quota dell'anno valida che non hanno ancora un
  accesso loro.

## What Changes

- **Email di primo accesso**. Il sito manda un'email con un link personale, valido 7 giorni e usabile una volta sola.
  Il link apre la pagina `/primo-accesso`, dove il socio sceglie "Continua con Google" oppure imposta una password
  (almeno 10 caratteri), ed entra subito nell'area soci. Nessuna password viaggia per email.
- **Pulsante sul singolo socio** in Direttivo > Soci, per i soci attivi "Mai entrato". Un nuovo invio annulla il link
  precedente. L'elenco mostra lo stato dell'ultimo invito (in coda, inviato il…, usato, errore).
- **Pulsante "Invia a tutti i soci in regola mai entrati"**: mostra prima quante email partiranno e chiede conferma.
  Esclude chi ha già un invito valido, per non mandare doppioni con un doppio clic.
- **Limite giornaliero**. Il piano gratuito di Resend permette 100 email al giorno e 3.000 al mese. Il sito ne manda
  al massimo 90 ogni 24 ore (margine per le prove); quelle in più restano in coda e partono da sole con la
  sincronizzazione oraria nei giorni seguenti. Il pannello mostra quante sono in coda.
- **Richieste di adesione approvate**: accanto alla password temporanea e a "Prepara email di benvenuto" compare
  "Invia email primo accesso". Il resto dell'approvazione non cambia.
- **Servizio email: Resend** (API HTTPS chiamata con `fetch`, nessuna dipendenza nuova). Il servizio email di
  Cloudflare scrive a indirizzi qualsiasi solo con il piano Workers a pagamento, quindi è escluso. Senza la chiave
  di Resend i pulsanti spiegano che l'invio email non è configurato e il resto del sito funziona come oggi.
- **Informativa privacy**: Resend tra i fornitori (riceve nome ed email del socio solo per recapitare l'email).
- **Anteprima con dati finti**: i pulsanti simulano l'invio; la pagina `/primo-accesso` si apre con un link di esempio.

Fuori da questa change (si può fare dopo con la stessa base): "Password dimenticata" chiesta dal socio, invio
automatico senza pulsante.

## Decisioni di Matteo (12 dicembre 2026)

- Si implementa subito; la configurazione di Resend si fa dopo.
- **Mittente**: `Tre Quinti Trekking <noreply@trequintitrekking.it>`.
- **Risposte dei soci**: alla casella dell'associazione `trequintitrekking@gmail.com` (predefinita nel codice,
  modificabile con il secret `EMAIL_RISPONDI_A`).
- **Validità del link**: 7 giorni.

## Impact

- Zone sensibili toccate e previste da questa change: **login** (nuovo modo di creare il primo accesso e una
  sessione, nuovo scopo del flusso Google) e **schema del database** (tabella nuova `inviti`). Nessun cambio a
  permessi, durata delle sessioni, controlli sulle password esistenti, CSP, workflow o `wrangler.jsonc`.
- La tabella nuova nasce da `schema.sql` (`CREATE TABLE IF NOT EXISTS`), che il workflow Pubblica in produzione applica
  da solo al database di produzione e il workflow delle anteprime a quello di anteprima dopo il merge: nessun comando
  a mano. Per riferimento, lo schema è:

  ```sql
  CREATE TABLE IF NOT EXISTS inviti (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
    stato TEXT NOT NULL DEFAULT 'in_coda',
    token_hash TEXT UNIQUE,
    origine TEXT NOT NULL,
    richiesto_da INTEGER,
    tentativi INTEGER NOT NULL DEFAULT 0,
    errore TEXT,
    creato TEXT NOT NULL DEFAULT (datetime('now')),
    inviato TEXT,
    scade TEXT,
    usato TEXT
  );
  CREATE INDEX IF NOT EXISTS inviti_stato ON inviti (stato, creato);
  CREATE INDEX IF NOT EXISTS inviti_utente ON inviti (utente_id);
  ```

- Secret nuovi su Cloudflare: `RESEND_API_KEY` (obbligatorio per inviare), `EMAIL_MITTENTE` e `EMAIL_RISPONDI_A`
  (facoltativi). Matteo crea l'account Resend gratuito e verifica il dominio `trequintitrekking.it` (record DNS su
  Cloudflare, sottodominio di invio separato dalla posta attuale).
- Costi: zero nel piano gratuito di Resend; D1 aggiunge poche scritture per invito.

## Capabilities

### Modified Capabilities
- `autenticazione`: primo accesso da un link d'invito, con password o Google.
- `gestione-direttivo`: invio dell'email di primo accesso al singolo socio e a tutti i soci in regola mai entrati.
- `adesione-soci`: il server può inviare l'email di primo accesso; dall'approvazione si può inviarla.
- `privacy`: Resend tra i fornitori; pulizia degli inviti vecchi.
