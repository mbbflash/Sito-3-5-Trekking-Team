# Spec Delta

## MODIFIED Requirements

### Requirement: Profilo
Il socio SHALL poter aggiornare il proprio telefono, cambiare o impostare la password e vedere i propri metodi di accesso (password, Google con l'email dell'account collegato), con le azioni "Collega Google" e "Scollega"; nome, email, ruolo, tessera e quota SHALL essere modificabili solo dal direttivo.

#### Scenario: Cambio telefono
- **WHEN** il socio salva un nuovo numero
- **THEN** il numero è visibile al direttivo negli elenchi iscritti

#### Scenario: Metodi di accesso
- **WHEN** un socio con password e Google apre il Profilo
- **THEN** vede entrambi i metodi, con l'email dell'account Google collegato e il pulsante "Scollega"
