## ADDED Requirements

### Requirement: Dati di gestione del direttivo nell'informativa
L'informativa SHALL indicare i dati che il direttivo registra per gestire l'associazione (scadenza della tessera, consegna della tessera cartacea, note interne, solleciti di rinnovo, conferme di presenza, ritrovo e passaggio abituali, registro delle modifiche), che sono visibili solo al direttivo, la loro base giuridica e per quanto restano.

#### Scenario: Dati di gestione del direttivo
- **WHEN** un socio legge l'informativa
- **THEN** trova che il direttivo può registrare note interne, solleciti, conferme di presenza e la consegna della tessera, visibili solo al direttivo, e per quanto tempo restano

## MODIFIED Requirements

### Requirement: Cancellazione automatica dei dati scaduti
Una volta al giorno il Worker SHALL cancellare le iscrizioni degli ospiti a uscite terminate da più di 12 mesi, le richieste di adesione rifiutate da più di 12 mesi con la loro ricevuta, i solleciti di rinnovo più vecchi di 24 mesi e le righe del registro del direttivo più vecchie di 24 mesi. Le iscrizioni dei soci e i conteggi dei numeri della comunità non vengono toccati.

#### Scenario: Ospite di un'uscita vecchia
- **WHEN** un ospite si è iscritto a un'uscita avvenuta 13 mesi fa
- **THEN** alla pulizia giornaliera la sua iscrizione con nome, email e telefono viene cancellata

#### Scenario: Socio di un'uscita vecchia
- **WHEN** un socio ha partecipato a un'uscita avvenuta 13 mesi fa
- **THEN** la sua iscrizione resta e compare ancora in "Le mie uscite"

#### Scenario: Sollecito vecchio
- **WHEN** un sollecito è stato registrato 25 mesi fa
- **THEN** alla pulizia giornaliera viene cancellato
