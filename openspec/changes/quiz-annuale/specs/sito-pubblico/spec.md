## ADDED Requirements

### Requirement: Pulsante Quiz
Quando il direttivo lo accende, il sito SHALL mostrare la voce "Quiz" nel menu e un riquadro in home che portano al
quiz (`https://quiz.trequintitrekking.it` in produzione, `/quiz` negli altri ambienti). Quando è spento, o non è mai
stato acceso, voce e riquadro MUST NOT comparire.

#### Scenario: Pulsante acceso
- **WHEN** il direttivo ha acceso il pulsante Quiz e un visitatore apre la home
- **THEN** vede la voce "Quiz" nel menu e il riquadro del quiz

#### Scenario: Pulsante spento
- **WHEN** il pulsante Quiz è spento
- **THEN** il menu e la home non mostrano il quiz
