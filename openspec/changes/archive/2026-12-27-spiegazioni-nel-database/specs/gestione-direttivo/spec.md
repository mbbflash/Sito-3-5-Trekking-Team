## MODIFIED Requirements

### Requirement: Spiegazione delle chiavi del sito
Per ogni chiave dell'elenco il pannello SHALL mostrare la spiegazione salvata nel database: a cosa serve, dove è salvata, cosa succede se
scade e come si rinnova. Una voce senza spiegazione SHALL mostrare solo nome e data. Il pannello MUST NOT mostrare valori di chiavi o di
secret.

#### Scenario: Chiave conosciuta
- **WHEN** nell'elenco c'è `GH_BILLING_TOKEN` con la spiegazione copiata dalla migrazione
- **THEN** sotto si legge che serve a leggere minuti e spesa di Actions, dove è salvata, che se scade si ferma la sezione GitHub Actions
  della scheda Consumi, e c'è il link per rinnovarla

### Requirement: Gli altri secret del sito
Il pannello SHALL mostrare, in due sezioni chiuse, le chiavi che non scadono e le impostazioni salvate come secret presenti nel database, con
lo stesso aspetto delle chiavi che scadono ma senza data: il direttivo SHALL poter cambiare il nome, togliere una voce e aggiungerne altre, al
massimo 30 per elenco. Il link alla guida completa SHALL essere visibile senza aprire le sezioni.

#### Scenario: Chiavi di Google
- **WHEN** il direttivo apre "Chiavi senza scadenza" dopo la migrazione e non ha mai cambiato niente
- **THEN** trova gli account di servizio Google dei fogli e delle email e l'accesso con Google, ognuno con la sua spiegazione

#### Scenario: Fogli e cartelle
- **WHEN** il direttivo apre "Impostazioni salvate come secret"
- **THEN** legge che cosa indica `FOGLIO_SOCI_ID` e non ne vede il valore

#### Scenario: Voce nuova
- **WHEN** il direttivo aggiunge un'impostazione, ne scrive nome e contenuto e salva
- **THEN** riaprendo il pannello la voce è ancora lì

#### Scenario: Voce di partenza tolta
- **WHEN** il direttivo toglie `BETA_PAROLA, BETA_PASSWORD` e salva
- **THEN** la voce non c'è più per nessuno e non torna con una pubblicazione

## REMOVED Requirements

### Requirement: Guida e pannello con gli stessi testi
**Reason**: i testi del pannello stanno nel database e li decide il direttivo, quindi non c'è più niente nel codice da confrontare.
**Migration**: la guida resta nella repo e si aggiorna a mano; `npm run lint` torna a controllare solo codice e formato.

### Requirement: Spiegazioni modificabili
**Reason**: non ci sono più testi di partenza a cui tornare.
**Migration**: vale "Spiegazioni e nomi solo nel database".

## ADDED Requirements

### Requirement: Spiegazioni e nomi solo nel database
In ogni voce dei tre elenchi il direttivo SHALL poter cambiare la spiegazione, al massimo 300 caratteri per testo. Nomi e spiegazioni SHALL
stare solo nel database: il codice MUST NOT contenerne altri da mostrare al loro posto. Un rinnovo che inizia con `https://` SHALL essere
un link.

#### Scenario: Spiegazione cambiata
- **WHEN** il direttivo cambia dove è salvata `GH_BILLING_TOKEN` e salva
- **THEN** il pannello mostra il testo nuovo a tutto il direttivo

#### Scenario: Riga salvata prima di questa modifica
- **WHEN** nel database ci sono solo nomi, date e destinatari e arriva la migrazione
- **THEN** date e destinatari restano uguali, le chiavi conosciute hanno la loro spiegazione e i due elenchi senza data sono pieni

#### Scenario: Modifiche già fatte dal pannello
- **WHEN** prima della migrazione il direttivo ha cambiato una spiegazione, aggiunto una voce e tolto un'altra
- **THEN** dopo la migrazione il testo cambiato e la voce aggiunta restano, e la voce tolta non torna

#### Scenario: Pagina rimasta aperta da prima
- **WHEN** una pagina aperta con la versione precedente salva dopo la pubblicazione
- **THEN** il server rifiuta il salvataggio e nel database non cambia niente
