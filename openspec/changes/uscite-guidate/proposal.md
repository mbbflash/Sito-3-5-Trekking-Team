# Proposal

## Why

Matteo (13 dicembre 2026) vuole un'area di modifica del sito "stile Google Sites, anzi migliore", usabile anche da
chi nel direttivo non è pratico di computer. Il lavoro è diviso in tre tappe concordate con lui:

1. **uscite guidate** (questa change): creare un'uscita compilando un modulo a passi;
2. `pagine-modificabili`: le pagine del sito (home, associazione, convenzioni, FAQ, contatti, pagine nuove) fatte a
   blocchi e modificate con l'editor visuale, con bozza e anteprima prima di pubblicare;
3. `storico-pagine`: storico delle versioni, confronto e ripristino, avviso quando due persone modificano insieme.

Oggi un'uscita si crea in due momenti separati: una finestra con 15 campi tutti insieme ("Nuova uscita") e, dopo,
l'editor della pagina ("Crea pagina"), che parte da un modello con testi di esempio da riscrivere. L'uscita compare
nel calendario appena salvata, anche se mancano i dati. Chi lo usa di rado non sa da dove cominciare, ripete a mano
dati che il sito conosce già (schede tecniche, uscite degli anni passati) e non vede come la vedranno i soci.

## What Changes

- **"Nuova uscita" diventa un percorso a 4 passi** con una barra di avanzamento e un solo argomento per schermata:
  1. *Da dove parti*: da una **scheda tecnica** del foglio (le stesse dell'assistente Prossima uscita), da
     un'**uscita già fatta** ("Rifai") oppure da zero; scelta tra escursione ed evento.
  2. *Quando e dove*: data, ora, ritrovo (con i ritrovi usati di recente da toccare), difficoltà e percorso già
     compilati dalla scheda o dall'uscita scelta.
  3. *Iscrizioni*: posti, solo soci o aperta a tutti, lista d'attesa, scadenza (proposta: due giorni prima),
     prezzo per gli eventi. Ogni campo ha una frase di aiuto in italiano semplice.
  4. *Pagina e anteprima*: la pagina dell'uscita è già compilata con i dati dei passi precedenti (dati tecnici,
     descrizione e ritrovo dalla scheda, necessario standard); si vede come al telefono o al computer e si può
     aprire l'editor per ritoccarla.
- **Bozza dell'uscita**: alla fine si sceglie *Pubblica* (compare subito in calendario) oppure *Salva come bozza*.
  Una bozza la vede solo il direttivo, con l'etichetta "Bozza", e non compare in home, calendario, archivio,
  calendario ICS, statistiche, assistente e iscrizioni.
- **Niente lavoro perso**: il percorso si salva da solo sul dispositivo a ogni passo; se si chiude la finestra per
  sbaglio, alla riapertura il sito propone di riprendere da dove si era rimasti.
- **Controlli chiari**: errori scritti sotto il campo, al momento ("La data è già passata", "Manca il ritrovo"),
  e un riepilogo prima di pubblicare.
- *Modifica dati* di un'uscita esistente usa le stesse schermate, aperte direttamente sul passo da cambiare.

## Capabilities

### New Capabilities
<!-- nessuna -->

### Modified Capabilities
- `gestione-direttivo`: nuova uscita a passi, bozza dell'uscita, ripresa del lavoro interrotto.
- `pagine-uscite`: pagina compilata dai dati dell'uscita e dalla scheda tecnica.

## Cosa resta fuori

- Le pagine del sito diverse dalle uscite, la bozza separata delle pagine già pubblicate, lo storico delle versioni
  e i nuovi blocchi: tappe 2 e 3 (`pagine-modificabili`, `storico-pagine`).
- Nessun cambio a iscrizioni, lista d'attesa, auto, avvisi e comunicazioni ai partecipanti: il percorso compila gli
  stessi campi di oggi.
- Nessuna scrittura nel foglio delle schede tecniche: resta in sola lettura.
- I permessi restano quelli di oggi: crea e modifica uscite solo chi ha il ruolo `direttivo`.

## Impact

- **Database**: una colonna nuova `eventi.bozza` (0/1) con migrazione `NNNN_uscite_bozza.sql` (numero successivo); le uscite esistenti
  restano pubblicate.
- **Codice**: `src/app/pagine/area/` (nuovo componente del percorso al posto della finestra "Nuova uscita"),
  `src/worker/rotte/direttivo.ts` e tutte le query pubbliche su `eventi` (filtro `bozza = 0`), `src/shared/schemi.ts`,
  server finto dell'anteprima.
- **Dati personali (GDPR)**: nessun dato personale nuovo. La bozza salvata sul dispositivo contiene solo i dati
  dell'uscita (niente dati dei soci) e si cancella alla pubblicazione o all'uscita dall'account.
- **Sicurezza**: le uscite in bozza non devono uscire da nessuna API pubblica né dalle iscrizioni: ogni query
  pubblica ha un test che lo verifica. Nessun cambio a login, permessi, CSP.
- **Piano gratuito Cloudflare**: nessun impatto misurabile.
