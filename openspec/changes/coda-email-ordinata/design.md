## Context

Nel piano gratuito ogni esecuzione del Worker (richiesta o cron) ha 50 sottorichieste. Il giro orario
(`giroOrario` in `src/worker/index.ts`) fa foglio soci, fogli delle uscite, copia sui Fogli, Wrapped, avviso errori e
poi le email con quello che resta (`emailNelGiro`). I fogli delle uscite sono un file Google per uscita.

## Goals / Non-Goals

**Goals:**
- Le email urgenti partono anche con tante uscite in calendario.
- Il limite di Gmail non si supera per email che il sito non contava.

**Non-Goals:**
- Dividere la pulizia giornaliera in più cron (richiederebbe di cambiare `wrangler.jsonc`): con i compiti di oggi le
  chiamate esterne restano poche (copie del database, copie del foglio soci, Wrapped).
- Leggere più fogli con una sola chiamata: `values:batchGet` vale per un solo file, e ogni uscita ha il suo.

## Decisions

- **6 uscite per giro, a turno** (`USCITE_PER_GIRO`): con 2-5 chiamate ciascuna restano almeno 20 sottorichieste per
  il resto. L'ordine `aggiornato` crescente, con le mai allineate in testa, fa girare tutte le uscite nel giro di poche
  ore e mette davanti quelle finite in errore (il loro `aggiornato` resta vecchio). La stessa regola vale per le
  modifiche del direttivo che toccano tutte le uscite, che girano nella richiesta con lo stesso limite.
- **Contatore orario in `impostazioni`** invece di una tabella nuova: nessuna migrazione, una riga per ora, pulita dopo
  due giorni dalla pulizia giornaliera. Si incrementa dentro `inviaEmail`, l'unico punto da cui parte ogni email, solo
  quando Gmail risponde ok. Il limite usa `max(contatore, somma delle code)`: il primo giorno dopo la pubblicazione il
  contatore è vuoto e la somma delle code evita di sforare.
- **Riepilogo "Nuovi eventi" per ultimo**: resta nella tabella delle conferme, ma `inviaConferme` lo prende in un
  secondo passaggio dopo gli avvisi agli iscritti.
- **Validità degli avvisi**: `cambio` e `subentro` richiedono l'uscita in programma, come già le conferme.
- **Pulizia con `allSettled` e nomi**: il log diventa un oggetto con un campo per compito (`dati`, `inviti`, ...), e un
  compito fallito scrive `errore` nel suo campo e una riga nel registro errori.

## Risks / Trade-offs

- [Un foglio di uscita si aggiorna fino a qualche ora dopo una modifica che tocca tutte le uscite] → le modifiche a una
  sola uscita (iscrizioni, disdette) la aggiornano subito come prima; il pulsante "Riprova" del pannello resta.
- [Il contatore conta anche le email di prova del direttivo] → è voluto: anche quelle pesano sul limite di Gmail.
