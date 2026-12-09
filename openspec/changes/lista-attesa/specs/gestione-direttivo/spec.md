## MODIFIED Requirements

### Requirement: Iscritti a un'uscita
Il direttivo SHALL poter vedere gli iscritti di un'uscita (soci e ospiti, con contatti, auto, posti e note) e, separata, la lista d'attesa. SHALL poter eliminare singole iscrizioni o persone in coda e scaricare l'elenco in CSV (separatore `;`, BOM UTF-8) con una colonna "Stato" (iscritto, in attesa, subentrato). Eliminare un'iscrizione valida SHALL far subentrare il primo in coda.

#### Scenario: Esportazione
- **WHEN** il direttivo preme "Scarica CSV"
- **THEN** scarica `iscritti-<data>.csv` apribile in Excel, con la colonna Stato

#### Scenario: Ospite subentrato
- **WHEN** un ospite passa dalla coda agli iscritti
- **THEN** nell'elenco del direttivo compare evidenziato come "subentrato", con telefono ed email per avvisarlo

## ADDED Requirements

### Requirement: Lista d'attesa per uscita
Per ogni uscita il direttivo SHALL poter scegliere la lista d'attesa tra Disattivata, Per tutti e Solo soci, e attivare la conferma del subentro entro 24 ore. Le nuove uscite e quelle esistenti SHALL avere la lista disattivata e la conferma spenta.

#### Scenario: Default
- **WHEN** il direttivo crea un'uscita senza toccare le impostazioni della lista
- **THEN** l'uscita piena risponde "Posti esauriti." anche a chi chiede l'attesa

#### Scenario: Solo soci
- **WHEN** un'uscita aperta ai non soci ha la lista "Solo soci" ed è piena
- **THEN** un socio può entrare in coda e un ospite riceve "Posti esauriti."

### Requirement: Lista d'attesa nel pannello
L'elenco iscritti del direttivo SHALL mostrare la coda in ordine di arrivo con posizione, contatti e data della richiesta, e SHALL evidenziare chi è subentrato dalla coda.

#### Scenario: Coda visibile
- **WHEN** il direttivo apre gli iscritti di un'uscita piena con 2 persone in coda
- **THEN** vede sotto gli iscritti la sezione "Lista d'attesa" con le 2 persone numerate 1 e 2

### Requirement: Subentro all'aumento dei posti
Quando il direttivo modifica un'uscita futura aumentando i posti o togliendo il limite, le persone in coda SHALL diventare iscritte in ordine di arrivo fino a riempire i nuovi posti (tutte, se il limite è tolto).

#### Scenario: Due posti in più
- **WHEN** un'uscita da 10 posti piena con 3 persone in coda passa a 12 posti
- **THEN** le prime 2 persone in coda diventano iscritte e la terza resta in posizione 1
