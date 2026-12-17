## ADDED Requirements

### Requirement: Errore di una schermata
Quando una schermata non riesce ad aprirsi il sito SHALL mostrare, dentro il layout, una pagina in italiano con "Ricarica la pagina" e "Torna alla home". Se l'errore è un file della versione precedente del sito non più disponibile, la pagina SHALL ricaricarsi da sola, al massimo una volta ogni 30 secondi.

#### Scenario: Versione nuova pubblicata
- **WHEN** una scheda aperta da prima della pubblicazione apre una pagina caricata a parte che non esiste più
- **THEN** la pagina si ricarica una volta con la versione nuova

### Requirement: Nuovi tentativi solo dove servono
Le letture delle API SHALL essere ritentate solo per gli errori del server (5xx) con la rete presente, al massimo due volte; un 401, 403 o 404 MUST essere mostrato subito.

#### Scenario: Pagina inesistente
- **WHEN** si apre l'indirizzo di una pagina che non esiste
- **THEN** compare subito "Pagina non trovata", senza attese

### Requirement: Scorrimento al cambio di pagina
Al cambio di pagina il sito SHALL portare la vista in cima, tranne quando l'indirizzo ha un'ancora o si torna indietro o avanti con il browser; lo scorrimento in cima MUST avvenire prima di quelli voluti dalla pagina nuova.

#### Scenario: Ancora
- **WHEN** un link porta a `/area/profilo#rinnovo`
- **THEN** la vista resta sul riquadro del rinnovo

### Requirement: Date dei registri nel giorno di Roma
Le date e ore salvate in UTC mostrate come giorno (registri, idee, solleciti, foto, avvisi) SHALL essere convertite nel giorno di Roma.

#### Scenario: Avviso dopo mezzanotte
- **WHEN** un avviso è stato scritto alle 00:30 ora di Roma
- **THEN** compare con la data di quel giorno, non del precedente

### Requirement: Uscita senza rete
Premendo "Esci" senza rete il sito SHALL cancellare comunque i dati del socio dal dispositivo, SHALL avvisare che l'accesso sul sito non è stato chiuso e SHALL chiuderlo appena torna la rete, se la pagina resta aperta e nel frattempo non è stato fatto un nuovo accesso.

#### Scenario: Esci offline
- **WHEN** il socio preme Esci senza connessione
- **THEN** compare l'avviso e, al ritorno della rete, la sessione si chiude anche sul server
