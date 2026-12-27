## Context

La sezione Comunicazioni della finestra Iscritti propone come primo modello "Annullamento". "Invia dal sito"
(`inviaComunicazione`) salva la comunicazione e accoda un'email per iscritto con il posto. Lo stato dell'uscita si
cambia invece dal menu "Stato dell'uscita" (`POST /api/admin/eventi/:id/stato`), che accoda l'email automatica di
annullamento a iscritti e lista d'attesa (`accodaUscita`). Il promemoria delle 17 e `ancoraValido` guardano solo lo
stato.

## Goals / Non-Goals

**Goals:** un annullamento o un rinvio mandato dal sito cambia davvero lo stato, con un'email sola per iscritto; chi
scrive un annullamento senza cambiare lo stato se lo sente ricordare.

**Non-Goals:** cambiare lo stato da solo in base alle parole del testo. Le email mandate dal programma di posta restano
fuori dal controllo del sito, quindi lì si avvisa e si offre il pulsante del menu dello stato.

## Decisions

- **Riconoscimento nel client, scelta della persona.** `parlaDiAnnullamento` (in `src/shared/uscite.ts`) cerca parole
  come annullata, annullamento, cancellata (annullamento) e rimandata, rinviata, rinvio, rinviamo, posticipata
  (rinvio); con tutte e due vince l'annullamento. "annullare" da solo non conta, così "annullare l'iscrizione" non fa
  scattare nulla. Il riconoscimento propone; a decidere è la casella.
- **Casella spuntata solo col modello Annullamento.** Il direttivo che sceglie quel modello vuole annullare
 . Se riscrive il testo e le parole spariscono, sparisce anche la proposta: così un
  testo informativo scritto lasciando il modello predefinito non annulla nulla.
- **Campo `segna` nella richiesta** (`annullata` o `rimandata`, ogni altro valore è ignorato come negli altri schemi).
  Il Worker, se l'uscita è ancora in programma, nella stessa batch del salvataggio aggiorna `eventi.stato` e scrive la
  voce `stato_uscita` nel registro, come la rotta dello stato. Con l'uscita già annullata o rimandata non cambia nulla.
- **Niente doppia email.** Gli avvisi di stato ancora in coda si tolgono come fa `accodaUscita`; l'avviso automatico
  si accoda solo per le iscrizioni non disdette in lista d'attesa, che la comunicazione esclude.
- **Pulsante "Segna come annullata" nell'avviso** chiama lo stesso cambio del menu "Stato dell'uscita", con la sua
  conferma e le sue email automatiche: è la strada per chi scrive con posta, copia o Telegram.

## Risks / Trade-offs

- Parole non previste ("salta", "non si fa più") non fanno scattare l'avviso: resta il menu dello stato.
- Una parola usata in altro senso ("rinvio alla pagina") mostra l'avviso con la casella vuota: costa solo una riga.
