## ADDED Requirements

### Requirement: Le email che ricevi
Il Profilo SHALL avere la sezione "Le email che ricevi" con due interruttori salvati subito: "Promemoria la sera prima"
(acceso di partenza) e "Nuovi eventi, il lunedì" (spento di partenza). Un interruttore SHALL comparire solo se la
funzione corrispondente del sito è accesa. La sezione SHALL dire che conferme, disdette, cambi di programma, lista
d'attesa e comunicazioni del direttivo arrivano sempre.

#### Scenario: Promemoria spento
- **WHEN** il socio spegne "Promemoria la sera prima"
- **THEN** la sera prima delle sue uscite non riceve il promemoria, ma riceve ancora l'avviso se l'uscita viene annullata

#### Scenario: Riepilogo acceso
- **WHEN** il socio accende "Nuovi eventi, il lunedì"
- **THEN** dal lunedì successivo riceve il riepilogo quando ci sono eventi nuovi

### Requirement: Diario delle uscite
Con la funzione "Diario" accesa, in "I miei eventi" il socio SHALL poter scrivere, cambiare e cancellare una nota
privata di al massimo 500 caratteri per ogni uscita a cui era iscritto (non in lista d'attesa, non disdetto), dal
giorno dell'uscita in poi. La nota SHALL comparire sotto il titolo dell'uscita e restare disponibile anche senza rete
come le iscrizioni. Il sito SHALL rifiutare la nota per un'uscita futura o a cui il socio non era iscritto.

#### Scenario: Nota dopo l'uscita
- **WHEN** il socio scrive "Sentiero fangoso, rifare in primavera" per un'uscita fatta
- **THEN** la nota compare sotto quell'uscita in "I miei eventi"

#### Scenario: Uscita futura
- **WHEN** il socio prova a scrivere una nota per un'uscita della settimana prossima
- **THEN** il sito rifiuta e il comando non compare
