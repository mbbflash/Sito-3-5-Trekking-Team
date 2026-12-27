## MODIFIED Requirements

### Requirement: Gli altri secret del sito
Il pannello SHALL mostrare, in due sezioni chiuse, le chiavi che non scadono e le impostazioni salvate come secret, con lo stesso aspetto
delle chiavi che scadono ma senza data: il direttivo SHALL poter cambiare il nome, togliere una voce e aggiungerne altre, al massimo 30 per
elenco. Le voci di partenza tolte si SHALL poter rimettere. Il link alla guida completa SHALL essere visibile senza aprire le sezioni.

#### Scenario: Chiavi di Google
- **WHEN** il direttivo apre "Chiavi senza scadenza" e non ha mai cambiato niente
- **THEN** trova gli account di servizio Google dei fogli e delle email e l'accesso con Google, ognuno con la sua spiegazione

#### Scenario: Fogli e cartelle
- **WHEN** il direttivo apre "Impostazioni salvate come secret"
- **THEN** legge che cosa indica `FOGLIO_SOCI_ID` e non ne vede il valore

#### Scenario: Voce nuova
- **WHEN** il direttivo aggiunge un'impostazione, ne scrive nome e contenuto e salva
- **THEN** riaprendo il pannello la voce è ancora lì

#### Scenario: Voce di partenza tolta
- **WHEN** il direttivo toglie `BETA_PAROLA, BETA_PASSWORD` e salva
- **THEN** la voce non torna da sola, e un pulsante permette di rimetterla

### Requirement: Guida e pannello con gli stessi testi
I testi di partenza del pannello e le tabelle dei secret nella guida del progetto MUST coincidere: `npm run lint`, che gira su ogni PR
anche di soli documenti, SHALL fallire se una riga manca da una delle due parti o se un testo è diverso, e dire quale. I testi scritti dal
direttivo nel pannello non entrano nel confronto.

#### Scenario: Cambia solo la guida
- **WHEN** una PR cambia nella guida dove è salvata una chiave e non il testo del pannello
- **THEN** il controllo è rosso e nomina quella chiave

## REMOVED Requirements

### Requirement: Nota per le chiavi aggiunte a mano
**Reason**: ogni voce ha ora la spiegazione completa modificabile.
**Migration**: nessuna; la nota non è mai arrivata in produzione.

## ADDED Requirements

### Requirement: Spiegazioni modificabili
In ogni voce dei tre elenchi il direttivo SHALL poter cambiare la spiegazione, al massimo 300 caratteri per testo. Il testo scritto dal
direttivo SHALL prevalere su quello di partenza, e le voci con un testo di partenza SHALL avere un pulsante per tornarci. Una voce non
cambiata SHALL seguire il testo di partenza anche quando il sito lo aggiorna. Un rinnovo che inizia con `https://` SHALL essere un link.

#### Scenario: Spiegazione cambiata
- **WHEN** il direttivo cambia dove è salvata `GH_BILLING_TOKEN` e salva
- **THEN** il pannello mostra il testo nuovo a tutto il direttivo

#### Scenario: Ritorno al testo di partenza
- **WHEN** il direttivo tocca "Torna al testo di partenza" su quella voce e salva
- **THEN** si legge di nuovo la spiegazione del sito

#### Scenario: Riga salvata prima di questa modifica
- **WHEN** nel database ci sono solo nomi, date e destinatari
- **THEN** il pannello mostra le stesse chiavi con le spiegazioni di partenza e i due elenchi di partenza

### Requirement: Freno sui valori dei secret
Il pannello MUST dire di non scrivere mai i valori. Se un nome o un testo contiene qualcosa che somiglia al valore di una chiave, il
salvataggio MUST fermarsi senza salvare nulla, nel browser e nel server, con un messaggio che dice in quale voce e non ripete il valore.

#### Scenario: Token incollato per sbaglio
- **WHEN** il direttivo incolla un token nella spiegazione di una chiave e salva
- **THEN** il salvataggio si ferma, il messaggio nomina la chiave e il token non parte dal browser
