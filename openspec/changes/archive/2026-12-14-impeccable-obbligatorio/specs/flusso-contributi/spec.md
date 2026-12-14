## ADDED Requirements

### Requirement: Revisione di design obbligatoria per l'interfaccia
Ogni PR che cambia file dell'interfaccia (`src/app/`, `src/quiz/`, `index.html`, `quiz.html`, `anteprima.html`,
`public/img/`) MUST includere una revisione con `critique` e `audit` della skill Impeccable sulle schermate toccate,
salvo le correzioni di refusi, e SHALL riportarne l'esito nel modello della PR.

#### Scenario: PR che tocca l'interfaccia
- **WHEN** un assistente AI prepara una PR che cambia un file in `src/app/`
- **THEN** prima della PR fa `critique` e `audit` di Impeccable sulle schermate toccate, da telefono e da computer, in tema chiaro e scuro, corregge i problemi P0 e P1 legati alla modifica e riporta l'esito nella sezione "Revisione di design (Impeccable)" della PR

#### Scenario: PR senza interfaccia
- **WHEN** una PR cambia solo il Worker, i test delle API o la documentazione
- **THEN** la revisione con Impeccable non serve e la sezione della PR lo dice in una riga
