## ADDED Requirements

### Requirement: Filtri nella pagina Eventi
Con la funzione `filtri_eventi` accesa, la pagina Eventi SHALL mostrare sopra i prossimi eventi e sopra l'archivio filtri per titolo, tipo, difficoltà, dislivello, posti liberi (solo prossimi) e "solo mete nuove per me" (solo per chi è entrato). I filtri SHALL stare nell'indirizzo, SHALL essere calcolati nel browser e SHALL dire quanti eventi restano. La vista Mese SHALL restare senza filtri.

#### Scenario: Filtro per difficoltà
- **WHEN** un visitatore sceglie la difficoltà "Facile" nell'archivio
- **THEN** restano solo le uscite con difficoltà "Facile" e l'indirizzo contiene `diff=Facile`

#### Scenario: Link filtrato condiviso
- **WHEN** qualcuno apre `/eventi?tipo=escursione&posti=1`
- **THEN** vede solo le escursioni in programma con posti liberi o senza limite di posti

#### Scenario: Mete nuove
- **WHEN** un socio entrato sceglie "solo mete nuove per me"
- **THEN** spariscono gli eventi il cui titolo, senza maiuscole, accenti e punteggiatura, coincide con quello di un'uscita passata a cui era iscritto senza disdire

#### Scenario: Nessun risultato
- **WHEN** i filtri non lasciano nessun evento
- **THEN** la pagina dice "Nessun evento con questi filtri" e offre "Togli i filtri"

#### Scenario: Funzione spenta
- **WHEN** il direttivo spegne `filtri_eventi`
- **THEN** la barra non compare e i filtri nell'indirizzo sono ignorati
