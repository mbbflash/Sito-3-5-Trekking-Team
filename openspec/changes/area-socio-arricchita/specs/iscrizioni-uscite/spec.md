## MODIFIED Requirements

### Requirement: Le mie uscite
`GET /api/mie` SHALL restituire tutte le iscrizioni del socio con i dati dell'uscita, compresi tipo, difficoltà, km e dislivello, e per ognuna se conta come uscita fatta. L'interfaccia SHALL mostrare in cima il numero di uscite fatte, i km e i metri di salita sommati sulle escursioni fatte che li indicano e quante uscite sono in programma; sotto, le uscite fatte per anno e i traguardi; poi l'elenco delle iscrizioni.

#### Scenario: Storico
- **WHEN** il socio apre "Le mie uscite"
- **THEN** vede quante uscite ha fatto, i km e i metri di salita, a quante è iscritto e le uscite per anno

#### Scenario: Uscita senza chilometri
- **WHEN** il socio ha fatto un'escursione senza km né dislivello indicati
- **THEN** l'uscita conta tra le fatte ma non aggiunge km né metri di salita

#### Scenario: Senza rete
- **WHEN** il socio apre "Le mie uscite" senza segnale
- **THEN** vede storico e traguardi dall'ultima copia salvata, con l'avviso offline

## ADDED Requirements

### Requirement: Uscite fatte del socio
Un'uscita SHALL contare come fatta per il socio con la stessa regola delle "uscite fatte" dell'elenco iscritti del direttivo: uscita passata, non rimandata né annullata, iscrizione non in coda né disdetta e, nelle uscite in cui il direttivo ha confermato qualcuno, solo con la conferma.

#### Scenario: Uscita annullata
- **WHEN** il socio era iscritto a un'uscita passata poi annullata
- **THEN** l'uscita resta nell'elenco ma non conta tra le fatte né nei km

#### Scenario: Stesso numero del direttivo
- **WHEN** il direttivo vede accanto al socio 12 uscite fatte nell'elenco iscritti
- **THEN** il socio in "Le mie uscite" vede 12 uscite fatte

### Requirement: Traguardi personali
"Le mie uscite" SHALL mostrare otto traguardi calcolati dalle uscite fatte: "Primo evento" (1 evento), "10 eventi", "25 eventi", "100 km" in totale, "1.000 m in un giorno" (un'escursione con almeno 1.000 m di dislivello), "Prima EE" (un'escursione Difficile o EE), "Quattro stagioni" e "5 volte con l'auto" (5 eventi fatti con la propria auto). I raggiunti SHALL essere evidenziati, gli altri in grigio con quanto manca. Il sistema MUST NOT mostrare classifiche né confronti tra soci.

#### Scenario: Traguardo raggiunto
- **WHEN** il socio ha fatto la sua decima uscita
- **THEN** il traguardo "10 eventi" è evidenziato

#### Scenario: Traguardo da raggiungere
- **WHEN** il socio ha fatto 7 uscite
- **THEN** "10 eventi" è in grigio con "ancora 3"

### Requirement: Numeri sulle auto
"Le mie uscite" SHALL mostrare, sulle uscite fatte, quante volte il socio è venuto con la sua auto e quanti posti liberi ha offerto in tutto, e sulle escursioni fatte quante volte è venuto in auto con altri (senza la sua auto, dal ritrovo) e quante è andato direttamente alla partenza. Questi numeri MUST NOT contenere nomi di altri soci né la composizione delle auto decisa dal direttivo.

#### Scenario: Autista e passeggero
- **WHEN** il socio ha fatto due escursioni con la sua auto offrendo 3 e 2 posti, una senza auto dal ritrovo e una andando alla partenza
- **THEN** vede 2 volte con la sua auto, 5 posti offerti, 1 volta in auto con altri e 1 volta direttamente alla partenza

### Requirement: Traguardo delle quattro stagioni
"Quattro stagioni" SHALL essere raggiunto con almeno un'escursione fatta in ognuna delle stagioni, anche in anni diversi: inverno da dicembre a febbraio, primavera da marzo a maggio, estate da giugno ad agosto, autunno da settembre a novembre. Finché manca, SHALL indicare le stagioni mancanti.

