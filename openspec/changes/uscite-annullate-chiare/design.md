## Context

Un evento ha `stato` vuoto (in programma), `annullata` o `rimandata`. `GET /api/eventi` restituisce gli eventi da oggi
in poi, ferme comprese, ordinati per data: la home prende il primo come "Prossimo evento". `chiuso(e)` considera già
chiuse le iscrizioni di un'uscita ferma, quindi i pulsanti d'iscrizione spariscono quasi ovunque; restano però i dati
pensati per un'uscita viva (posti, scadenza, calendario) e alcune etichette sbagliate.

## Goals / Non-Goals

**Goals:** chi guarda una qualsiasi schermata capisce in un colpo d'occhio che l'uscita non si fa (o non quel giorno)
e cosa deve fare, se era iscritto.

**Non-Goals:** togliere le uscite ferme dagli elenchi (chi era iscritto deve trovarle e capire), cambiare API o dati,
cambiare le email automatiche.

## Decisions

- **Un solo criterio, `ferma(e)`** in `src/shared/uscite.ts`: stato `annullata` o `rimandata`. `inEvidenza(eventi)`
  restituisce il primo evento non fermo (`prossima`) e gli eventi fermi che lo precedono (`ferme`); se nessuno è
  valido, `prossima` manca e `ferme` sono tutti. Home, blocco "Prossima" e fila dei successivi usano la stessa
  funzione, così non mostrano due volte lo stesso evento.
- **Home: prossimo valido più striscia** (scelta di chi ha chiesto la modifica tra tre opzioni: cartello fermo con
  stato grande, prossimo valido più striscia, solo prossimo valido). Il cartello resta un invito all'azione per un
  evento vero; l'annullamento resta visibile per chi lo cercava. La striscia è una superficie come il riquadro del
  quiz, con bordo sinistro `--rosso` e icona `attenzione`: segue la famiglia "errore" di DESIGN.md senza diventare un
  allarme a tutto schermo. Cartello, striscia e quiz stanno in una colonna (`.colonna-hero`) larga quanto il cartello.
- **Card ferma**: classe `fermo` sulla card. Data e segnavia passano a `--pietra`/`--grigio` (i token già usati per
  lo spento), lo stato va sotto il titolo con icona e testo rosso, non solo come etichetta tra le altre. Il titolo non
  si barra nelle card, per restare leggibile; si barra solo nella vista Mese, dove lo spazio è una riga.
- **Testi neutri nel genere** e senza promesse: "La tua iscrizione è annullata, non devi fare nulla", "La tua
  iscrizione resta valida per la nuova data", "rimandata a data da definire".
- **Rimandata ancora annullabile** dal socio: l'iscrizione resta e chi non può più venire deve poterla togliere.
  Un'uscita annullata invece non ha nulla da annullare (il Worker lo permetterebbe, l'interfaccia non lo offre).
- **ICS**: il prefisso nel titolo si vede in ogni app di calendario, anche in quelle che ignorano `STATUS`. Per la
  rimandata `STATUS:TENTATIVE`, perché la data non è più certa.

## Risks / Trade-offs

- Il blocco della home con il cartello conta "uscite in cima" come prima: se ci sono ferme in testa, la fila dei
  successivi le salta perché sono già nella striscia. Un evento fermo più avanti nel mese resta nella fila, con la
  card ferma.
- Dati di prova: l'anteprima riceve un'uscita annullata oggi, prima di quella esistente, per vedere la striscia; i
  test che cercano il primo evento della home restano validi perché il primo evento valido non cambia.
