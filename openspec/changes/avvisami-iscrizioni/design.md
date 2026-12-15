## Context

L'apertura alle iscrizioni oggi coincide con la pubblicazione dell'uscita; si chiudono con `scadenza` o con lo stato
(annullata, rimandata). Le email del giro orario passano da `emailNelGiro()` (30 per giro e 50 sottorichieste) e dal
limite comune `LIMITE_24H` calcolato da `inviatiUltime24h()`. Il cron è orario (`0 * * * *`).

## Decisions

1. **Colonna** `eventi.iscrizioni_dal TEXT`: istante UTC nel formato di SQLite (`AAAA-MM-GG HH:MM:SS`), NULL = aperte.
   Il pannello lo scrive in ora italiana (`AAAA-MM-GGTHH:MM`, campo `datetime-local`); la conversione sta in
   `src/shared/apertura.ts` (`romaInUtc`, `utcInRoma`), funzioni pure testate anche sul cambio d'ora. Il salvataggio
   lo cambia solo se il campo è presente nella richiesta.
2. **Controllo**: `aperteDa(e, adesso)` vale per soci e ospiti, lato server e lato browser (stesso codice in
   `src/shared/apertura.ts`). Messaggio: "Le iscrizioni aprono giovedì 18 dicembre alle 20:00."
3. **Tabella** `avvisami (evento_id → eventi ON DELETE CASCADE, utente_id → utenti ON DELETE CASCADE, creato,
   inviato, stato 'in_coda'|'inviato'|'errore', tentativi, errore, PRIMARY KEY (evento_id, utente_id))`. Si può
   chiedere solo per un'uscita pubblicata, futura, in programma e con `iscrizioni_dal` nel futuro.
4. **Quando parte l'email**: il giro orario prende le righe in coda delle uscite con `iscrizioni_dal <= adesso + 60
   minuti`, pubblicate, in programma, con data da oggi in poi, per soci attivi. Il testo dice "aprono oggi alle HH:MM"
   se l'apertura è nel futuro, altrimenti "sono aperte". Come le altre code, la riga passa a 'inviato' prima della
   chiamata a Gmail e torna in coda se fallisce (errore dopo 3 tentativi).
5. **Ordine nel giro**: dopo gli inviti di primo accesso e il promemoria presenze, prima delle conferme e degli
   avvisi agli iscritti, nello stesso `max`. Le email dell'avviso si contano in `inviatiUltime24h()`.
6. **Apertura spostata**: se il direttivo salva un `iscrizioni_dal` diverso e nel futuro, le righe già inviate di
   quell'uscita tornano in coda (nuova email per la nuova ora). Se toglie l'apertura (vuoto) le righe restano: le
   iscrizioni sono già aperte e non serve avvisare.
7. **Interruttore** `avvisami`: spento, `POST` risponde 403, `GET /api/mie/avvisami` restituisce un elenco vuoto e il
   giro non spedisce. L'apertura continua a valere.
8. **Pulizia**: la pulizia giornaliera cancella le righe delle uscite passate. Lo scarico dei propri dati elenca gli
   avvisi chiesti.
9. **Migrazione**: `ALTER TABLE eventi ADD COLUMN iscrizioni_dal TEXT;` più `CREATE TABLE IF NOT EXISTS avvisami
   (...)`, col primo numero libero su `main`.

## Risks / Trade-offs

- Il cron orario può far partire l'email fino a un'ora prima: è voluto, il testo dice l'ora esatta.
- Con molte richieste per la stessa uscita (per esempio 80) il giro manda al massimo 30 email per volta: le altre
  partono al giro dopo. Con l'apertura alle 20 e il giro alle 19 qualcuno potrebbe ricevere l'email alle 20, insieme
  all'apertura. Accettabile per un gruppo di circa 150 soci; se capita spesso si può anticipare di due giri.
- Piano gratuito: nessun cron nuovo, poche righe D1.
