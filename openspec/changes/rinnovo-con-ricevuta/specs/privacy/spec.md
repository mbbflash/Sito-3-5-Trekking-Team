## ADDED Requirements

### Requirement: Conservazione delle ricevute di rinnovo
Una volta al giorno il Worker SHALL cancellare, con il loro file in R2, i rinnovi registrati o scartati da più di 12
mesi e quelli mai decisi inviati da più di 12 mesi. "Scarica i miei dati" SHALL elencare i rinnovi del socio con data,
tessera, modo di pagamento, stato e se c'è una ricevuta, senza il file. L'informativa SHALL dire che la ricevuta di
iscrizione o di rinnovo si conserva in un archivio che vede solo il direttivo e per quanto tempo.

#### Scenario: Rinnovo registrato 13 mesi fa
- **WHEN** un rinnovo è stato registrato 13 mesi fa
- **THEN** alla pulizia giornaliera la riga e la ricevuta in R2 vengono cancellate

#### Scenario: Dati scaricati dal socio
- **WHEN** un socio con un rinnovo da controllare scarica i suoi dati
- **THEN** il file contiene il rinnovo con `ricevuta_caricata: true` e nessun indirizzo del file
