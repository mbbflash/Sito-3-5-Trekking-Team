# statistiche-uscite Specification

## Purpose

Mostrare al direttivo le presenze alle escursioni lette dal foglio Tre Quinti Wrapped, con totali, grafico e classifica, e aggiungere al foglio le uscite fatte sul sito che ancora mancano.

## Requirements

### Requirement: Lettura del foglio statistiche
Quando `FOGLIO_STATISTICHE_ID` e l'account di servizio sono configurati, il sistema SHALL leggere dal foglio "Tre Quinti Wrapped" le schede il cui nome inizia con "DatiEscursioni" seguito da un anno, con righe Socio, Nome maiuscolo, Data, Nome escursione, Ore, Km e Dislivello, accettando numeri con la virgola, e SHALL tenere il risultato in cache per 15 minuti. Senza configurazione la scheda Statistiche SHALL spiegare cosa manca, senza errori nel resto del pannello.

#### Scenario: Numero con virgola
- **WHEN** una riga ha "12,5" nella colonna Km
- **THEN** il sistema la legge come 12.5 km

#### Scenario: Foglio non configurato
- **WHEN** `FOGLIO_STATISTICHE_ID` non è impostato
- **THEN** la scheda Statistiche dice quale secret impostare e con chi condividere il foglio

### Requirement: Uscite rimandate o annullate escluse dalle statistiche
Il sistema SHALL escludere dalle statistiche le righe del foglio con "rimandata" o "annullata" nel nome dell'escursione e le uscite del sito con stato Rimandata o Annullata.

#### Scenario: Riga annullata nel foglio statistiche
- **WHEN** una riga del foglio ha "Pania [ANNULLATA]" come nome escursione
- **THEN** la riga non conta in nessun totale

### Requirement: Riepilogo e grafici
La scheda Statistiche SHALL permettere di scegliere un anno o tutti gli anni e di cercare per escursionista o uscita, e SHALL mostrare uscite, presenze, escursionisti, media per uscita, km, dislivello e ore totali, un grafico delle presenze per uscita, la classifica degli escursionisti ordinabile e l'elenco delle uscite.

#### Scenario: Cambio anno
- **WHEN** il direttivo sceglie il 2025
- **THEN** totali, grafico, classifica ed elenco mostrano solo le presenze del 2025

### Requirement: Curriculum del socio con presenze vere
Quando il foglio statistiche è configurato, la scheda del socio SHALL mostrare le presenze del foglio collegate al socio per nome (senza maiuscole e accenti, anche in ordine invertito) con ore, km e dislivello totali, oltre alle uscite fatte sul sito.

#### Scenario: Socio con presenze
- **WHEN** il direttivo apre la scheda di un socio con 8 righe nel foglio
- **THEN** il curriculum mostra 8 presenze con la somma di ore, km e dislivello

### Requirement: Uscite mancanti nel foglio
La scheda Statistiche SHALL elencare le escursioni del sito già passate, non rimandate né annullate, che non hanno righe nel foglio con la stessa data.

#### Scenario: Uscita passata non registrata
- **WHEN** un'escursione del sito si è svolta la settimana scorsa e il foglio non ha righe con quella data
- **THEN** compare tra le uscite da aggiungere al foglio

#### Scenario: Uscita futura
- **WHEN** un'escursione del sito è in programma
- **THEN** non compare tra le uscite da aggiungere

### Requirement: Aggiunta al foglio con anteprima e conferma
Con "Aggiungi al foglio" il sistema SHALL proporre le righe da scrivere (iscritti confermati, o tutti gli iscritti validi se nessuno è confermato, più presenti senza iscrizione aggiunti a mano, con ore, km e dislivello precompilati dall'uscita e modificabili) e SHALL scriverle nella scheda dell'anno solo dopo conferma, nello stesso formato delle righe esistenti, riusando la grafia dei nomi già presente nel foglio. Se manca la scheda dell'anno SHALL dirlo senza crearla.

#### Scenario: Scrittura confermata
- **WHEN** il direttivo conferma l'anteprima con 14 righe
- **THEN** il foglio ha 14 righe nuove nella scheda dell'anno e il registro del direttivo segna chi le ha scritte

#### Scenario: Persona già nel foglio
- **WHEN** un iscritto "mario rossi" compare già nel foglio come "Mario Rossi"
- **THEN** la riga nuova usa "Mario Rossi"

#### Scenario: Anno senza scheda
- **WHEN** l'uscita è del 2027 e il foglio non ha la scheda DatiEscursioni2027
- **THEN** il sito dice di creare la scheda e non scrive nulla
