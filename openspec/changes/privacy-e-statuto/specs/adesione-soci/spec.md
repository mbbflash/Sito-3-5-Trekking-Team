## MODIFIED Requirements

### Requirement: Richiesta di adesione
`POST /api/richiesta` SHALL accettare nome, cognome, email valida, telefono, tipo di tessera (`partecipante` o `sostenitore`), note e consenso privacy obbligatorio, salvando la richiesta con stato `nuova`. Nel modulo le parole "informativa privacy" e "statuto" SHALL essere link alle pagine `#privacy` e `#statuto`. Una seconda richiesta con la stessa email ancora in stato `nuova` SHALL essere ignorata rispondendo comunque `ok`.

#### Scenario: Privacy non accettata
- **WHEN** il modulo viene inviato senza consenso privacy
- **THEN** la risposta è un errore e nulla viene salvato

#### Scenario: Bot che compila il campo trappola
- **WHEN** il campo nascosto `sito` è compilato
- **THEN** la risposta è `ok` ma nulla viene salvato

#### Scenario: Lettura dell'informativa dal modulo
- **WHEN** chi compila il modulo di adesione tocca "informativa privacy"
- **THEN** l'informativa si apre senza perdere i dati già scritti nel modulo
