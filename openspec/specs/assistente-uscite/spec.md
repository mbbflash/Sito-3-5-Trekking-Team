# assistente-uscite Specification

## Purpose

Aiutare il direttivo a scegliere il percorso della prossima uscita, proponendo i percorsi delle schede tecniche con un punteggio calcolato da regole fisse, come faceva la vecchia app direttivo.

## Requirements

### Requirement: Lettura delle schede tecniche
Quando `FOGLIO_SCHEDE_ID` e l'account di servizio sono configurati, il sistema SHALL leggere in sola lettura il foglio delle schede tecniche (nome, difficoltà, dislivello, durata anche con minuti, quota massima, ritrovo, descrizione), unendo per nome lo stesso percorso presente in più anni, con cache di 15 minuti. Senza configurazione la scheda Prossima uscita SHALL spiegare cosa manca.

#### Scenario: Durata con minuti
- **WHEN** una scheda indica la durata "5h30"
- **THEN** il percorso ha durata 5,5 ore

#### Scenario: Stesso percorso in più anni
- **WHEN** il foglio ha lo stesso percorso nelle schede di due anni
- **THEN** l'assistente lo mostra una volta sola

### Requirement: Filtri della scelta
La scheda Prossima uscita SHALL permettere di indicare la data prevista, la difficoltà massima, il dislivello e la durata massimi, il punto di ritrovo e se escludere i percorsi fatti negli ultimi 12 mesi.

#### Scenario: Difficoltà massima
- **WHEN** il direttivo sceglie difficoltà massima E
- **THEN** i percorsi EE non vengono proposti

### Requirement: Punteggio motivato
Il sistema SHALL dare a ogni percorso un punteggio da 0 a 100 calcolato con regole fisse nel codice (quota adatta alla stagione della data prevista, tempo dall'ultima volta, partecipazione media rispetto alle altre uscite, varietà di difficoltà rispetto alle ultime uscite) e SHALL mostrarne le motivazioni. Il sistema MUST NOT usare servizi esterni di intelligenza artificiale.

#### Scenario: Quota alta d'inverno
- **WHEN** la data prevista è a gennaio e il percorso supera i 1500 m di quota
- **THEN** il punteggio scende e la motivazione cita il rischio di neve

### Requirement: Percorsi da recuperare
Un percorso la cui ultima uscita negli ultimi 18 mesi è stata rimandata o annullata e non ancora rifatta SHALL ricevere 20 punti in più con la motivazione "da recuperare", senza superare 100; stagione e quota continuano a pesare.

#### Scenario: Uscita rimandata da recuperare
- **WHEN** l'ultima uscita su un percorso, 3 mesi fa, è stata annullata
- **THEN** il percorso riceve 20 punti in più con la motivazione "da recuperare"

### Requirement: Incrocio con presenze e uscite in programma
Il sistema SHALL usare le uscite del sito e le presenze salvate sul sito, comprese quelle importate dallo storico, per
date e partecipazione; un percorso con un'uscita del sito in programma SHALL risultare "già in programma".

#### Scenario: Uscita già in programma
- **WHEN** un percorso ha un'uscita del sito con data futura
- **THEN** l'assistente lo segna come già in programma

#### Scenario: Statistiche non disponibili
- **WHEN** il foglio statistiche non è configurato
- **THEN** l'assistente usa lo stesso le presenze del sito

### Requirement: Annuncio pronto
Per ogni proposta il sistema SHALL mostrare dati tecnici, ritrovo, descrizione, uscite passate e un pulsante "Copia annuncio" con un testo pronto per Telegram, WhatsApp o email; SHALL mostrare anche la tabella "Tutti i percorsi" con l'esito di ognuno.

#### Scenario: Copia annuncio
- **WHEN** il direttivo preme "Copia annuncio" su una proposta
- **THEN** negli appunti c'è un testo con nome, data prevista, difficoltà, dislivello, durata e ritrovo
