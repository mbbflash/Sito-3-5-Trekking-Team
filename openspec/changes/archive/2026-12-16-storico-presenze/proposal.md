## Why

Riepilogo e traguardi di "I miei eventi" contano solo le iscrizioni fatte sul nuovo sito, quindi oggi sono a zero per
tutti. Le presenze degli ultimi due anni esistono già: il direttivo le tiene in un foglio Google di calcolo (una scheda
per anno con socio, data, nome dell'escursione, ore, km e dislivello). Importarle una volta sola dà a ogni socio il suo
storico e rende utili anche il curriculum del direttivo e le statistiche.

## What Changes

- Nel pannello del direttivo, scheda Foglio soci, un riquadro "Importa lo storico delle presenze": si incolla il link
  del foglio (condiviso con l'account di servizio del sito) e si preme Anteprima.
- Il sito legge le schede che hanno le colonne Socio, Data e NomeEscursione (più Km e Dislivello se ci sono) e prepara
  un'anteprima, senza salvare nulla:
  - le uscite di più giorni (giorni consecutivi con lo stesso titolo, per esempio "(Day 1)" e "(Day 2)") diventano
    una sola escursione con la data del primo giorno e km e dislivello sommati (scelta del direttivo);
  - ogni escursione viene abbinata all'evento del sito nella stessa data con almeno una parola del titolo in comune
    (quelli dell'archivio del vecchio sito compresi); se non c'è, verrà creato un evento passato nell'archivio con nome,
    data, km e dislivello del foglio. Se quel giorno c'è un evento con un titolo del tutto diverso l'anteprima lo
    segnala;
  - ogni nome viene abbinato a un socio del sito con lo stesso nome e cognome (in qualunque ordine, senza badare a
    maiuscole, accenti e apostrofi), anche se oggi non è più attivo;
  - i nomi senza abbinamento o con più soci possibili compaiono in un elenco dove il direttivo sceglie il socio giusto
    oppure "salta".
- Con "Importa" il sito salva le presenze come iscrizioni confermate agli eventi passati; da lì contano da sole in
  "I miei eventi", nei traguardi, nel curriculum e nelle statistiche, con la regola delle uscite fatte che c'è già.
- Ripetibile: una presenza già presente non viene duplicata e un evento già creato dall'import viene ritrovato.
- Le persone non abbinate (ospiti, ex soci senza account) non vengono salvate.
- Nel registro del direttivo una voce con i soli numeri (presenze ed eventi importati).

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `gestione-direttivo`: importazione una tantum dello storico delle presenze da un foglio Google.

## Impact

- Worker: nuovo modulo `src/worker/storico-presenze.ts` (lettura del foglio con il token dell'account di servizio già
  usato per i fogli, abbinamenti, anteprima e scrittura) e due rotte del direttivo
  (`POST /api/admin/storico-presenze/anteprima`, `POST /api/admin/storico-presenze/importa`).
- Frontend: riquadro nella scheda Foglio soci; server finto dell'anteprima con dati inventati.
- Nessun cambio a schema del database, login, permessi, workflow o configurazione Cloudflare. Nessun segreto nuovo:
  l'indirizzo del foglio lo incolla il direttivo. Nessuna scrittura nel foglio.
- Dati dei soci: i nomi del foglio passano solo tra il foglio, il server e il pannello del direttivo; mai nei log, nel
  codice o nei test (solo dati inventati).
