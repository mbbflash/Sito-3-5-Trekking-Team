## MODIFIED Requirements

### Requirement: Aggiunta al foglio con anteprima e conferma
Con "Aggiungi al foglio" il sistema SHALL proporre le righe da scrivere (iscritti validi non segnati assenti nel registro presenze, più presenti senza iscrizione aggiunti a mano, con ore, km e dislivello precompilati dall'uscita e modificabili) e SHALL scriverle nella scheda dell'anno solo dopo conferma, nello stesso formato delle righe esistenti, riusando la grafia dei nomi già presente nel foglio. Se manca la scheda dell'anno SHALL dirlo senza crearla.

#### Scenario: Scrittura confermata
- **WHEN** il direttivo conferma l'anteprima con 14 righe
- **THEN** il foglio ha 14 righe nuove nella scheda dell'anno e il registro del direttivo segna chi le ha scritte

#### Scenario: Persona già nel foglio
- **WHEN** un iscritto "mario rossi" compare già nel foglio come "Mario Rossi"
- **THEN** la riga nuova usa "Mario Rossi"

#### Scenario: Anno senza scheda
- **WHEN** l'uscita è del 2027 e il foglio non ha la scheda DatiEscursioni2027
- **THEN** il sito dice di creare la scheda e non scrive nulla

#### Scenario: Assenti esclusi
- **WHEN** un'uscita ha 15 iscritti validi e uno è segnato assente
- **THEN** l'anteprima propone 14 righe
