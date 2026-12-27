# Avvisi per le chiavi in scadenza

## Why

Le chiavi con cui il sito si pubblica, prepara le anteprime e legge i consumi hanno una scadenza. Quando passa, quella
parte si ferma e oggi nessuno lo dice prima: la data sta solo in un documento privato, da ricordarsi di guardare.

## What Changes

- In Gestione > Impostazioni una riga nuova "Avvisi tecnici" con due elenchi modificabili dal direttivo: le chiavi (nome e data di
  scadenza, mai il valore) e gli indirizzi email che ricevono gli avvisi.
- Gli stessi indirizzi ricevono anche l'avviso degli errori nuovi e il riepilogo settimanale. Finché l'elenco è vuoto tutto va dove va
  oggi: agli indirizzi di `EMAIL_RIEPILOGO`, se c'è, altrimenti alla casella dell'associazione.
- Il sito manda un'email 30 giorni prima della scadenza e una 7 giorni prima, con i nomi delle chiavi, le date e il link alla guida
  per rinnovarle. Dopo il rinnovo basta scrivere la data nuova e il conto riparte.
- Un avviso non parte due volte. Se un giro orario salta o la posta è ferma, parte appena torna possibile.
- Le chiavi che scadono entro 30 giorni si vedono anche nel pannello, con un numero accanto a Gestione e Impostazioni: se la posta
  del sito è ferma, l'avviso c'è lo stesso.
- Interruttore "Avvisi per le chiavi in scadenza" in Funzioni del sito, acceso in partenza. Senza chiavi scritte non parte nulla.

Resta fuori:
- leggere le scadenze da sole da Cloudflare e GitHub: servirebbero altre chiavi con più permessi;
- il rinnovo automatico delle chiavi;
- il promemoria delle presenze da segnare, che continua ad andare a chi è nel direttivo;
- le due voci nel connettore per assistenti AI: la riga si legge e si cambia solo dal pannello.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `gestione-direttivo`: elenco delle chiavi con scadenza, destinatari degli avvisi tecnici e interruttore.
- `menu-direttivo`: riga nuova nella pagina Impostazioni e numero accanto a Gestione e Impostazioni.
- `piattaforma-sicurezza`: email a 30 e a 7 giorni dalla scadenza; destinatari di avviso errori e riepilogo settimanale.

## Impact

- Codice: un file nuovo nel Worker con rotte e invio (la funzione d'invio esce da `errori.ts`), un passo in più in `src/worker/giri.ts`, l'interruttore in
  `src/shared/funzioni.ts`, una card in `src/app/pagine/area/`, il menu in `Area.tsx`, il server finto dell'anteprima, il catalogo del
  connettore (rotte escluse).
- API: `GET` e `PUT /api/admin/avvisi-tecnici`, solo per il direttivo.
- Database: nessuna modifica allo schema, i dati stanno nella tabella `impostazioni`.
- Dati personali (GDPR): gli indirizzi dei destinatari, scritti dal direttivo, stanno solo nel database; li vede solo il
  direttivo. Nessun dato dei soci.
- Sicurezza: si salvano nome e scadenza, e il modulo lo dice chiaramente; i nomi dei secret sono già pubblici nella guida. Date e
  indirizzi veri non vanno nella repo: si scrivono dal pannello dopo la pubblicazione.
- Documenti: README, `docs/email.md`, `docs/api.md`, `docs/database.md`, `docs/architettura.md` e i passi di rinnovo in
  `docs/contributi-e-segreti.md`.
