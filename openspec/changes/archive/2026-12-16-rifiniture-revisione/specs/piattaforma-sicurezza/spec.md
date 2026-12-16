## ADDED Requirements

### Requirement: Riepilogo settimanale anche dopo le 8
Se il giro orario delle 8 del lunedì non manda il riepilogo, il Worker SHALL mandarlo con il primo giro successivo dello stesso lunedì; il giorno MUST essere segnato con un solo comando prima dell'invio, così che due giri contemporanei non mandino due email.

#### Scenario: Due giri insieme
- **WHEN** due giri orari del lunedì alle 10 partono insieme e il riepilogo non è ancora partito
- **THEN** parte una sola email

### Requirement: Caricamenti e messaggi d'errore prudenti
Il server SHALL rifiutare foto e tracce oltre 5 MB già dalla dimensione dichiarata e foto i cui primi byte non corrispondono al formato. I testi degli errori salvati MUST NOT contenere telefoni, anche scritti a gruppi o con prefisso, né codici fiscali. Gli errori tecnici di database, rete o librerie MUST NOT essere mostrati al direttivo: restano nel log.

#### Scenario: Pagina web caricata come foto
- **WHEN** il direttivo carica un file HTML dichiarato come JPEG
- **THEN** riceve "Il file non è una foto JPG, PNG o WebP." e nulla viene salvato

#### Scenario: Telefono nel messaggio d'errore
- **WHEN** un errore contiene "+39 333 123 4567"
- **THEN** il registro salva "<numero>" al suo posto
