## MODIFIED Requirements

### Requirement: Invio degli avvisi entro i limiti
Gli avvisi SHALL partire subito dopo l'azione che li crea, al massimo 20 per volta, e i restanti a ogni giro orario,
rispettando il limite di email in 24 ore impostato dal direttivo, condiviso con le email di primo accesso. Il testo SHALL usare i dati
dell'uscita al momento dell'invio e due avvisi uguali in coda per la stessa persona SHALL diventare uno.

#### Scenario: Due modifiche ravvicinate
- **WHEN** il direttivo cambia l'ora e poco dopo il ritrovo, prima dell'invio
- **THEN** ogni iscritto riceve una sola email con ora e ritrovo nuovi

### Requirement: Email di chi non ha un account entro un tetto
Delle email permesse in 24 ore, al massimo 150 SHALL essere avviate da chi non ha un account (domanda di adesione, iscrizione e disdetta di un ospite). Oltre, quelle email SHALL restare in coda e partire più tardi, senza fermare le email ai soci e gli avvisi sulle uscite.

#### Scenario: Tetto raggiunto
- **WHEN** nelle ultime 24 ore sono partite 150 email avviate da ospiti e un socio si iscrive
- **THEN** la conferma del socio parte subito e quella di un nuovo ospite resta in coda

### Requirement: Limite giornaliero su tutte le email
Il limite di email in 24 ore impostato dal direttivo SHALL contare ogni email partita dal sito, comprese quelle che non stanno in una coda
(promemoria delle presenze, avviso degli errori, riepilogo settimanale, email di prova).

#### Scenario: Riepiloghi già partiti
- **WHEN** nelle ultime 24 ore sono già partite tante email quante ne permette il limite, tra code e riepiloghi
- **THEN** gli avvisi in coda aspettano e nessuna email in più parte
