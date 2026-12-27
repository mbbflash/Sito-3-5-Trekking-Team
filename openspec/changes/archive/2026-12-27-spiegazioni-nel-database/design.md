# Design

## Context

La card salva tutto in una riga JSON di `impostazioni` (`avvisi_tecnici`): chiavi con la data, destinatari e, solo se cambiati dal pannello, le
spiegazioni e i due elenchi senza data con i nomi tolti. Il resto arriva da `src/app/chiavi-sito.ts`, che un controllo nel lint tiene uguale
alla guida.

## Goals / Non-Goals

**Goals:**
- Il database è l'unica fonte di nomi e spiegazioni.
- Dopo la pubblicazione il direttivo vede le stesse cose di prima, comprese le sue modifiche.

**Non-Goals:**
- Un pulsante per annullare o uno storico delle modifiche.

## Decisions

1. **Stessa riga JSON, nessuna tabella nuova.** Sono al massimo 90 voci, si leggono e si salvano sempre insieme, e le date sono già lì.
2. **I testi arrivano con una migrazione di dati**, scritta in SQL con le funzioni JSON di D1. Per ogni voce già salvata aggiunge la
   spiegazione solo se manca; nei due elenchi senza data aggiunge le voci di oggi, tranne quelle già presenti e quelle tolte dal direttivo.
   Una chiave con la data non viene mai creata, perché la data nella repo non c'è: se manca la riga nascono solo i due elenchi senza data.
   Scartata la scrittura a mano sul database di produzione: la migrazione passa dai test e vale anche per l'anteprima.
3. **I due elenchi cambiano nome e forma** (`senzaScadenza` e `impostazioniSegrete`, elenchi semplici). La migrazione gira prima del deploy:
   il codice di prima ignora i nomi nuovi e continua a mostrare i suoi testi, anche se il deploy si ferma. Al contrario, una pagina rimasta
   aperta dalla versione vecchia manda i nomi vecchi e il server nuovo la rifiuta, così non cancella le spiegazioni.
4. **I due elenchi sono obbligatori nel salvataggio**, che sostituisce tutto: se mancano, "Dati non validi." e non cambia niente.
5. **La guida nella repo resta** com'è, con il link dal pannello. Chi aggiunge un secret aggiorna la guida nella PR e la voce dal pannello.

Guide web moderne: `forms` e `html`, già seguite; la modifica toglie due pulsanti e non aggiunge elementi.
Skill Cloudflare: `workers-best-practices` (D1 con `prepare().bind()`, letture e scritture in una sola riga).

## Risks / Trade-offs

- [Un testo cancellato per sbaglio non si recupera dal pannello] → scelta del direttivo; si salva solo con "Salva gli avvisi", e i testi di
  oggi restano nella guida.
- [Guida e pannello si allontanano] → accettato, il controllo automatico sparisce.
- [Qualcuno salva dalla versione vecchia nei secondi tra migrazione e deploy] → il salvataggio vecchio toglierebbe i due elenchi e le
  spiegazioni dal database, date e indirizzi resterebbero. Non si modifica il pannello durante la pubblicazione; dopo si controlla la riga.

## Migration Plan

La migrazione 0041 gira da sola sull'anteprima dopo il merge e in produzione con la pubblicazione, prima del deploy. Per tornare indietro
basta il codice precedente, che ignora i campi nuovi e legge ancora chiavi e destinatari.
