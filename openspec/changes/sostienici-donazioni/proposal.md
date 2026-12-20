# Proposal

## Why

Il sito non dice a nessuno che si può sostenere l'associazione con una donazione. Il direttivo vuole una parte del
sito con l'IBAN, la causale da usare e l'indicazione che le donazioni sono deducibili o detraibili. Tre Quinti
Trekking è una APS iscritta al RUNTS, quindi le erogazioni liberali in denaro fatte con un pagamento tracciabile danno
diritto ai benefici dell'art. 83 del D.Lgs. 117/2017 (detrazione IRPEF del 30% fino a 30.000 € l'anno, oppure deduzione
nel limite del 10% del reddito complessivo dichiarato). È un'affermazione fiscale: il testo deve dire solo ciò che è
vero e ricordare le condizioni (niente contanti, la quota associativa non è una donazione).

## What Changes

- Nuova pagina di base `/sostienici` ("Sostienici"), a blocchi e modificabile dall'editor come Associazione o FAQ,
  con un contenuto di partenza che spiega come donare, le agevolazioni fiscali e le loro condizioni, e come chiedere
  la ricevuta.
- Nuovo blocco del sito `donazione`: riquadro con intestatario, IBAN con pulsante "Copia IBAN" e causale con
  pulsante "Copia causale". L'IBAN non si scrive nell'editor: è lo stesso della quota (`IBAN` in
  `src/shared/solleciti.ts`), così un errore di battitura o un account compromesso non possono cambiarlo da una pagina.
  La causale e una nota breve si modificano dall'editor.
- Nuovo interruttore "Donazioni" in "Funzioni del sito" (chiave `donazioni`), **spento di partenza**: finché è spento
  la pagina risponde "Pagina non trovata", non compare nella mappa del sito e il piè di pagina non ha il link.
- Acceso, il piè di pagina mostra il link "Sostienici" accanto a Privacy e Statuto e la pagina Associazione un
  invito "Sostieni l'associazione" in fondo (scelta di Matteo: pagina propria con link).

Restano fuori: pagamenti online per le donazioni (PayPal, carte), la ricevuta generata dal sito, il registro delle
donazioni e la comunicazione all'Agenzia delle Entrate; il 5 per mille (da aggiungere solo se l'associazione è
nell'elenco); la voce nel menu principale.

## Capabilities

### New Capabilities
- `donazioni`: pagina Sostienici, blocco con IBAN e causale, interruttore e link nel piè di pagina.

### Modified Capabilities
- `pagine-sito`: la pagina di base `sostienici` e il blocco `donazione` si aggiungono a pagine e blocchi del sito.

## Impact

- Codice: `src/shared/funzioni.ts`, `src/shared/blocchi.ts`, `src/shared/pagine-predefinite.ts`,
  `src/app/componenti/BlocchiSito.tsx` ed editor dei blocchi, `src/app/componenti/Layout.tsx`, `src/worker/rotte/pagine.ts`,
  `src/worker/meta-pagine.ts`, `src/worker/sitemap.ts`, `src/app/anteprima/server.ts`, test API ed e2e.
- Nessuna rotta `/api/admin/` nuova, nessuna modifica allo schema del database (la pagina usa la tabella `pagine`,
  l'interruttore la tabella `impostazioni`), nessuna dipendenza nuova.
- Dati personali (GDPR): la pagina non raccoglie dati. Chi chiede la ricevuta scrive all'email dell'associazione, come
  già oggi. Sicurezza: l'IBAN resta nel codice e non è modificabile dall'editor; i testi passano dalla pulizia dei
  blocchi già esistente.
