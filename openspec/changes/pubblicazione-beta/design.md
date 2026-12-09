## Context

Il Worker di produzione non esiste ancora: non c'è mai stato un deploy. L'anteprima è online sul Worker
`tre-quinti-trekking-anteprima` e viene pubblicata dal workflow `anteprima.yml` con i secret GitHub
`CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`. Il dominio è sulla zona Cloudflare `trequintitrekking.it`, con la
propagazione dei nameserver in corso.

## Goals / Non-Goals

**Goals:** pubblicare su `beta.trequintitrekking.it` senza terminale; ogni pubblicazione parte solo da un'azione
esplicita di Matteo; primo account del direttivo protetto.

**Non-Goals:** spostare la radice del dominio; deploy automatico; ambienti con approvazione (GitHub Environments con
revisori richiedono un piano a pagamento sulle repo private).

## Decisions

### Custom domain nel file di configurazione
`"routes": [{ "pattern": "beta.trequintitrekking.it", "custom_domain": true }]` e `"workers_dev": false` al livello
principale. Con il custom domain Cloudflare crea da solo il record DNS e il certificato. `routes` è una chiave che gli
ambienti ereditano: `env.anteprima` dichiara `"routes": []` per restare solo su `workers.dev`.
Alternativa scartata: aggiungere il dominio a mano dalla dashboard; un deploy successivo da configurazione potrebbe
non conoscerlo e la configurazione non sarebbe più la fonte di verità.

### Workflow manuale con conferma scritta
`workflow_dispatch` con un input `conferma` che deve valere `PUBBLICA`; nessun trigger su push. Passi: controllo della
configurazione (secret presenti, id del database non segnaposto), `npm ci`, `npm run check`, `wrangler d1 execute
tre-quinti-db --remote --file=schema.sql`, `vite build`, `wrangler deploy`, secret `SETUP_CODE` da
`SETUP_CODE_PRODUZIONE` (via stdin, mai nei log). `concurrency` impedisce due pubblicazioni insieme.
Il workflow non esegue mai `seed.sql` sulla produzione.

### Secret subito dopo il deploy
Il secret si imposta con `wrangler secret put` subito dopo `wrangler deploy`, nello stesso job. Il Worker non ha
indirizzo `workers.dev` e il custom domain ha bisogno di qualche minuto per DNS e certificato, quindi nessuno può
arrivare al Primo avvio prima che `SETUP_CODE` sia attivo. Se il secret GitHub manca, il workflow avvisa e finisce
verde: il codice si può aggiungere dalla dashboard (Worker > Settings > Variables and Secrets) prima di aprire il sito.

### Database nuovo, niente ALTER TABLE
`schema.sql` crea tutte le tabelle con le colonne attuali. Gli `ALTER TABLE` delle change precedenti servono solo a
database creati prima di quelle change, quindi non a `tre-quinti-db`. Le colonne aggiunte in futuro andranno scritte
nella change come `ALTER TABLE` ed eseguite prima della pubblicazione, come oggi per l'anteprima.

## Risks / Trade-offs

- [Token con più permessi] Il token deve gestire la zona del dominio → solo Workers Routes e DNS su
  `trequintitrekking.it`, con scadenza; chi ha accesso in scrittura alla repo resta una persona fidata.
- [Pubblicazione per errore] Chiunque con accesso in scrittura può lanciare il workflow → serve scrivere `PUBBLICA`
  e ogni esecuzione resta nello storico di Actions con autore e commit.
- [Propagazione DNS] Finché la zona non è attiva il custom domain non si crea → il workflow fallisce con il messaggio di
  Cloudflare; si rilancia a zona attiva.

## Migration Plan

1. Matteo crea dalla dashboard il database D1 `tre-quinti-db` e il bucket R2 `tre-quinti-foto` e passa l'id del
   database, che si incolla in `wrangler.jsonc` con una PR.
2. Matteo aggiorna il token Cloudflare con i permessi di zona e aggiunge il secret GitHub `SETUP_CODE_PRODUZIONE`.
3. A zona attiva, Matteo lancia **Pubblica in produzione**, apre `https://beta.trequintitrekking.it/nuovo/area`,
   Primo avvio, e crea il suo account con il codice.
4. Rollback: dalla dashboard, Worker > Deployments, si torna alla versione precedente; per spegnere la beta si toglie
   il custom domain.

## Open Questions

Nessuna.
