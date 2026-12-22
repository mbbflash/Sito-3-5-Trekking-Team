# Moduli pubblici protetti dai robot

Change `moduli-anti-robot`. Il modulo "Diventa socio" (`POST /api/richiesta`) e l'iscrizione degli ospiti alle
uscite aperte (`POST /api/eventi/:id/ospite`) hanno tre difese:

1. **campo trappola** `sito`, invisibile alle persone: se è pieno il sito risponde "ok" e non salva nulla;
2. **limite per rete**: al massimo 10 richieste di adesione (anche sbagliate) e 20 iscrizioni di ospiti all'ora dallo
   stesso indirizzo IPv4 o dalla stessa rete IPv6 /64, poi risposta 429. I contatori stanno nella tabella
   `tentativi_login` (chiavi `adesione|<rete>` e `ospite|<rete>`) e la pulizia notturna li cancella dopo un'ora;
3. **Cloudflare Turnstile**, il controllo anti-robot gratuito di Cloudflare. Di solito non chiede niente: compare un
   riquadro solo quando Cloudflare ha un dubbio. Il Worker verifica il token dopo aver controllato i campi e prima di
   salvare. Se il servizio di verifica non risponde, l'invio passa e il log del Worker riporta
   "Turnstile non raggiungibile".

Ogni richiesta ha anche una dimensione massima (64 KB, 6 MB con la ricevuta), poi risposta 413, e le email avviate da chi
non ha un account si fermano a 150 al giorno ([email.md](email.md#limiti), change `limiti-moduli-pubblici`).

## Attivare Turnstile (una volta)

Senza i due secret Turnstile è spento e restano le prime due difese (sviluppo locale, test e anteprime delle PR).

1. Dashboard Cloudflare > **Turnstile** > **Add widget**. Nome: `Moduli sito`; hostname: `trequintitrekking.it`
   (si può aggiungere anche il dominio `workers.dev` dell'anteprima, se si vuole provare lì); modalità **Managed**;
   pre-clearance **No**.
2. Copiare **Site Key** e **Secret Key** nei secret del Worker:
   ```bash
   npx wrangler secret put TURNSTILE_SITE_KEY
   npx wrangler secret put TURNSTILE_SECRET_KEY
   ```
   oppure dalla dashboard: Workers e Pages > tre-quinti-trekking > Settings > Variables and Secrets.
3. Aprire il sito in una finestra anonima, iscriversi come ospite a un'uscita di prova e mandare una richiesta di
   adesione finta, poi cancellarle dal pannello del direttivo.

Per spegnerlo basta cancellare uno dei due secret. La Content-Security-Policy permette già
`https://challenges.cloudflare.com` per script e riquadro.

## Cosa vede chi compila

- Il riquadro, se serve, compare sopra il pulsante di invio (nel modulo di adesione all'ultimo passaggio).
- Se preme "Invia" prima che il controllo sia finito, il modulo chiede di riprovare tra qualche secondo.
- Se l'invio non riesce, il controllo riparte da solo, perché ogni token vale una volta sola.
- Con troppi invii dalla stessa rete: "Troppi invii da questa rete. Riprova tra un'ora."
