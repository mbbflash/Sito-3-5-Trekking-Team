## ADDED Requirements

### Requirement: Registro dell'ultimo accesso
A ogni login riuscito, con password o con Google, il sito SHALL salvare nell'account la data e l'ora (UTC) e il metodo usato (`password` o `google`), subito dopo aver creato la sessione. Se la registrazione fallisce, il login SHALL riuscire lo stesso. Il sito SHALL NOT aggiornarli a ogni richiesta né per un login fallito.

#### Scenario: Login con password
- **WHEN** un socio entra con email e password
- **THEN** il suo ultimo accesso diventa adesso, con metodo `password`

#### Scenario: Login con Google
- **WHEN** un socio entra con Google
- **THEN** il suo ultimo accesso diventa adesso, con metodo `google`

#### Scenario: Password sbagliata
- **WHEN** un socio prova a entrare con una password sbagliata
- **THEN** il suo ultimo accesso non cambia

#### Scenario: Colonne non ancora aggiunte
- **WHEN** il database non ha ancora le colonne dell'ultimo accesso e un socio entra con la password giusta
- **THEN** il login riesce e l'errore finisce nel log senza dati del socio
