## ADDED Requirements

### Requirement: Elenco soci leggibile
L'elenco soci del direttivo SHALL stare nella larghezza della pagina da computer, senza testi spezzati lettera per lettera: nome e contatti SHALL stare nella stessa colonna con un contatto per riga, e la colonna Accesso SHALL mostrare etichetta, ultimo accesso, invito e pulsante su righe separate. Su telefono ogni socio SHALL restare una scheda.

#### Scenario: Socio mai entrato
- **WHEN** un socio non è mai entrato nel sito
- **THEN** la colonna Accesso mostra "Mai entrato" senza la riga "Ultimo accesso: —"

### Requirement: Menu Azioni nell'elenco soci
Le azioni meno frequenti di una riga dell'elenco soci (Altre email, Unisci, Nuova password, Rimuovi Google, Disattiva o Riattiva) SHALL stare in un menu "Azioni" che si chiude dopo la scelta, con Esc o con un clic fuori.

#### Scenario: Azioni dal menu
- **WHEN** il direttivo preme "Azioni" sulla riga di un socio
- **THEN** vede i pulsanti Altre email, Unisci, Nuova password e Disattiva, e premendo Esc il menu si chiude
