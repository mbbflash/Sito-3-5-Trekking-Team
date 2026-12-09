## MODIFIED Requirements

### Requirement: Schede dell'area soci
L'area soci SHALL mostrare tre schede: Bacheca, Uscite e Le mie uscite. Nella testata SHALL mostrare il saluto con il nome, lo stato della quota dell'anno corrente ("quota ✓" o "da rinnovare"), un pulsante Profilo e un pulsante Esci. La Bacheca SHALL includere in fondo la sezione Documenti; la scheda Uscite SHALL includere in cima un invito con il pulsante "Proponi un'uscita", che apre il modulo di proposta con un collegamento per tornare alle uscite.

#### Scenario: Quota scaduta
- **WHEN** `quota_anno` è minore dell'anno corrente
- **THEN** compare l'etichetta "quota <anno> da rinnovare"

#### Scenario: Socio entra nell'area
- **WHEN** un socio con ruolo `socio` accede
- **THEN** vede solo le schede Bacheca, Uscite e Le mie uscite, con la Bacheca selezionata

#### Scenario: Documenti nella bacheca
- **WHEN** un socio apre la Bacheca
- **THEN** sotto gli avvisi compare la sezione Documenti con i link raggruppati per categoria

#### Scenario: Proporre un'uscita
- **WHEN** un socio apre la scheda Uscite e preme "Proponi un'uscita"
- **THEN** compare il modulo di proposta e un collegamento "Torna alle uscite"
