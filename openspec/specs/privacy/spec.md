# privacy Specification

## Purpose

Informativa privacy, sintesi dello statuto e pulizia periodica dei dati personali scaduti, perché il sito tratti i dati dei soci e degli ospiti secondo il GDPR.

## Requirements

### Requirement: Informativa privacy pubblica
Il sito SHALL avere una pagina pubblica `/privacy` con l'informativa ai sensi dell'art. 13 GDPR: titolare (Tre Quinti Trekking APS, codice fiscale e contatti), dati trattati per adesione, iscrizione degli ospiti, area soci e proposte, finalità e basi giuridiche, tempi di conservazione, fornitori che trattano i dati, diritti dell'interessato e modo per esercitarli, uso del solo cookie tecnico di sessione.

#### Scenario: Visitatore apre l'informativa
- **WHEN** un visitatore senza login apre `/privacy`
- **THEN** vede l'informativa completa con la data dell'ultimo aggiornamento

#### Scenario: Informativa offline
- **WHEN** l'app installata è senza rete e la pagina è già stata visitata
- **THEN** l'informativa si apre lo stesso, perché è un contenuto fisso della pagina

#### Scenario: Dati anagrafici dell'adesione
- **WHEN** un visitatore legge la sezione sull'adesione dell'informativa
- **THEN** trova l'elenco dei dati anagrafici chiesti dal modulo, a cosa servono (libro soci, RUNTS, assicurazione), che vengono copiati nel foglio Google del direttivo e per quanto restano sul sito

### Requirement: Statuto consultabile
Il sito SHALL avere una pagina pubblica `/statuto` con una sintesi dello scopo dell'associazione e i link ai documenti Google dello statuto e del regolamento escursioni, gli stessi usati dal modulo di tesseramento.

#### Scenario: Apertura dello statuto
- **WHEN** un visitatore preme "Leggi lo statuto" nella pagina `/statuto`
- **THEN** si apre in una nuova scheda il documento Google dello statuto

### Requirement: Caratteri senza servizi terzi
Le pagine del sito MUST caricare i caratteri tipografici solo dall'origine del sito (`/fonts/`) e MUST NOT contattare Google Fonts o altri servizi esterni per stili o caratteri.

#### Scenario: Prima visita
- **WHEN** un visitatore apre la home per la prima volta
- **THEN** il browser non fa richieste a `fonts.googleapis.com` né a `fonts.gstatic.com`

### Requirement: Cancellazione automatica dei dati scaduti
Una volta al giorno il Worker SHALL cancellare le iscrizioni degli ospiti a uscite terminate da più di 12 mesi, le richieste di adesione rifiutate da più di 12 mesi con la loro ricevuta, i solleciti di rinnovo più vecchi di 24 mesi e le righe del registro del direttivo più vecchie di 24 mesi. Le iscrizioni dei soci e i conteggi dei numeri della comunità non vengono toccati.

#### Scenario: Ospite di un'uscita vecchia
- **WHEN** un ospite si è iscritto a un'uscita avvenuta 13 mesi fa
- **THEN** alla pulizia giornaliera la sua iscrizione con nome, email e telefono viene cancellata

#### Scenario: Socio di un'uscita vecchia
- **WHEN** un socio ha partecipato a un'uscita avvenuta 13 mesi fa
- **THEN** la sua iscrizione resta e compare ancora in "Le mie uscite"

#### Scenario: Sollecito vecchio
- **WHEN** un sollecito è stato registrato 25 mesi fa
- **THEN** alla pulizia giornaliera viene cancellato

### Requirement: Svuotamento delle richieste approvate
Una volta al giorno il Worker SHALL svuotare i campi anagrafici (luogo e data di nascita, residenza, codice fiscale, telefono) e cancellare la ricevuta delle richieste approvate da più di 12 mesi. Le richieste non ancora copiate nel foglio Google MUST NOT essere toccate.

#### Scenario: Richiesta approvata da 13 mesi
- **WHEN** una richiesta è stata approvata 13 mesi fa e copiata nel foglio Google
- **THEN** alla pulizia giornaliera luogo e data di nascita, residenza, codice fiscale e telefono diventano vuoti e la ricevuta sparisce da R2, mentre nome, email e tessera restano

#### Scenario: Copia nel foglio mai riuscita
- **WHEN** una richiesta approvata 13 mesi fa ha la copia nel foglio in errore
- **THEN** la pulizia non la modifica