#### Scenario: Manca l'autunno
- **WHEN** il socio ha fatto escursioni a gennaio, aprile e luglio ma nessuna da settembre a novembre
- **THEN** "Quattro stagioni" non è raggiunto e indica che manca l'autunno

### Requirement: Preferenze nel modulo di iscrizione
Il modulo di iscrizione di un socio a un'uscita a cui non è ancora iscritto SHALL partire dalle sue preferenze per le auto del Profilo (auto sì o no e posti liberi); il socio SHALL poterle cambiare per quella sola uscita senza toccare le preferenze. Senza preferenze SHALL restare il comportamento di oggi (senza auto, 3 posti proposti se spunta l'auto).

#### Scenario: Iscrizione precompilata
- **WHEN** un socio con "Di solito vengo con la mia auto" e 3 posti apre il modulo di iscrizione a una nuova uscita
- **THEN** la casella dell'auto è spuntata e i posti sono 3

#### Scenario: Cambio per una sola uscita
- **WHEN** lo stesso socio toglie l'auto nel modulo e si iscrive
- **THEN** l'iscrizione è senza auto e nel Profilo la preferenza resta "Di solito vengo con la mia auto"

#### Scenario: Iscrizione già fatta
- **WHEN** il socio riapre il modulo di un'uscita a cui è già iscritto senza auto
- **THEN** il modulo mostra la scelta dell'iscrizione, non la preferenza

#### Scenario: Socio senza preferenze
- **WHEN** un socio che non ha mai impostato le preferenze apre il modulo di iscrizione
- **THEN** la casella dell'auto non è spuntata

### Requirement: Auto salvate delle uscite passate
Una volta al giorno il sistema SHALL salvare, per ogni uscita passata non rimandata né annullata e non ancora salvata, le auto formate con le stesse regole degli equipaggi automatici del direttivo (iscritti non in coda né disdetti, in ordine di iscrizione, passaggi per l'uscita e abituali). Si SHALL salvare solo chi viaggia con chi tra soci; gli ospiti MUST NOT essere salvati. Un'uscita salvata MUST NOT essere ricalcolata.

#### Scenario: Uscita di ieri
- **WHEN** ieri c'è stata un'escursione con un autista socio e due passeggeri soci
- **THEN** dopo la pulizia notturna risultano salvate due coppie autista e passeggero per quell'uscita

#### Scenario: Uscite precedenti al salvataggio
- **WHEN** la prima pulizia notturna trova uscite passate mai salvate
- **THEN** le salva ricostruendo le auto con i passaggi abituali di quel momento

### Requirement: Compagni di viaggio
"Le mie uscite" SHALL mostrare fino a tre compagni di viaggio con cui il socio ha condiviso più volte l'auto nelle uscite fatte da entrambi, con nome e iniziale del cognome e quante volte, e il numero di soci diversi con cui ha viaggiato. Chi ha scelto di non comparire o non è più attivo SHALL comparire come "un'altra persona", senza nome. Non SHALL comparire la composizione delle auto di una singola uscita.

#### Scenario: Compagni più frequenti
- **WHEN** il socio ha viaggiato 6 volte con una socia e 4 con un socio
- **THEN** vede "Giulia R., 6 volte" e "Paolo B., 4 volte" e quanti soci diversi in tutto

#### Scenario: Chi non vuole comparire
- **WHEN** il compagno più frequente ha scelto di non comparire
- **THEN** al suo posto compare "un'altra persona, 6 volte" e il suo nome non è nella risposta del server

### Requirement: Non comparire tra i compagni di viaggio
Nel Profilo il socio SHALL poter scegliere "Non mostrare il mio nome tra i compagni di viaggio degli altri soci"; la scelta SHALL valere subito, anche con il foglio soci collegato.

#### Scenario: Scelta di non comparire
- **WHEN** un socio attiva la scelta e salva
- **THEN** negli storici degli altri soci compare come "un'altra persona"
