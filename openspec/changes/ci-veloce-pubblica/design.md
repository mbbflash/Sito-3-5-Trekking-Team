# Design

## Misure (13 dicembre 2026, repo appena resa pubblica)

- CI in un solo job su macchina pubblica: 2:00 (npm ci 9 s, lint 5 s, tipi 10 s, build 2 s, librerie di Chromium
  9 s, test API 23 s, end-to-end 53 s).
- Pubblica in produzione: 2:32, di cui 1:51 per `npm run check` e 17 s per `npm ci`; build e deploy circa 15 s.

## Decisioni

- **Job "cambiamenti" iniziale**: pochi secondi, dice agli altri se la PR tocca codice. Senza, ogni job dovrebbe
  rifare il confronto, oppure un filtro `paths-ignore` sul workflow farebbe sparire "Esito CI" sulle PR di soli
  documenti (e con la repo pubblica `main` si può proteggere richiedendo proprio quel controllo).
- **Tre job in parallelo**: controlli statici, test API, end-to-end in 3 parti (`--shard`). Ogni parte paga circa
  25 s fissi (npm ci, librerie, database locale), quindi oltre 3 parti il guadagno è minimo. Stima: circa 15 s di
  "cambiamenti" + circa 50 s per la parte più lunga, cioè circa 1:10.
- **"Esito CI"** dipende da tutti: rosso se un job è rosso o annullato, verde se tutti sono verdi o saltati.
- **Pubblicazione**: il workflow cerca con l'API la PR unita che ha prodotto il commit di `main` e lo stato di
  "Esito CI" sull'ultimo commit di quella PR. Se è verde salta `npm run check`, altrimenti (commit senza PR, CI
  rossa o non trovata) lo esegue. È sicuro perché il merge avviene solo con CI verde e con il codice di `main`
  dentro il branch (regola "Merge in autonomia"); le migrazioni e il deploy restano invariati.
- **Registro a ogni push**: con i minuti gratuiti il ritardo notturno non ha più motivo.
- **Aggiornamento da `main` solo per il codice**: se `main` ha cambiato solo documenti il codice provato resta lo
  stesso; un conflitto lo segnala GitHub rifiutando il merge, e allora si aggiorna come sempre.
- **Test `copia-fogli`**: la copia sui Fogli parte in background (`waitUntil`) dopo le modifiche del direttivo; se
  quella di un test precedente finisce dopo il `beforeEach` del test successivo, lascia nell'esito "errore" e
  "tentativo". Il test "senza secret" controlla che la copia risulti spenta (`configurato: false`) con
  `toMatchObject`, senza dipendere dai campi residui.