### Requirement: Informativa del quiz
Il quiz della serata SHALL avere una sua informativa privacy, separata da quella del sito, con titolare, dati trattati, base giuridica, luoghi di conservazione, durata di 2 anni, dati tecnici sul dispositivo, fornitori e diritti. L'informativa del sito SHALL rimandare a quella del quiz.

#### Scenario: Visitatore del sito cerca il quiz nell'informativa
- **WHEN** un visitatore apre `/privacy`
- **THEN** trova la voce "Quiz della serata" che rimanda all'informativa del quiz

#### Scenario: Contenuto dell'informativa del quiz
- **WHEN** un giocatore legge l'informativa del quiz
- **THEN** trova nome in gioco (anche un soprannome), avatar, risposte, punteggi e classifica come dati trattati, il database del sito e il foglio Google del quiz come luoghi, il cookie `tq_quiz` e i dati salvati sul telefono

### Requirement: Riferimenti legali nel quiz
Le schermate dei giocatori del quiz SHALL mostrare in fondo il nome dell'associazione, il codice fiscale e un pulsante "Privacy" che apre l'informativa del quiz dentro il quiz, senza richieste ad altri domini.

#### Scenario: Giocatore apre la privacy dal quiz
- **WHEN** un giocatore sulla schermata del codice preme "Privacy"
- **THEN** vede l'informativa del quiz e può chiuderla tornando al punto in cui era

### Requirement: Cancellazione dei risultati del quiz
Una volta al giorno il Worker SHALL cancellare dal database i risultati del quiz salvati da più di 2 anni. Partite e domande non vengono toccate. Il foglio Google del quiz non viene modificato dalla pulizia: lo gestiscono gli organizzatori.

#### Scenario: Risultati di una cena di tre anni fa
- **WHEN** i risultati di una partita sono stati salvati 25 mesi fa
- **THEN** alla pulizia giornaliera vengono cancellati dal database, mentre la partita e le sue domande restano

#### Scenario: Risultati della cena dell'anno scorso
- **WHEN** i risultati sono stati salvati 12 mesi fa
- **THEN** restano nel database

### Requirement: Dati di gestione del direttivo nell'informativa
L'informativa SHALL indicare i dati che il direttivo registra per gestire l'associazione (scadenza della tessera, consegna della tessera cartacea, note interne, solleciti di rinnovo, conferme di presenza, ritrovo e passaggio abituali, registro delle modifiche), che sono visibili solo al direttivo, la loro base giuridica e per quanto restano.

#### Scenario: Dati di gestione del direttivo
- **WHEN** un socio legge l'informativa
- **THEN** trova che il direttivo può registrare note interne, solleciti, conferme di presenza e la consegna della tessera, visibili solo al direttivo, e per quanto tempo restano

### Requirement: Fornitore delle email
L'informativa privacy SHALL indicare Google tra i fornitori anche come servizio (Gmail di Google Workspace) che riceve nome ed email del socio per recapitare l'email di primo accesso. Una volta al giorno il Worker SHALL cancellare gli inviti usati, annullati, in errore o scaduti creati da più di 12 mesi.

#### Scenario: Lettura dei fornitori
- **WHEN** un visitatore legge la sezione sui fornitori dell'informativa
- **THEN** trova che Google recapita l'email di primo accesso e a cosa serve

#### Scenario: Invito vecchio
- **WHEN** un invito è stato creato 13 mesi fa
- **THEN** alla pulizia giornaliera la sua riga viene cancellata

### Requirement: Ultimo accesso nell'informativa
L'informativa privacy SHALL dire che il sito registra data e metodo (password o Google) dell'ultimo accesso all'area soci, visibili solo al direttivo per aiutare chi ha problemi a entrare.

#### Scenario: Socio legge la sezione sull'area soci
- **WHEN** un visitatore legge la sezione "Area soci e proposte" dell'informativa
- **THEN** trova che il sito registra data e metodo dell'ultimo accesso e che li vede solo il direttivo

### Requirement: Avvisi email delle iscrizioni
L'informativa SHALL dire che chi si iscrive a un'uscita riceve email di servizio se subentra dalla lista d'attesa o
se l'uscita viene annullata, rimandata o cambiata. La coda degli avvisi SHALL contenere solo riferimenti
all'iscrizione, mai indirizzi o testi, e le sue righe SHALL essere cancellate dopo 30 giorni.

