## MODIFIED Requirements

### Requirement: Pagine nuove
Il direttivo SHALL poter creare una pagina con titolo e indirizzo, sceglierne la posizione nel menu o tenerla fuori
dal menu, ed eliminarla. L'indirizzo SHALL essere di 2-40 lettere minuscole, cifre e trattini e MUST NOT essere uno
degli indirizzi riservati del sito (tra cui `api`, `area`, `uscite`, `foto`, `privacy`, `statuto`, `quiz`, `disdici`,
`conferma-posto`, `mcp` e le pagine di base). Una pagina nuova SHALL essere visibile su `/<indirizzo>` solo dopo la prima
pubblicazione.

#### Scenario: Indirizzo riservato
- **WHEN** il direttivo crea una pagina con indirizzo `area`
- **THEN** la risposta è "Questo indirizzo è già usato dal sito."

#### Scenario: Pagina nel menu
- **WHEN** il direttivo pubblica la pagina "Corso base" con "Mostra nel menu"
- **THEN** la voce "Corso base" compare nel menu principale dopo le voci fisse

## ADDED Requirements

### Requirement: Bozza di un altro al sicuro
Salvare, pubblicare, scartare e tornare al contenuto originale MUST NOT coprire una bozza salvata intanto da un'altra persona.
Lo stesso salvataggio o la stessa pubblicazione ripetuti SHALL andare a buon fine senza doppioni nello storico.

#### Scenario: Risposta persa
- **WHEN** un salvataggio arriva al server ma la risposta si perde, e l'editor riprova
- **THEN** il secondo tentativo risponde "salvato" e non compare l'avviso di un'altra persona

#### Scenario: Scarta sul lavoro di un altro
- **WHEN** una persona scarta le modifiche dopo che un'altra ha salvato la bozza
- **THEN** la bozza resta e compare l'avviso di ricaricare la pagina
