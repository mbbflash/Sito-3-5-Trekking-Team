# Proposal

## Why

Oggi l'unico modo di entrare nell'area soci è una password che il direttivo genera e manda a mano, e ogni password dimenticata richiede un intervento del direttivo. Molti soci hanno già un account Google: permettere "Continua con Google" toglie al direttivo gran parte del lavoro sulle credenziali e sposta sicurezza, verifica in due passaggi e recupero dell'account su Google, senza costi. La password resta per chi non vuole o non può usare Google.

## What Changes

- Pulsante **"Continua con Google"** nel login dell'area soci, accanto a email e password.
- **Stesso account con due metodi**: un socio può avere password, Google o entrambi e accede sempre alla stessa utenza.
- **Collegamento automatico** solo quando Google conferma che l'email è verificata e coincide con quella di un socio esistente.
- **Collegamento manuale** dal Profilo ("Collega Google") per chi usa su Google un'email diversa da quella registrata; **scollegamento** sempre possibile se resta almeno un metodo di accesso.
- **Adesione con Google**: chi non è socio può avviare la richiesta di adesione con Google, che precompila nome ed email. **L'approvazione del direttivo dopo il pagamento della quota resta obbligatoria**; all'approvazione l'account Google è già collegato e non serve una password temporanea.
- **Pannello direttivo**: per ogni socio si vedono i metodi di accesso attivi e si può rimuovere un collegamento Google.
- Un socio entrato solo con Google può impostare una password dal Profilo.

Resta fuori da questo cambiamento:
- altri provider (Apple, Microsoft, Facebook) e passkey, per cui il modello dati resta però predisposto;
- recupero della password via email in autonomia (richiede un servizio di invio email, change separata);
- gestione avanzata dei ruoli;
- qualsiasi modifica a chi può diventare socio: Google identifica la persona, non la rende socia.

Impatto su dati personali e sicurezza:
- Si salva per ogni collegamento l'identificativo Google (`sub`) e l'email comunicata da Google; nessun token di Google viene conservato dopo il login.
- Google diventa un fornitore di autenticazione: va aggiornata l'informativa privacy prima del rilascio.
- Il flusso usa OpenID Connect con `state`, `nonce` e PKCE contro furti di sessione e attacchi CSRF; le email non verificate non vengono mai usate per collegare account.
- Il progetto Google Cloud e il client OAuth vanno intestati all'associazione, non a una persona.

## Capabilities

### New Capabilities

Nessuna: i nuovi comportamenti appartengono alle capability esistenti.

### Modified Capabilities
- `autenticazione`: accesso con Google, collegamento automatico e manuale, scollegamento, account senza password.
- `adesione-soci`: richiesta di adesione avviata con Google e approvazione senza password temporanea per chi ha Google collegato.
- `area-soci`: il Profilo mostra e gestisce i metodi di accesso.
- `gestione-direttivo`: il direttivo vede e può rimuovere i metodi di accesso dei soci.

## Impact

- **Dipendenza da change precedente**: va implementata sul backend Hono, quindi dopo la fase 1 della change `migrazione-stack` (le rotte di autenticazione portate e coperte da test). Le schermate si fanno sul frontend attivo in quel momento.
- **API nuove**: `GET /api/auth/google` (avvio), `GET /api/auth/google/callback`, `DELETE /api/collegamenti/google`, `DELETE /api/admin/soci/:id/collegamenti/google`; `/api/me` e `/api/admin/soci` aggiungono i metodi di accesso.
- **Database**: nuova tabella `accessi_esterni`, nuove colonne `utenti.ha_password` e `richieste.google_sub`; migrazione SQL nel design.
- **Configurazione**: variabile `GOOGLE_CLIENT_ID` e secret `GOOGLE_CLIENT_SECRET`; URI di reindirizzamento registrato su Google Cloud per il dominio di produzione e per `localhost`.
- **Piano gratuito Cloudflare**: invariato (due richieste in più per login). Google OAuth è gratuito.
- **Documentazione**: README, `docs/api.md`, `docs/database.md`, LEGGIMI (configurazione Google), informativa privacy.