#### Scenario: Pulizia
- **WHEN** la pulizia giornaliera trova avvisi creati più di 30 giorni prima
- **THEN** li cancella

### Requirement: Conservazione delle ricevute di rinnovo
Una volta al giorno il Worker SHALL cancellare, con il loro file in R2, i rinnovi registrati o scartati da più di 12
mesi e quelli mai decisi inviati da più di 12 mesi. "Scarica i miei dati" SHALL elencare i rinnovi del socio con data,
tessera, modo di pagamento, stato e se c'è una ricevuta, senza il file. L'informativa SHALL dire che la ricevuta di
iscrizione o di rinnovo si conserva in un archivio che vede solo il direttivo e per quanto tempo.

#### Scenario: Rinnovo registrato 13 mesi fa
- **WHEN** un rinnovo è stato registrato 13 mesi fa
- **THEN** alla pulizia giornaliera la riga e la ricevuta in R2 vengono cancellate

#### Scenario: Dati scaricati dal socio
- **WHEN** un socio con un rinnovo da controllare scarica i suoi dati
- **THEN** il file contiene il rinnovo con `ricevuta_caricata: true` e nessun indirizzo del file

### Requirement: Email di conferma e promemoria
Per le email di disdetta e di ricevuta dell'adesione il sito SHALL conservare indirizzo e testo solo finché l'email
non è partita, e SHALL cancellare la riga dopo 30 giorni. L'informativa SHALL dire che il sito manda email di
conferma, di disdetta e il promemoria della sera prima.

#### Scenario: Email partita
- **WHEN** l'email di disdetta è stata spedita
- **THEN** nel database non restano né l'indirizzo né il testo

### Requirement: Gradimento anonimo
L'informativa SHALL dire che il voto e la nota facoltativa dopo un'uscita arrivano al direttivo senza nome, che il
sito tiene il collegamento con il socio solo per evitare il doppio voto e lo cancella 30 giorni dopo l'uscita, e che
con pochi voti una nota può far intuire chi l'ha scritta. La pulizia notturna SHALL cancellare il collegamento tra
voto e socio per le uscite di più di 30 giorni prima.

#### Scenario: Collegamento cancellato
- **WHEN** la pulizia notturna gira 31 giorni dopo un'uscita votata
- **THEN** il voto e la nota restano senza alcun collegamento al socio

#### Scenario: Lettura dell'informativa
- **WHEN** un visitatore apre `/privacy`
- **THEN** trova come funziona il gradimento anonimo dopo le uscite

### Requirement: Registro degli errori nell'informativa
L'informativa SHALL dire che il sito registra gli errori tecnici delle pagine (messaggio e indirizzo della pagina, senza dati personali) per correggerli, che li legge solo chi gestisce il sito e che li cancella dopo 90 giorni.

#### Scenario: Lettura dell'informativa
- **WHEN** un visitatore apre `/privacy`
- **THEN** trova il registro degli errori tecnici con la durata di 90 giorni

### Requirement: Comunicazioni del direttivo inviate dal sito
Delle comunicazioni ai partecipanti inviate dal sito il database SHALL conservare solo uscita, oggetto, testo, chi le
ha inviate e i riferimenti alle iscrizioni, mai gli indirizzi, e SHALL cancellarle dopo 30 giorni. L'informativa
SHALL dirlo insieme agli avvisi email delle iscrizioni.

#### Scenario: Pulizia
- **WHEN** la pulizia giornaliera trova una comunicazione inviata 31 giorni fa
- **THEN** la comunicazione e le sue righe nella coda degli avvisi vengono cancellate

### Requirement: Nuove funzioni dell'area soci nell'informativa
L'informativa SHALL spiegare che le proposte possono essere mostrate agli altri soci senza il nome e votate in modo
anonimo, che il socio sceglie quali email non essenziali ricevere, che il diario è privato e non lo legge nemmeno il
direttivo, e che con il link "Porta un amico" il sito ricorda quale socio ha invitato un ospite o un nuovo socio
mostrando a quel socio solo dei numeri.

#### Scenario: Visitatore legge l'informativa
- **WHEN** un visitatore apre `/privacy`
- **THEN** trova idee votabili, preferenze email, diario e Porta un amico tra i dati dell'area soci

### Requirement: Diario privato
Il diario MUST NOT comparire in nessuna rotta o schermata del direttivo e SHALL entrare in "Scarica i miei dati"
insieme ai voti, alle preferenze email e al conteggio degli amici.

