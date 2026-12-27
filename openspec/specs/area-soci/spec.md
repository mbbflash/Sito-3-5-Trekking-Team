# area-soci Specification

## Purpose
Spazio riservato ai soci autenticati: bacheca, uscite, storico, proposte, documenti e profilo.

## Requirements

### Requirement: Schede dell'area soci
L'area soci SHALL mostrare tre schede: Bacheca, Eventi e I miei eventi. Nella testata SHALL mostrare il saluto con il nome e lo stato della quota dell'anno corrente ("quota ✓" o "da rinnovare"); Profilo ed Esci stanno nel pulsante profilo della barra. La Bacheca SHALL includere in fondo la sezione Documenti; la scheda Eventi SHALL includere in cima un invito con il pulsante "Proponi un'uscita", che apre il modulo di proposta con un collegamento per tornare agli eventi.
#### Scenario: Quota scaduta
- **WHEN** `quota_anno` è minore dell'anno corrente
- **THEN** compare l'etichetta "quota <anno> da rinnovare"

#### Scenario: Socio entra nell'area
- **WHEN** un socio con ruolo `socio` accede
- **THEN** vede solo le schede Bacheca, Eventi e I miei eventi, con la Bacheca selezionata

#### Scenario: Documenti nella bacheca
- **WHEN** un socio apre la Bacheca
- **THEN** sotto gli avvisi compare la sezione Documenti con i link raggruppati per categoria

#### Scenario: Proporre un'uscita
- **WHEN** un socio apre la scheda Eventi e preme "Proponi un'uscita"
- **THEN** compare il modulo di proposta e un collegamento "Torna agli eventi"

### Requirement: Bacheca
La bacheca SHALL mostrare il link al gruppo Telegram dei soci e gli ultimi 30 avvisi pubblicati dal direttivo (`GET /api/avvisi`).

#### Scenario: Nessun avviso
- **WHEN** non ci sono avvisi
- **THEN** compare "Nessun avviso in bacheca."

### Requirement: Proposte
Un socio SHALL poter inviare una proposta di uscita o attività con titolo, periodo e descrizione (`POST /api/proposte`); titolo e descrizione SHALL essere obbligatori.

#### Scenario: Invio proposta
- **WHEN** il socio invia titolo e descrizione
- **THEN** la proposta è visibile al direttivo nella scheda Proposte

### Requirement: Documenti
La scheda Documenti SHALL elencare i link (https) caricati dal direttivo raggruppati per categoria.

#### Scenario: Apertura documento
- **WHEN** il socio clicca un documento
- **THEN** il link si apre in una nuova scheda

### Requirement: Profilo
Il socio SHALL poter aggiornare il proprio telefono, cambiare o impostare la password e vedere i propri metodi di accesso (password, Google con l'email dell'account collegato), con le azioni "Collega Google" e "Scollega"; nome, email, ruolo, tessera e quota SHALL essere modificabili solo dal direttivo.

#### Scenario: Cambio telefono
- **WHEN** il socio salva un nuovo numero
- **THEN** il numero è visibile al direttivo negli elenchi iscritti

#### Scenario: Metodi di accesso
- **WHEN** un socio con password e Google apre il Profilo
- **THEN** vede entrambi i metodi, con l'email dell'account Google collegato e il pulsante "Scollega"

### Requirement: Rinnovo della tessera con ricevuta
Con il rinnovo dal sito acceso, il Profilo di un socio SHALL mostrare la sezione "Quota e rinnovo" con scadenza della tessera, dati per il bonifico
(IBAN e causale), link PayPal se attivo, scelta tra partecipante e sostenitore e caricamento della ricevuta (PDF, JPG,
PNG o WebP fino a 5 MB), obbligatoria per inviare. Dopo l'invio SHALL mostrare la data e lo stato del rinnovo. La
sezione SHALL NOT comparire a chi non è socio.

#### Scenario: Invio della ricevuta di rinnovo
- **WHEN** un socio con tessera in scadenza sceglie partecipante, carica un PDF valido e preme "Invia la ricevuta"
- **THEN** la sezione mostra "Ricevuta inviata" con la data di oggi e "il direttivo la sta controllando"

#### Scenario: Tessera ancora valida
- **WHEN** un socio con tessera attiva apre il Profilo
- **THEN** la sezione mostra la scadenza e permette di rinnovare in anticipo

#### Scenario: Rinnovo senza ricevuta
- **WHEN** un socio preme "Invia la ricevuta" senza aver scelto un file
- **THEN** il sito chiede di caricare la ricevuta e non invia nulla

### Requirement: Un solo rinnovo da controllare per socio
Un nuovo invio SHALL sostituire il rinnovo dello stesso socio ancora da controllare, ricevuta compresa.

