## ADDED Requirements

### Requirement: Nuove funzioni dell'area soci nell'informativa
L'informativa SHALL spiegare che le proposte possono essere mostrate agli altri soci senza il nome e votate in modo
anonimo, che il socio sceglie quali email non essenziali ricevere, che il diario è privato e non lo legge nemmeno il
direttivo, e che con il link "Porta un amico" il sito ricorda quale socio ha invitato un ospite o un nuovo socio
mostrando a quel socio solo dei numeri.

#### Scenario: Visitatore legge l'informativa
- **WHEN** un visitatore apre `/privacy`
- **THEN** trova idee votabili, preferenze email, diario e Porta un amico tra i dati dell'area soci

### Requirement: Diario privato
Il diario MUST NOT comparire in nessuna rotta o schermata del direttivo e SHALL entrare in "Scarica i miei dati"
insieme ai voti, alle preferenze email e al conteggio degli amici.

#### Scenario: Scarico dei dati
- **WHEN** un socio con due note nel diario e un voto scarica i suoi dati
- **THEN** il file contiene le due note, il voto e le preferenze email

#### Scenario: Direttivo e diario
- **WHEN** un componente del direttivo apre la scheda di un socio o l'elenco iscritti
- **THEN** non vede nessuna nota del diario