#### Scenario: Scarico dei dati
- **WHEN** un socio con due note nel diario e un voto scarica i suoi dati
- **THEN** il file contiene le due note, il voto e le preferenze email

#### Scenario: Direttivo e diario
- **WHEN** un componente del direttivo apre la scheda di un socio o l'elenco iscritti
- **THEN** non vede nessuna nota del diario

### Requirement: Richieste di avviso all'apertura
L'informativa SHALL dire che "Avvisami" salva solo quale socio ha chiesto l'avviso per quale uscita, per mandare
un'email all'apertura delle iscrizioni. La pulizia giornaliera SHALL cancellare le richieste delle uscite passate e lo
scarico dei propri dati SHALL elencarle.

#### Scenario: Cancellazione dopo l'uscita
- **WHEN** la pulizia giornaliera gira il giorno dopo un'uscita
- **THEN** le richieste di avviso di quell'uscita non ci sono più

### Requirement: Contatto del giorno e zaino nell'informativa
L'informativa SHALL dire che il direttivo può indicare per un'uscita un contatto per il giorno dell'uscita, visibile
solo agli iscritti a quell'uscita, e che le spunte della lista dello zaino restano solo sul dispositivo del socio.

#### Scenario: Lettura dell'informativa
- **WHEN** un visitatore apre `/privacy`
- **THEN** trova chi vede il contatto del giorno dell'uscita e che le spunte dello zaino non arrivano al sito

### Requirement: Uscita senza rete nell'informativa
L'informativa SHALL spiegare che la posizione usata da "Dove sono?" e da "Manda la mia posizione" è letta solo sul
telefono e non arriva al sito, che il sito salva sul telefono del socio le pagine e le tracce delle uscite a cui è
iscritto e la coda delle modifiche fatte senza rete, e che sul telefono del direttivo restano per il solo giorno
dell'uscita i nomi degli iscritti per segnare le presenze, tutto cancellato all'uscita dall'account.

#### Scenario: Visitatore legge l'informativa
- **WHEN** un visitatore apre `/privacy`
- **THEN** trova come vengono trattate posizione, copie offline delle uscite e presenze del giorno

### Requirement: Domande di adesione nello scarico dei dati
"Scarica i miei dati" SHALL comprendere le domande di adesione che hanno una delle email della persona e il suo stesso nome e cognome, senza guardare maiuscole e accenti. Le domande con la stessa email e un altro nome MUST NOT comparire.

#### Scenario: Stessa email, altro nome
- **WHEN** esiste una domanda con l'email del socio e il nome di un'altra persona
- **THEN** il file scaricato dal socio non la contiene

### Requirement: Contatto di emergenza cancellato 30 giorni dopo la disattivazione
La pulizia giornaliera SHALL cancellare il contatto di emergenza di una persona non più attiva solo quando sono
passati almeno 30 giorni dalla sua disattivazione, così una disattivazione sbagliata si corregge senza perdere il
dato. Una persona disattivata senza data salvata SHALL essere pulita subito.

#### Scenario: Disattivato da poco
- **WHEN** una persona è stata disattivata 29 giorni fa
- **THEN** la pulizia giornaliera non tocca il suo contatto di emergenza

#### Scenario: Disattivato da più di 30 giorni
- **WHEN** una persona è stata disattivata 31 giorni fa
- **THEN** la pulizia giornaliera cancella nome e telefono del suo contatto di emergenza

### Requirement: Ricevute emesse nell'informativa
L'informativa SHALL dire che, quando qualcuno chiede una ricevuta di donazione o di quota, il direttivo conserva i dati
stampati sulla ricevuta (nome, codice fiscale, indirizzo se indicato, importo, data e mezzo del pagamento) per 10 anni
dall'emissione come documento contabile, visibili solo al direttivo, con base giuridica nell'obbligo di legge.
"Scarica i miei dati" SHALL elencare le ricevute intestate al socio con numero, tipo, importo, data di emissione e
stato.

#### Scenario: Informativa
- **WHEN** un visitatore legge l'informativa privacy
- **THEN** trova che i dati delle ricevute restano 10 anni e li vede solo il direttivo

#### Scenario: Dati scaricati dal socio
- **WHEN** un socio a cui è stata emessa la ricevuta 01/27-A scarica i suoi dati
- **THEN** il file contiene quella ricevuta con numero, tipo, importo, data e stato
