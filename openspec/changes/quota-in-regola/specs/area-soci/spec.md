## MODIFIED Requirements

### Requirement: Schede dell'area soci
L'area soci SHALL mostrare tre schede: Bacheca, Eventi e I miei eventi. Nella testata SHALL mostrare il saluto con il nome e lo stato della quota del socio (requisito "Stato della quota del socio"); Profilo ed Esci stanno nel pulsante profilo della barra. La Bacheca SHALL includere in fondo la sezione Documenti; la scheda Eventi SHALL includere in cima un invito con il pulsante "Proponi un'uscita", che apre il modulo di proposta con un collegamento per tornare agli eventi.

#### Scenario: Quota scaduta
- **WHEN** la tessera del socio è scaduta secondo la scadenza del Libro Soci
- **THEN** compare l'etichetta "quota da rinnovare"

#### Scenario: Socio entra nell'area
- **WHEN** un socio con ruolo `socio` accede
- **THEN** vede solo le schede Bacheca, Eventi e I miei eventi, con la Bacheca selezionata

#### Scenario: Documenti nella bacheca
- **WHEN** un socio apre la Bacheca
- **THEN** sotto gli avvisi compare la sezione Documenti con i link raggruppati per categoria

#### Scenario: Proporre un'uscita
- **WHEN** un socio apre la scheda Eventi e preme "Proponi un'uscita"
- **THEN** compare il modulo di proposta e un collegamento "Torna agli eventi"

## ADDED Requirements

### Requirement: Stato della quota del socio
La testata dell'area soci e il menu del profilo SHALL mostrare lo stato della tessera del socio con la regola dello stato delle tessere (spec `solleciti-rinnovo`): "quota ✓" se è attiva, "quota in scadenza" se mancano da 0 a 30 giorni, "quota da rinnovare" se è scaduta o senza scadenza. Al passaggio del mouse SHALL dire la data di scadenza. L'etichetta MUST NOT dipendere dall'anno solare.

#### Scenario: Tessera di 12 mesi a cavallo d'anno
- **WHEN** il 14 dicembre 2026 un socio ha la tessera che scade il 28 gennaio 2027 e l'anno di quota vuoto
- **THEN** la testata mostra "quota ✓" e al passaggio del mouse "Tessera valida fino al 28/01/2027"

#### Scenario: Tessera in scadenza
- **WHEN** mancano 10 giorni alla scadenza della tessera
- **THEN** la testata mostra "quota in scadenza"

#### Scenario: Tessera scaduta
- **WHEN** la scadenza della tessera era ieri
- **THEN** la testata mostra "quota da rinnovare"

#### Scenario: Scadenza mancante
- **WHEN** il socio non ha la scadenza nel Libro Soci e l'ultimo anno di quota è quello corrente
- **THEN** la testata mostra "quota ✓" fino al 31 dicembre
