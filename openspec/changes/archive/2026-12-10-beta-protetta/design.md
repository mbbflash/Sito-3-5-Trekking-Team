# Design

## Decisioni

1. **HTTP Basic nel Worker**, non Cloudflare Access: Access richiede Zero Trust e email per ogni persona del direttivo;
   la richiesta di Matteo è una sola coppia nome e password condivisa. Il cookie di sessione del sito resta separato:
   la Basic protegge l'ingresso, il login dei soci continua a funzionare sotto.
2. **Accesa dai secret**: attiva solo se `BETA_UTENTE` e `BETA_PASSWORD` sono entrambi non vuoti. I secret messi dalla
   dashboard restano tra un deploy e l'altro, quindi il workflow di produzione non va modificato.
3. **Confronto**: si calcola SHA-256 di `utente:password` ricevuto e atteso e si confrontano i due digest con
   `crypto.subtle.timingSafeEqual`, così lunghezza e contenuto non trapelano dai tempi.
4. **Risposta 401** con `WWW-Authenticate: Basic realm="Tre Quinti beta", charset="UTF-8"` e `cache-control: no-store`;
   tutte le risposte protette ricevono `x-robots-tag: noindex`.
5. **File statici**: `run_worker_first` con l'elenco `["/*", "!/img/*", "!/fonts/*", "!/manifest.webmanifest"]`.
   Gli indirizzi senza rotta Hono (fuori da `/api/`) vanno a `env.ASSETS.fetch`, così `sw.js` e i bundle di `/nuovo/`
   continuano a essere serviti.
6. **Niente limite ai tentativi** nella Basic: la protezione è temporanea e il login vero ha già il suo limite. Per
   questo la password deve essere lunga (almeno 12 caratteri, scritto in `LEGGIMI.md`).

## Rischi

- Una password corta si indovina per tentativi: documentato, la scelta resta a chi la imposta.
- Chi ha installato l'app durante la beta vedrà la richiesta di credenziali alla prima apertura: atteso.
