# Proposal

## Why

I log del Worker sono attivi, ma gli errori che capitano nel browser dei soci non arrivano da nessuna parte, e un
problema come una chiave Google scaduta o un invio di email che non parte si scopre solo quando qualcuno se ne
lamenta. Matteo (14 dicembre 2026) ha scelto la proposta 15 del documento delle proposte: errori registrati, un
avviso quando succede qualcosa di nuovo e un riepilogo settimanale per email. Ha anche chiesto che le funzioni non
essenziali abbiano un interruttore del direttivo.

## What Changes

- **Registro degli errori**: gli errori JavaScript del sito nel browser (messaggio e pagina, nessun dato personale)
  arrivano a `POST /api/errori`; gli errori del Worker (le risposte 500) si registrano allo stesso modo. Una riga per
  giorno, origine, messaggio e pagina, con il numero di volte. Tenuti 90 giorni.
- **Avviso subito**: al giro orario, se nell'ultima ora è comparso un errore mai visto nei 7 giorni prima, parte
  un'email con l'elenco, al massimo una ogni 6 ore.
- **Riepilogo settimanale** il lunedì alle 8 (ora italiana): errori della settimana, email non partite, fogli e
  sincronizzazioni non riusciti, richieste di adesione in attesa, copie del database, consumi di Cloudflare e GitHub
  se configurati, change OpenSpec ancora aperte.
- **Destinatario**: la casella dell'associazione (`EMAIL_RISPONDI_A`, predefinita trequintitrekking@gmail.com),
  oppure gli indirizzi del secret facoltativo `EMAIL_RIEPILOGO`.
- **Due interruttori** nella card "Funzioni del sito" del direttivo: "Registro e avviso degli errori" e
  "Riepilogo settimanale per email", accesi in partenza.

Resta fuori:
- un servizio esterno di raccolta errori (Sentry e simili): costa o manda dati fuori;
- una pagina del direttivo per sfogliare gli errori: per ora bastano le email e il log di Cloudflare;
- i dettagli tecnici completi (stack): restano nel log del Worker.

## Impact

- **Dati personali**: il messaggio d'errore passa da un filtro che toglie indirizzi email, numeri lunghi e la parte
  dopo `?` degli indirizzi; la pagina è il solo percorso. Niente IP salvato (solo nel contatore orario del limite,
  cancellato dopo un'ora). Riga nell'informativa.
- **Sicurezza**: `POST /api/errori` è pubblica: limite di 30 segnalazioni all'ora per indirizzo IP, al massimo 300
  righe nuove al giorno, testi corti.
- **Database**: tabella nuova `errori_sito`, migrazione `0019_errori_sito.sql`.
- **Email**: al massimo un avviso ogni 6 ore e un riepilogo a settimana, dentro il limite di 400 email al giorno
  della casella del sito.
- **Costi**: poche scritture in D1; resta nel piano gratuito di Cloudflare.

## Capabilities

### Modified Capabilities
- `piattaforma-sicurezza`: registro degli errori, avviso e riepilogo.
- `gestione-direttivo`: due interruttori nuovi.
- `privacy`: registro degli errori nell'informativa.
