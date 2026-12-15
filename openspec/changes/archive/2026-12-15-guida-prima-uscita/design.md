## Context

L'editor delle pagine (change `pagine-modificabili` e `storico-pagine`) gestisce pagine a blocchi con bozza,
pubblicazione e storico; le pagine "di base" hanno un contenuto di partenza nel codice e non si eliminano.
La tabella `impostazioni` tiene già gli interruttori del sito (pulsante Quiz).

## Goals / Non-Goals

**Goals:** guida per i nuovi modificabile dal direttivo; più versioni attivabili per stagione o fisse; niente
migrazione.

**Non-Goals:** versioni per periodi con anno (per esempio "solo dicembre 2026"), più guide diverse, blocchi
condizionali dentro una pagina, invio della guida per email.

## Decisions

- **Ogni versione è una pagina di base** (`prima-uscita`, `prima-uscita-primavera`, `-estate`, `-autunno`,
  `-inverno`) aggiunta a `PAGINE_BASE`: editor, anteprima, storico e "Torna al contenuto originale" funzionano senza
  codice nuovo. Gli indirizzi diventano riservati, quindi nessuna pagina nuova può prenderli.
- **Impostazioni in `impostazioni.guida_prima_uscita`** come JSON `{ modo, fissa, stagioni: { <stagione>: { attiva,
  dal, al } } }` con date `MM-GG`. Il server le ripulisce (`leggiGuida`): valori non validi tornano a quelli di
  partenza.
- **Scelta della versione** (`versioneDellaGuida`, in `src/shared/guida.ts`, usata da Worker e anteprima): modo
  `fissa` restituisce la versione scelta; modo `stagioni` la prima stagione accesa, nell'ordine primavera, estate,
  autunno, inverno, il cui periodo comprende la data di oggi a Roma (un periodo con `dal` dopo `al`, come l'inverno,
  passa il capodanno), altrimenti `generale`.
- **Interruttore sì/no** nel registro delle funzioni (change `funzioni-attivabili`): voce `guida_prima_uscita` in
  `FUNZIONI`, predefinita accesa, quindi compare anche nella card "Funzioni del sito". Il riquadro della guida mostra
  lo stesso interruttore (stessa query e stessa rotta, restano allineati) e si salva subito al clic; il Worker lo
  legge con `funzioneAccesa`, il link in fondo alle pagine con `useFunzione`.
- **Periodi di partenza**: primavera 21/03-20/06, estate 21/06-22/09, autunno 23/09-20/12, inverno 21/12-20/03.
- **Indirizzo pubblico unico**: `GET /api/pagine/prima-uscita` restituisce i blocchi pubblicati della versione scelta
  con titolo "La tua prima uscita" e `versione`; `GET /api/pagine/prima-uscita-<stagione>` risponde 404, e così le
  intestazioni (`meta-pagine`) e la mappa del sito, che elenca solo `/prima-uscita`.
- **Pannello**: il riquadro sta nella scheda "Pagine del sito" tra l'interruttore Quiz e l'elenco; le cinque versioni
  escono dall'elenco generale e stanno nel riquadro, ognuna con stato e *Modifica*. Le impostazioni si salvano con un
  pulsante *Salva* (i periodi si scrivono, un salvataggio a ogni tasto sarebbe scomodo).
- **Pagina pubblica**: componente dedicato su `/prima-uscita` con segnaposto finché non arriva la risposta, così non
  compare per un attimo la versione sbagliata.

## Risks / Trade-offs

- [Testi in comune ripetuti nelle cinque versioni] → accettato: il direttivo cambia di solito una versione alla
  volta; la generale resta il riferimento.
- [Cache di 60 secondi al cambio di stagione o di impostazioni] → accettabile; chi salva vede l'esito nel pannello.
- [Una pagina nuova già creata in produzione con indirizzo `prima-uscita`] → improbabile; verrebbe trattata come la
  versione generale con il suo contenuto, senza perdita di dati.
