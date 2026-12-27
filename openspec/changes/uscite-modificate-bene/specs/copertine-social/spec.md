## MODIFIED Requirements

### Requirement: Testo per Telegram
L'anteprima SHALL proporre, modificabile e con il pulsante "Copia testo", il testo da pubblicare su Telegram breve, con titolo, data, percorso, ritrovo, scadenza e link alla pagina dell'uscita, senza orari né descrizione. Per le uscite solo soci SHALL invitare a fare la tessera entro 4 giorni prima dell'uscita. I dati mancanti e le date già passate MUST essere omessi.

#### Scenario: Testo di un'uscita solo soci
- **WHEN** si apre la copertina di "Camaiore Antiqua", sabato 19 dicembre, solo soci
- **THEN** il testo inizia con "Camaiore Antiqua - Sabato 19 dicembre", contiene il link alla pagina dell'uscita e invita a fare la tessera entro martedì 15 dicembre

#### Scenario: Testo copiato tardi
- **WHEN** si apre la copertina di un'uscita solo soci il giorno prima
- **THEN** il testo dice "Solo soci." senza invitare a fare la tessera entro una data già passata
