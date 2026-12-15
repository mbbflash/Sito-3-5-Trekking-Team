## ADDED Requirements

### Requirement: Avvisi email nella finestra degli iscritti
Scegliendo Annullata o Rimandata il pannello SHALL chiedere conferma dicendo che iscritti e lista d'attesa
riceveranno un'email. La finestra degli iscritti SHALL mostrare quanti avvisi email dell'uscita sono stati inviati,
quanti sono in coda e quanti hanno dato errore, e dire se l'invio delle email non è configurato. Dopo il salvataggio
di una modifica di data, ora o ritrovo il messaggio SHALL dire quante persone riceveranno l'email.

#### Scenario: Annullamento con conferma
- **WHEN** il direttivo sceglie Annullata e poi Annulla nella conferma
- **THEN** l'uscita resta in programma e non parte nessuna email

#### Scenario: Riepilogo
- **WHEN** il direttivo apre gli iscritti di un'uscita annullata da poco
- **THEN** vede per esempio "Avvisi email: 12 inviati, 2 in coda"