#### Scenario: Secondo invio prima del controllo
- **WHEN** un socio invia una nuova ricevuta mentre la precedente è ancora da controllare
- **THEN** il direttivo vede un solo rinnovo da controllare, con la ricevuta nuova

### Requirement: Invito a rinnovare in Bacheca
Con il rinnovo dal sito acceso, quando la tessera del socio è in scadenza o scaduta la Bacheca SHALL mostrare in alto il riquadro "Rinnova la tessera"
con la scadenza e il link alla sezione "Quota e rinnovo" del Profilo; se c'è un rinnovo da controllare il riquadro
SHALL dire che la ricevuta è stata inviata e che il direttivo la sta controllando. Il bollino "quota in scadenza" o
"quota da rinnovare" SHALL portare alla stessa sezione.

#### Scenario: Tessera scaduta
- **WHEN** un socio con tessera scaduta apre la Bacheca
- **THEN** in alto compare "Rinnova la tessera" con il pulsante che apre la sezione "Quota e rinnovo" del Profilo

#### Scenario: Ricevuta già inviata
- **WHEN** un socio con tessera scaduta ha già inviato la ricevuta, non ancora controllata
- **THEN** il riquadro dice che la ricevuta è arrivata e il direttivo la sta controllando

### Requirement: Il tuo calendario
La scheda "I miei eventi" SHALL mostrare, se la funzione `calendario_personale` è accesa, la card "Il tuo calendario": senza link offre "Crea il mio calendario"; con il link offre "Google Calendar", "Apple e Outlook" (indirizzo `webcal://`), "Copia link", "Cambia link" (con conferma, il vecchio smette di funzionare) e "Disattiva".

#### Scenario: Primo uso
- **WHEN** il socio preme "Crea il mio calendario"
- **THEN** compaiono i pulsanti per aggiungerlo e copiarlo

#### Scenario: Funzione spenta
- **WHEN** il direttivo spegne la funzione
- **THEN** la card non compare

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

### Requirement: Area soci compatta
L'area soci SHALL avere il menu Bacheca, Eventi, I miei eventi, Traguardi; "I miei eventi" SHALL contenere solo iscrizioni, calendario personale e Porta un amico; "Traguardi" SHALL contenere anno, statistiche, livello, badge, sfide e passaporto. Il profilo SHALL essere diviso in sezioni apribili.

#### Scenario: Menu
- **WHEN** un socio entra nell'area soci
- **THEN** vede le voci Bacheca, Eventi, I miei eventi e Traguardi

#### Scenario: Niente doppioni
- **WHEN** un socio apre "I miei eventi" o "Traguardi"
- **THEN** non trova "Com'è andata?" né l'obiettivo di gruppo, che restano in Bacheca

#### Scenario: Iscrizioni lunghe
- **WHEN** un socio ha più di 10 iscrizioni
- **THEN** ne vede 10 e un pulsante "Mostra tutto"

#### Scenario: Badge
- **WHEN** un socio apre "Traguardi"
- **THEN** vede i badge presi e un pulsante per mostrare anche gli altri

#### Scenario: Profilo
- **WHEN** un socio apre il profilo
- **THEN** le sezioni sono righe che si aprono e solo "I tuoi dati" è aperta

### Requirement: Il giorno dell'uscita in Bacheca
Dalle 14 del giorno prima a fine giornata (ora italiana) la Bacheca SHALL mostrare in cima la scheda "Il giorno
dell'uscita" per ogni uscita non annullata né rimandata a cui il socio ha il posto (non in coda, non disdetto), con
"Domani" o "Oggi", titolo, ora e ritrovo (o partenza diretta), link a Maps, la sua auto, link all'evento e contatto
del giorno se c'è. SHALL aprirsi anche offline. Con la funzione "Il giorno dell'uscita in Bacheca" spenta SHALL NOT
comparire.

#### Scenario: Il pomeriggio prima
- **WHEN** alle 15 del giorno prima un socio iscritto apre la Bacheca
- **THEN** in cima trova "Domani" con ora e ritrovo dell'uscita e il link a Maps

#### Scenario: Troppo presto
- **WHEN** alle 11 del giorno prima il socio apre la Bacheca
- **THEN** la scheda non compare

#### Scenario: In lista d'attesa
- **WHEN** il socio è ancora in lista d'attesa per l'uscita di domani
- **THEN** la scheda non compare

#### Scenario: Uscita annullata
- **WHEN** il direttivo ha annullato l'uscita di domani
- **THEN** la scheda non compare

#### Scenario: Contatto del giorno
- **WHEN** il direttivo ha scritto "Marco 333 1234567" come contatto
- **THEN** l'iscritto lo vede nella scheda con il numero chiamabile, e l'elenco pubblico degli eventi non lo contiene

