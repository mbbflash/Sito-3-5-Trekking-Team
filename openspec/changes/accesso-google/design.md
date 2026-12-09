# Design

## Context

Dopo la fase 1 di `migrazione-stack` le rotte di autenticazione girano in Hono (TypeScript) con test di contratto. Oggi ogni utente ha `hash` e `salt` obbligatori in `utenti` e le sessioni sono token nel cookie `tq_sessione`. Il sito è anche una PWA installabile: il ritorno da Google deve funzionare pure dall'app installata.

## Goals / Non-Goals

**Goals:**
- Login e adesione con Google sicuri (OpenID Connect con PKCE) e senza librerie pesanti nel Worker.
- Modello dati con più metodi di accesso per utente, pronto per altri provider o passkey.

**Non-Goals:**
- Conservare token di Google o usare API di Google oltre all'identità.
- Login con Google One Tap o script di Google nella pagina (cambierebbero la CSP).

## Decisions

**1. Flusso "authorization code" con PKCE, tutto lato server.** `GET /api/auth/google?scopo=login|adesione|collega` genera `state`, `nonce` e `code_verifier`, li salva in un cookie temporaneo firmato (`tq_oauth`, HttpOnly, Secure, SameSite=Lax, 10 minuti, HMAC con il secret `SESSION_SECRET`, o in sua assenza `GOOGLE_CLIENT_SECRET`) e reindirizza a Google con `scope=openid email profile`. Il callback verifica `state`, scambia il codice con `code_verifier` e `GOOGLE_CLIENT_SECRET` e ottiene l'`id_token`. Alternativa scartata: flusso implicito o One Tap nel browser, meno sicuri o con script esterni da ammettere nella CSP.

**2. Verifica dell'`id_token`.** Il token arriva direttamente dall'endpoint di Google su TLS, ma lo si verifica comunque: firma RS256 con le chiavi JWKS di Google (Web Crypto, chiavi in cache per il tempo indicato da Google), `iss` uguale a `https://accounts.google.com`, `aud` uguale al client id, `exp` valida, `nonce` uguale a quello salvato. Si usa una funzione piccola scritta e testata nel progetto (o `hono/jwt` se copre RS256 con JWKS), senza SDK Google.

**3. Modello dati.**
```sql
CREATE TABLE IF NOT EXISTS accessi_esterni (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,          -- 'google' (in futuro altri)
  soggetto TEXT NOT NULL,          -- claim "sub" di Google, stabile
  email TEXT,                      -- email comunicata da Google, solo per mostrarla
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(provider, soggetto),
  UNIQUE(utente_id, provider)
);
```
In `utenti` si aggiunge `ha_password INTEGER NOT NULL DEFAULT 1`. Per i soci solo Google si salva comunque un hash di una password casuale da 32 byte mai comunicata, così `hash` resta `NOT NULL` senza ricreare la tabella, e `ha_password = 0` fa fallire il login con password. In `richieste` si aggiungono `google_sub` ed `google_email`. Si collega per `sub`, mai per email (l'email su Google può cambiare).

**Migrazione per il database esistente:**
```sql
CREATE TABLE IF NOT EXISTS accessi_esterni ( ... come sopra ... );
ALTER TABLE utenti ADD COLUMN ha_password INTEGER NOT NULL DEFAULT 1;
ALTER TABLE richieste ADD COLUMN google_sub TEXT;
ALTER TABLE richieste ADD COLUMN google_email TEXT;
```

**4. Esiti del callback.**
- `login`: `sub` collegato e socio attivo → sessione e ritorno a `/area`. Non collegato ma email verificata uguale a un socio attivo → collegamento e sessione. Richiesta di adesione in attesa con quel `sub` → messaggio "in attesa". Altrimenti → modulo di adesione precompilato.
- `adesione`: dati in un cookie firmato di breve durata (`tq_google_adesione`, 15 minuti) letto dal modulo; `POST /api/richiesta` lo verifica e salva `google_sub`.
- `collega`: richiede sessione valida; rifiuta se il `sub` è già di un altro socio. Ogni accesso o collegamento con Google lascia un cookie firmato `tq_google_recente` di 10 minuti con l'id del socio, che consente "Imposta una password" senza toccare la tabella delle sessioni.
Ogni esito torna al sito con un codice nell'URL (`/area?accesso=non-socio` ecc.), mai con dati personali nell'URL.

**5. PWA installata.** Il flusso è una navigazione completa (niente popup), così funziona anche dall'app installata. Su iPhone il ritorno può aprirsi in Safari invece che nell'app: si verifica nei test manuali e, se succede, si mostra in Safari un messaggio "Accesso eseguito, torna all'app" e la sessione si ottiene riaprendo l'app (il cookie è condiviso dalla stessa origine nelle versioni recenti di iOS). Se non lo fosse, resta il login con password.

**6. Interfaccia.** Pulsante "Continua con Google" disegnato nel sito secondo le linee guida di marca di Google (logo "G" ufficiale in SVG locale), nessuno script esterno, CSP invariata.

## Risks / Trade-offs

- [Email Google verificata ma persona diversa (email riciclata)] → il collegamento automatico avviene solo per email verificate ed è comunque visibile nel Profilo e nel pannello; il direttivo può rimuoverlo.
- [Account Google del socio compromesso] → il direttivo rimuove il collegamento e chiude le sessioni (spec gestione-direttivo).
- [Configurazione Google Cloud persa se intestata a una persona] → progetto intestato all'account dell'associazione, documentato in LEGGIMI.
- [Comportamento della PWA su iOS] → test manuale obbligatorio prima del rilascio; fallback password.
- Piano gratuito Cloudflare: invariato. D1: una tabella piccola in più.

## Migration Plan

1. Creare progetto e client OAuth su Google Cloud (account dell'associazione), URI di reindirizzamento `https://<dominio>/api/auth/google/callback` e `http://localhost:5173/api/auth/google/callback`.
2. Secret del Worker `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` dalla dashboard (anche l'id come secret, così una pubblicazione con wrangler non lo cancella). `SESSION_SECRET` è facoltativo: se manca i cookie temporanei si firmano con `GOOGLE_CLIENT_SECRET`, che è già segreto, così chi gestisce il sito senza terminale non deve generare un'altra chiave.
3. Eseguire la migrazione SQL sul database remoto dopo un backup.
4. Deploy; il pulsante compare solo se `GOOGLE_CLIENT_ID` è configurato, così il rilascio è reversibile togliendo la variabile.

## Open Questions

- Dominio definitivo per l'URI di reindirizzamento (dipende dallo spostamento di trequintitrekking.it); non cambia il design.
