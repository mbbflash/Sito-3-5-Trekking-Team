# Design

## Context

La card salva in una riga di `impostazioni` le chiavi che scadono (nome e data) e i destinatari. Le spiegazioni stanno nel codice del
frontend, abbinate per nome, e un controllo nel lint le tiene uguali alla guida.

## Goals / Non-Goals

**Goals:**
- Un solo modo di modificare per i tre elenchi, comodo anche dal telefono.
- Un testo di partenza corretto nel codice arriva anche a chi non l'ha cambiato.

**Non-Goals:**
- Leggere dal Worker quali secret sono davvero impostati.

## Decisions

1. **Si salva solo quello che il direttivo ha scritto.** Una voce ha `testi` solo se la spiegazione è stata cambiata; senza, vale il testo
   di partenza con quel nome. Dei due elenchi nuovi si salvano le voci e i nomi di partenza tolti: così un secret nuovo aggiunto al codice
   compare anche dopo una modifica, e uno tolto non torna da solo. Scartato il salvataggio di tutti i testi: invecchierebbero nel database.
2. **La spiegazione resta un testo da leggere** e diventa un gruppo di campi solo per la voce che si sta modificando. Con i campi sempre
   aperti la pagina avrebbe più di cento caselle. Le voci nuove si aprono già in modifica.
3. **Un solo modulo e un solo Salva** per tutta la card, con la barra di salvataggio che resta in vista quando ci sono modifiche. Un campo
   obbligatorio vuoto dentro una sezione chiusa la apre, altrimenti il browser non riuscirebbe a mostrarlo.
4. **Il freno sta nel controllo condiviso** e gira prima nel browser, così il valore incollato non parte nemmeno, poi nel server. Riconosce
   gli inizi dei token di GitHub e di Google, le chiavi private e le parole lunghe con lettere e cifre mischiate. Una password corta o una
   frase non le riconosce: per quelle resta la scritta.
5. **Il rinnovo è un testo o un indirizzo**: se inizia con `https://` diventa un link, altrimenti si legge com'è.
6. **Il nome va a capo** in un `textarea` che cresce con il testo, perché alcune voci hanno tre nomi. Dove `field-sizing` manca valgono le
   righe calcolate dalla lunghezza.

Guide web moderne: `forms` (etichette, errori, fuoco sul campo da correggere), `form-fields-automatically-fit-contents`, `html` (`details`),
`accessibility`, `css`.
Skill Cloudflare: il codice del Worker non cambia, cambia il controllo condiviso dei dati.

## Risks / Trade-offs

- [Il freno blocca un testo innocuo] → il messaggio dice quale voce; un test controlla che tutti i testi di partenza passino.
- [Pannello e guida si allontanano dopo una modifica] → voluto: il pannello dice quello che scrive il direttivo, "Torna al testo di
  partenza" lo riallinea.

## Migration Plan

Nessuna migrazione. Una riga senza i campi nuovi mostra gli elenchi di partenza. La versione precedente del sito ignora i campi nuovi.
