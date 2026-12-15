## ADDED Requirements

### Requirement: Email a chi subentra dalla lista d'attesa
Quando una persona passa dalla lista d'attesa agli iscritti il sito SHALL mandarle un'email con titolo e data
dell'uscita e, se l'uscita chiede la conferma, la scadenza per confermare e il link alle uscite dell'area soci.

#### Scenario: Posto liberato con conferma
- **WHEN** un iscritto si toglie da un'uscita piena con conferma del subentro e il primo in coda è un socio
- **THEN** il socio riceve un'email "si è liberato un posto" con la scadenza della conferma e il link per confermare

#### Scenario: Ospite che subentra
- **WHEN** il primo in coda è un ospite
- **THEN** riceve un'email che gli dice che ora è iscritto, senza conferma da dare

### Requirement: Email per uscite annullate, rimandate o cambiate
Quando il direttivo segna un'uscita futura come Annullata o Rimandata, o ne cambia data, ora o ritrovo, il sito
SHALL mandare un'email agli iscritti non disdetti e a chi è in lista d'attesa, soci e ospiti. Quando l'uscita torna
in programma SHALL avvisare solo chi aveva ricevuto l'email di annullamento o rinvio. Le uscite in bozza o passate
SHALL NOT generare email.

#### Scenario: Uscita annullata
- **WHEN** il direttivo annulla un'uscita con 12 iscritti e 2 in coda
- **THEN** 14 persone ricevono un'email che dice che l'uscita è annullata

#### Scenario: Cambio dell'ora
- **WHEN** il direttivo sposta la partenza dalle 8:00 alle 7:30
- **THEN** gli iscritti ricevono un'email con la nuova ora, la data e il ritrovo aggiornati

#### Scenario: Ripensamento
- **WHEN** il direttivo annulla un'uscita e la rimette in programma prima che gli avvisi siano partiti
- **THEN** l'avviso di annullamento non parte e nessuno riceve email

### Requirement: Invio degli avvisi entro i limiti
Gli avvisi SHALL partire subito dopo l'azione che li crea, al massimo 20 per volta, e i restanti a ogni giro orario,
rispettando il limite di 400 email in 24 ore condiviso con le email di primo accesso. Il testo SHALL usare i dati
dell'uscita al momento dell'invio e due avvisi uguali in coda per la stessa persona SHALL diventare uno.

#### Scenario: Due modifiche ravvicinate
- **WHEN** il direttivo cambia l'ora e poco dopo il ritrovo, prima dell'invio
- **THEN** ogni iscritto riceve una sola email con ora e ritrovo nuovi
