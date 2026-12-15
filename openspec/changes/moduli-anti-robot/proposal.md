# Proposal

## Why

Con il passaggio a `trequintitrekking.it` il sito è raggiungibile da chiunque, bot compresi. I due moduli pubblici
("Diventa socio" e l'iscrizione degli ospiti alle uscite aperte) hanno solo un campo trappola: una richiesta finta
finisce nelle Richieste del direttivo, nel foglio Google delle iscrizioni e, per le uscite, nel foglio degli
iscritti. Matteo (14 dicembre 2026) ha scelto di proteggerli con Cloudflare Turnstile e con un limite per indirizzo IP
(proposta 11 del documento delle proposte).

## What Changes

- **Turnstile sui due moduli pubblici**: il modulo di adesione (`POST /api/richiesta`) e l'iscrizione degli ospiti
  (`POST /api/eventi/:id/ospite`) mostrano il controllo anti-robot di Cloudflare Turnstile in modalità che compare
  solo quando serve un'interazione; il Worker verifica il token con `siteverify` prima di salvare.
  Si attiva solo con i secret `TURNSTILE_SITE_KEY` e `TURNSTILE_SECRET_KEY`: senza, i moduli funzionano come oggi
  (sviluppo locale, test e anteprime).
- **Limite di invii per indirizzo IP**: al massimo 10 richieste di adesione e 20 iscrizioni di ospiti all'ora dallo
  stesso indirizzo; oltre, risposta 429 con un messaggio chiaro. Usa la tabella `tentativi_login` già esistente.
- **CSP**: `https://challenges.cloudflare.com` in `script-src` e `frame-src`, come chiede la documentazione di
  Turnstile.
- **Informativa privacy**: una riga sulla verifica anti-robot di Cloudflare.
- `docs/punti-aperti.md` e la guida dei secret aggiornati.

Resta fuori:
- il login e il primo accesso, che hanno già il loro limite di tentativi;
- il quiz della serata, che ha le sue regole;
- un limite "distribuito" su molti indirizzi (servirebbe un servizio a pagamento o il WAF).

## Impact

- **Sicurezza**: zona sensibile "limiti agli input" e "intestazioni di sicurezza / CSP", previste da questa change.
  La CSP si allarga a una sola origine di Cloudflare, lo stesso fornitore che già ospita il sito.
- **Dati personali**: Turnstile riceve dal browser segnali tecnici (indirizzo IP, caratteristiche del browser) per
  distinguere persone e bot, senza cookie di profilazione; Cloudflare è già responsabile del trattamento. Il sito
  salva l'indirizzo IP solo dentro la chiave del contatore, cancellata dalla pulizia giornaliera dopo un'ora.
- **Costi**: Turnstile è gratuito (piano Free, verifiche illimitate); una scrittura in D1 in più per invio.
- **Azione manuale** dopo la pubblicazione: Matteo crea il widget Turnstile per `trequintitrekking.it` e imposta i due
  secret. Finché non lo fa, resta attivo solo il limite per IP.

## Capabilities

### Modified Capabilities
- `piattaforma-sicurezza`: CSP con Turnstile, verifica anti-robot e limite per IP sui moduli pubblici.
- `privacy`: verifica anti-robot nell'informativa.
- `autenticazione`: la pulizia notturna dei contatori usa la finestra di un'ora.
