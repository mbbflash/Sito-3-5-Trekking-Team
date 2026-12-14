# Proposal

## Why

Gli account del direttivo vedono i dati di tutti i soci, ma oggi una sessione dura 30 giorni dall'accesso, anche se
il telefono resta inutilizzato in un cassetto, e nessuno può vedere o chiudere le sessioni aperte su altri
dispositivi. Matteo (14 dicembre 2026) ha scelto la proposta 16 del documento delle proposte, con due decisioni:
per il direttivo **la password resta ammessa ma si consiglia Google**, con un avviso a chi entra con la password,
e **una password più lunga obbligatoria** per chi è nel direttivo.

## What Changes

- **Scadenza per inattività**: una sessione si rinnova usandola. Per i soci scade dopo 30 giorni senza uso; per il
  direttivo dopo 7 giorni senza uso e comunque 30 giorni dopo l'accesso.
- **Dispositivi collegati nel Profilo**: elenco delle sessioni aperte (dispositivo, modo di accesso, ultimo uso,
  "questo dispositivo"), con "Esci" sulla singola sessione ed "Esci da tutti gli altri dispositivi".
- **Password di almeno 14 caratteri per il direttivo** (10 per i soci, come oggi): vale quando la password si sceglie
  o si cambia, nel primo avvio e nel primo accesso da invito. Chi è nel direttivo ed entra con una password più corta
  entra lo stesso ma deve sceglierne subito una nuova, come con la password temporanea.
- **Avviso Google per il direttivo**: chi è nel direttivo ed è entrato con la password vede nell'area un avviso che
  invita a collegare Google (o a usarlo, se è già collegato), così vale la verifica in due passaggi dell'account
  Google. Solo se l'accesso con Google è configurato sul sito.
- **CSP completata** con `base-uri 'self'`, `form-action 'self'`, `object-src 'none'` e `frame-ancestors 'none'`.

Resta fuori:
- l'accesso solo con Google per il direttivo (scartato da Matteo per ora) e le passkey;
- il controllo che la verifica in due passaggi sia attiva sugli account Google (si imposta in Google, non dal sito);
- un interruttore per spegnere queste regole: sono protezioni essenziali e restano sempre attive.

## Impact

- **Sicurezza**: zona sensibile "login, sessioni, ruoli" e "intestazioni di sicurezza", previste da questa change.
  Nessuna sessione esistente viene chiusa al rilascio: le colonne nuove partono vuote e si riempiono al primo uso.
- **Database**: quattro colonne nuove in `sessioni` (`creata`, `ultimo_uso`, `dispositivo`, `metodo`), migrazione
  `0017_sessioni_attivita.sql`.
- **Dati personali**: il sito salva per ogni sessione un'etichetta del dispositivo ricavata dal browser (per esempio
  "Chrome su Android"), non l'intestazione completa né l'indirizzo IP; sparisce con la sessione. Riga
  nell'informativa.
- **Costi**: al massimo una scrittura in D1 all'ora per sessione usata; resta nel piano gratuito.

## Capabilities

### Modified Capabilities
- `autenticazione`: scadenza per inattività, dispositivi collegati, password del direttivo, avviso Google.
- `piattaforma-sicurezza`: CSP completata.
- `privacy`: etichetta del dispositivo nell'informativa.
