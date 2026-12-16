## ADDED Requirements

### Requirement: Limite giornaliero su tutte le email
Il limite di 400 email in 24 ore SHALL contare ogni email partita dal sito, comprese quelle che non stanno in una coda
(promemoria delle presenze, avviso degli errori, riepilogo settimanale, email di prova).

#### Scenario: Riepiloghi già partiti
- **WHEN** nelle ultime 24 ore sono già partite 400 email tra code e riepiloghi
- **THEN** gli avvisi in coda aspettano e nessuna email in più parte

### Requirement: Avvisi urgenti prima del riepilogo
Nello stesso invio il sito SHALL spedire prima le conferme, poi gli avvisi agli iscritti e per ultimo il riepilogo
"Nuovi eventi".

#### Scenario: Lunedì con un subentro
- **WHEN** il riepilogo del lunedì e un avviso di annullamento sono in coda e c'è posto per una sola email
- **THEN** parte l'avviso; il riepilogo parte al giro successivo

### Requirement: Avvisi di uscite non più in programma
Gli avvisi di cambio di orario o ritrovo e di subentro MUST NOT partire se, al momento dell'invio, l'uscita è annullata
o rimandata.

#### Scenario: Cambio di orario e poi annullamento
- **WHEN** il direttivo cambia l'orario e poco dopo annulla l'uscita, prima dell'invio
- **THEN** gli iscritti ricevono solo l'avviso di annullamento
