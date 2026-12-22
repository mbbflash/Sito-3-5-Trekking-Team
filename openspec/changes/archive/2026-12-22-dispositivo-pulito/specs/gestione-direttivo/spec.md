## MODIFIED Requirements

### Requirement: Ripresa del lavoro interrotto
Il percorso SHALL salvare i campi sul dispositivo a ogni passo e, se viene chiuso prima della fine, SHALL proporre
alla stessa persona, entro 30 giorni, di riprendere o ricominciare. I dati salvati sul dispositivo SHALL essere cancellati alla
pubblicazione, al salvataggio come bozza, all'uscita dall'account e quando entra un'altra persona.

#### Scenario: Finestra chiusa per sbaglio
- **WHEN** il direttivo chiude il browser al terzo passo e poi riapre "Nuova uscita"
- **THEN** il sito chiede "Riprendi l'uscita che stavi preparando?" e riparte dal terzo passo con i campi compilati
