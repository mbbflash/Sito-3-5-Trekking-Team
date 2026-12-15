## Context

Le email partono con `inviaEmail` (`src/worker/lib/email.ts`, API Gmail con account di servizio). Le email di primo
accesso usano una coda in D1 (`inviti`) spedita subito e a ogni cron orario, 25 per giro, 400 in 24 ore. I subentri
dalla coda avvengono in `promuoviDaCoda` (`src/worker/lista-attesa.ts`), chiamata da molte rotte (disdette,
iscrizioni, modifiche del direttivo, scadenza delle conferme). Il piano gratuito dei Workers concede 50
sottorichieste per invocazione.

## Goals / Non-Goals

**Goals:** chi subentra lo sa subito; gli iscritti sanno di annullamenti, rinvii e cambi senza che il direttivo
scriva a mano; nessun dato personale salvato oltre il necessario.

**Non-Goals:** promemoria della sera prima (proposta separata), avvisi per modifiche di altri campi (descrizione,
posti, difficoltà), preferenze di iscrizione o disiscrizione dagli avvisi (sono email di servizio legate
all'iscrizione), notifiche push.

## Decisions

1. **Coda in D1 con soli riferimenti**: `avvisi_email(id, iscrizione_id, evento_id, tipo, stato, tentativi, errore,
   creato, inviato)`. Destinatario e testo si leggono all'invio da iscrizione, socio ed evento: niente indirizzi
   copiati, testi sempre aggiornati, e se l'iscrizione sparisce l'avviso si salta. `ON DELETE CASCADE` su
   iscrizione ed evento.
2. **Accodamento dove nasce l'evento**: `promuoviDaCoda` usa `RETURNING id` e accoda un avviso `subentro` per ogni
   riga promossa; la rotta di stato accoda `annullata`/`rimandata`/`in_programma`; il salvataggio di un'uscita
   accoda `cambio` se cambia data, ora o ritrovo. Un avviso dello stesso tipo ancora in coda per la stessa
   iscrizione non si duplica.
3. **Avvisi di stato coerenti**: al cambio di stato si tolgono gli avvisi di stato ancora in coda per quell'uscita;
   `in_programma` va solo a chi ha già ricevuto `annullata` o `rimandata`. All'invio, un avviso di stato che non
   corrisponde più allo stato dell'uscita si salta.
4. **Invio subito e di riserva**: chi accoda alza un segnale nell'isolate; un middleware su `/api/*`, a risposta
   pronta, lancia l'invio con `waitUntil` (al massimo 20 email). Il cron orario, dopo gli inviti, spedisce il resto
   con il margine rimasto del giro. Limite 400 in 24 ore contando inviti e avvisi insieme.
5. **Stessa protezione degli inviti contro i doppi invii**: la riga passa a `inviato` prima della chiamata a Gmail;
   se fallisce torna in coda, in `errore` dopo 3 tentativi; `riprova` ferma il giro.
6. **Pulizia**: le righe con più di 30 giorni si cancellano nella pulizia giornaliera.
7. **Interfaccia**: `confirm()` prima di Annullata/Rimandata (come "Togliere questa iscrizione?"), riga di riepilogo
   nella finestra iscritti da `GET /api/admin/eventi/:id/avvisi-email`, numero di destinatari nel messaggio dopo il
   salvataggio di una modifica.

## Risks / Trade-offs

- Un'uscita con più di 20 persone da avvisare completa gli invii al giro orario successivo (20 subito, poi fino a 25
  all'ora): accettabile per annullamenti e cambi.
- Il cron orario condivide le sottorichieste con fogli e inviti: gli avvisi usano solo il margine rimasto.
- Senza `GMAIL_UTENTE` nessun avviso viene accodato come errore: la coda resta e si svuota quando l'invio è acceso;
  le righe scadono dopo 30 giorni.
