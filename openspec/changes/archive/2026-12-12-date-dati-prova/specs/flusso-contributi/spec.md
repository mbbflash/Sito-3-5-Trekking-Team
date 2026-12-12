## ADDED Requirements

### Requirement: Dati di prova con date relative
I dati di prova in `seed.sql` SHALL contenere almeno un'uscita futura con iscrizioni aperte qualunque sia il giorno in
cui vengono caricati, calcolando le date dal giorno del caricamento. I test SHALL NOT dipendere da date fisse che
scadono.

#### Scenario: Database locale creato oggi
- **WHEN** qualcuno esegue `npm run db:local` in un giorno qualsiasi
- **THEN** il database ha la "Cena di fine anno" nei prossimi cinque giorni con le iscrizioni aperte

#### Scenario: Test dell'iscrizione dell'ospite
- **WHEN** girano i test end-to-end
- **THEN** il test dell'iscrizione alla cena viene eseguito, senza essere saltato