### Requirement: Lista dello zaino
Nella scheda del giorno di un'escursione il socio SHALL trovare "Il tuo zaino", la lista da spuntare della stagione
dell'uscita (inverno da dicembre, primavera da marzo, estate da giugno, autunno da settembre). Le spunte SHALL restare
solo sul dispositivo e sparire dopo l'uscita. Gli eventi non escursioni SHALL NOT avere la lista, né la funzione
"Lista dello zaino" spenta.

#### Scenario: Spunta che resta
- **WHEN** il socio spunta "Giacca impermeabile" e riapre la Bacheca più tardi sullo stesso telefono
- **THEN** la voce è ancora spuntata, e il server non ha ricevuto nulla

#### Scenario: Stagione dalla data
- **WHEN** l'escursione è il 10 gennaio
- **THEN** la lista è quella dell'inverno

#### Scenario: Cena sociale
- **WHEN** l'uscita di domani è un evento e non un'escursione
- **THEN** la scheda del giorno compare senza la lista dello zaino

### Requirement: Se serve aiuto nella scheda del giorno
Con la funzione "Uscita senza rete" accesa, la scheda "Il giorno dell'uscita" SHALL avere la sezione "Se serve aiuto"
con la chiamata al 112 e "Manda la mia posizione", che legge il GPS e apre un SMS con coordinate e link a Maps,
indirizzato al contatto del giorno se ha un numero, lasciando a schermo le coordinate da copiare. La posizione SHALL NOT
essere inviata al sito e tutto SHALL funzionare senza internet.

#### Scenario: Socio in difficoltà senza rete dati
- **WHEN** un socio senza internet preme "Manda la mia posizione" e il contatto del giorno è "Marco 333 1234567"
- **THEN** si apre un SMS a 3331234567 con le sue coordinate e il link a Maps, e il sito non riceve nulla

#### Scenario: GPS negato
- **WHEN** il socio nega l'accesso alla posizione
- **THEN** il sito spiega come consentirlo e lascia comunque il 112 e il contatto del giorno

### Requirement: Diario scritto senza rete
Con il diario acceso, senza rete il socio SHALL poter salvare la nota del diario di un'uscita del giorno o passata:
la nota SHALL comparire subito con l'indicazione "Si salva quando torna la rete" ed essere inviata dalla coda delle
azioni senza rete.

#### Scenario: Nota in vetta
- **WHEN** un socio senza segnale scrive "Vista fino al mare" nel diario dell'uscita di oggi
- **THEN** la nota compare sotto l'uscita con "Si salva quando torna la rete" e parte al ritorno del segnale

### Requirement: Errore visibile al posto di dati vuoti
Se il database non risponde, il Profilo e lo scarico dei propri dati SHALL dare un errore, mai dati vuoti o incompleti presentati come veri.

#### Scenario: Scarico durante un guasto
- **WHEN** il socio scarica i propri dati e una lettura non riesce
- **THEN** riceve un errore e non un file incompleto

### Requirement: Un solo telefono dal contatto del giorno
Se il contatto del giorno contiene più numeri, la chiamata e l'SMS della posizione SHALL usare il primo.

#### Scenario: Due telefoni
- **WHEN** il contatto del giorno è "Mario 333 1234567 / 338 7654321"
- **THEN** la chiamata e l'SMS vanno al 3331234567

### Requirement: Prossimo obiettivo con il nome giusto
In Bacheca il prossimo obiettivo SHALL nominare il grado del badge che manca, non quello già preso.

#### Scenario: Badge a gradi
- **WHEN** un socio ha 22 uscite e il badge delle 10
- **THEN** legge "ancora 3 per il badge “25 uscite”"

### Requirement: Iscrizioni a uscite annullate o rimandate
Nella scheda Uscite, su un'uscita annullata il socio iscritto o in lista d'attesa SHALL leggere "Uscita annullata,
non devi fare nulla" e SHALL NOT vedere "Annulla iscrizione", "Esci dalla lista d'attesa" o la conferma del posto. Su
una rimandata l'iscrizione SHALL restare valida e annullabile. In "Le mie uscite" un'uscita annullata o rimandata
SHALL avere l'etichetta del suo stato al posto di "in programma".

#### Scenario: Iscritto a un'uscita annullata
- **WHEN** un socio iscritto apre la scheda Uscite e l'uscita è annullata
- **THEN** vede "Uscita annullata, non devi fare nulla" e nessun pulsante "Annulla iscrizione"

#### Scenario: Le mie uscite
- **WHEN** il socio apre "Le mie uscite" con un'iscrizione a un'uscita futura annullata
- **THEN** l'uscita ha l'etichetta "annullata" e non "in programma"
