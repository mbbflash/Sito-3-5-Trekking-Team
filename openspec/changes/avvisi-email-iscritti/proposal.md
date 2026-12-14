## Why

Quando si libera un posto, chi è in lista d'attesa subentra ma nessuno glielo dice: se l'uscita chiede la conferma,
ha al massimo 24 ore per accorgersene entrando nell'area soci, altrimenti perde il posto. Allo stesso modo, se il
direttivo annulla o rimanda un'uscita, o ne cambia data, ora o ritrovo, gli iscritti lo scoprono solo se riaprono il
sito o se qualcuno scrive a mano nel gruppo. Ora che il sito manda email con Gmail (change `email-con-gmail`) questi
avvisi possono partire da soli.

Explore: proposta 5 del documento "Proposte di miglioramento e nuove funzioni del sito" (14 dicembre 2026).

## What Changes

- Nuova coda di **avvisi email** per gli iscritti, spediti con l'invio Gmail già in uso:
  - **subentro dalla lista d'attesa**: "si è liberato un posto, sei dentro", con la scadenza della conferma quando
    serve e il link alle uscite dell'area soci;
  - **uscita annullata** o **rimandata**, e **di nuovo in programma** per chi aveva ricevuto uno di questi avvisi;
  - **cambio di data, ora o ritrovo** di un'uscita già pubblicata.
- Ricevono gli avvisi di stato e di cambio gli iscritti non disdetti e chi è in lista d'attesa, soci e ospiti, solo
  per le uscite non ancora passate e non in bozza.
- Il testo si compone al momento dell'invio con i dati aggiornati: due modifiche ravvicinate danno una sola email,
  un avviso di stato che non vale più (uscita già tornata in programma) non parte.
- Gli avvisi partono subito dopo l'azione che li crea, al massimo 20 per volta, e il resto a ogni giro orario, con
  lo stesso limite di 400 email in 24 ore delle email di primo accesso (contate insieme).
- Pannello del direttivo: scegliendo Annullata o Rimandata compare una conferma che dice che gli iscritti riceveranno
  un'email; nella finestra degli iscritti una riga con gli avvisi inviati, in coda e con errore; dopo una modifica
  di data, ora o ritrovo il messaggio dice quante persone riceveranno l'email.
- Nuova tabella `avvisi_email` (migrazione `0013_avvisi_email.sql`): solo riferimenti all'iscrizione, mai indirizzi o testi;
  righe cancellate dopo 30 giorni.
- Informativa privacy: una riga sugli avvisi email legati alle iscrizioni.

## Capabilities

### New Capabilities

### Modified Capabilities
- `iscrizioni-uscite`: avvisi email di subentro, stato e cambi.
- `gestione-direttivo`: conferma prima di annullare o rimandare, riepilogo degli avvisi.
- `privacy`: avvisi email e loro conservazione.

## Impact

- Schema: tabella `avvisi_email` in `schema.sql` e `migrations/0013_avvisi_email.sql` (zona sensibile prevista da questa change).
- `src/worker/avvisi.ts` (nuovo), `src/worker/lib/email.ts` (testi), `src/worker/lista-attesa.ts`
  (`promuoviDaCoda` accoda i subentri), `src/worker/rotte/direttivo.ts` e `strumenti.ts` (cambi e stato),
  `src/worker/inviti.ts` (limite di 24 ore condiviso), `src/worker/index.ts` (giro orario, pulizia, invio dopo le
  richieste).
- Frontend: `IscrittiDirettivo.tsx`, `NuovaUscita.tsx`, server finto dell'anteprima.
- Nessun servizio nuovo, dentro il piano gratuito: al massimo 21 sottorichieste per invio (token e 20 email).
