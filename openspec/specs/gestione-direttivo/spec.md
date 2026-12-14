# gestione-direttivo Specification

## Purpose
Pannello per gli utenti con ruolo `direttivo`: richieste di adesione, soci, uscite, iscritti, proposte, avvisi e documenti.

## Requirements

### Requirement: Accesso riservato
Tutte le API sotto `/api/admin/` SHALL richiedere un utente autenticato con ruolo `direttivo` e SHALL rispondere 403 agli altri soci.

#### Scenario: Socio semplice
- **WHEN** un socio con ruolo `socio` chiama `/api/admin/soci`
- **THEN** la risposta è 403 "Riservato al direttivo."

### Requirement: Gestione soci
Il direttivo SHALL poter elencare i soci, aggiungerne uno a mano (con password temporanea), generare una nuova password temporanea (chiudendo le sue sessioni), e modificare tessera, anno di quota, ruolo e stato attivo. Un membro del direttivo SHALL NOT poter togliere a se stesso il ruolo o disattivarsi. La disattivazione SHALL chiudere tutte le sessioni del socio.

#### Scenario: Password dimenticata
- **WHEN** il direttivo preme "Nuova password" su un socio
- **THEN** viene mostrata una password temporanea e il socio dovrà cambiarla al prossimo accesso

### Requirement: Gestione uscite
Il direttivo SHALL poter creare, modificare ed eliminare uscite (titolo, tipo `escursione` o `evento`, data, ora, ritrovo, difficoltà, km, dislivello, descrizione, posti, apertura ai non soci, prezzo, scadenza iscrizioni). L'eliminazione SHALL cancellare anche le iscrizioni collegate.

#### Scenario: Uscita senza data
- **WHEN** si salva un'uscita senza titolo o con data non in formato AAAA-MM-GG
- **THEN** la risposta è "Servono titolo e data."

### Requirement: Iscritti a un'uscita
Il direttivo SHALL poter vedere gli iscritti di un'uscita (soci e ospiti, con contatti, auto, posti, note, uscite fatte e, per i soci, stato della tessera), eliminare singole iscrizioni e scaricare l'elenco in CSV (separatore `;`, BOM UTF-8) con le colonne Confermato, Nota direttivo e Stato.

#### Scenario: Esportazione
- **WHEN** il direttivo preme "Scarica CSV"
- **THEN** scarica `iscritti-<data>.csv` apribile in Excel, con conferme e note del direttivo

### Requirement: Proposte, avvisi e documenti
Il direttivo SHALL poter leggere e archiviare le proposte dei soci, pubblicare ed eliminare avvisi in bacheca, e aggiungere ed eliminare documenti (titolo, link https, categoria).

#### Scenario: Documento con link non sicuro
- **WHEN** si aggiunge un documento con link `http://`
- **THEN** la risposta è "Servono un titolo e un link https."

### Requirement: Organizzazione del pannello
Per un utente con ruolo `direttivo` l'area soci SHALL mostrare un interruttore "Area soci / Direttivo". In modalità Direttivo SHALL mostrare le schede Richieste, Soci, Uscite e pagine, Bacheca e documenti, Statistiche, Prossima uscita, Registro e, dopo queste, la scheda Consumi, più la campanella delle notifiche. La scheda Richieste SHALL mostrare le richieste di adesione e, sotto, le proposte di uscita dei soci. Il pannello SHALL NOT essere mostrato agli utenti con ruolo `socio`.

#### Scenario: Passaggio al pannello
- **WHEN** un membro del direttivo preme "Direttivo" nell'interruttore
- **THEN** compaiono le schede Richieste, Soci, Uscite e pagine, Bacheca e documenti, Statistiche, Prossima uscita e Registro, con Richieste selezionata

#### Scenario: Scheda Consumi nel nuovo frontend
- **WHEN** un membro del direttivo apre il pannello in `/area/direttivo`
- **THEN** dopo le altre schede compare la scheda Consumi

#### Scenario: Proposte dei soci
- **WHEN** un membro del direttivo apre la scheda Richieste
- **THEN** sotto le richieste di adesione compare la sezione "Proposte di uscita dei soci"

#### Scenario: Socio semplice
- **WHEN** un utente con ruolo `socio` è nell'area soci
- **THEN** l'interruttore, la campanella e le schede del direttivo non sono visibili

### Requirement: Consumi rispetto ai limiti gratuiti
`GET /api/admin/consumi` SHALL restituire, per l'intero account Cloudflare, uso, quota gratuita e percentuale di: richieste Workers e righe D1 lette e scritte di oggi (UTC), spazio D1 e R2, operazioni R2 di classe A e B del mese (UTC). I dati SHALL arrivare dalla GraphQL Analytics API con i secret `CF_ANALYTICS_TOKEN` e `CF_ACCOUNT_ID` e SHALL essere riusati per 15 minuti. Il token SHALL NOT arrivare al browser.

#### Scenario: Secret mancanti
- **WHEN** il direttivo apre la scheda Consumi e `CF_ANALYTICS_TOKEN` o `CF_ACCOUNT_ID` non sono impostati
- **THEN** la rotta risponde `{ "configurato": false }` e la scheda spiega dove impostarli, senza errori nel resto del pannello

#### Scenario: Consumi letti
- **WHEN** i secret sono impostati e Cloudflare risponde
- **THEN** la scheda mostra per ogni voce uso, quota gratuita e percentuale, con l'ora dell'ultimo aggiornamento

#### Scenario: Cloudflare non risponde
- **WHEN** la GraphQL Analytics API restituisce un errore
- **THEN** la rotta risponde con `configurato: true` e un messaggio d'errore leggibile, e la scheda lo mostra

#### Scenario: Socio semplice
- **WHEN** un socio con ruolo `socio` chiama `/api/admin/consumi`
- **THEN** la risposta è 403 "Riservato al direttivo."

### Requirement: Scheda Consumi
La scheda Consumi del direttivo SHALL mostrare ogni voce di `/api/admin/consumi` con una barra e la percentuale, SHALL evidenziare le voci oltre l'80% e SHALL indicare l'ora dell'ultimo aggiornamento.

#### Scenario: Voce oltre l'80%
- **WHEN** le righe D1 lette oggi sono 4,5 milioni su 5
- **THEN** la voce è evidenziata come vicina al limite

### Requirement: Metodi di accesso dei soci
L'elenco soci del direttivo SHALL indicare per ogni socio i metodi di accesso attivi (password, Google). Il direttivo SHALL poter rimuovere il collegamento Google di un socio, chiudendone le sessioni; se il socio non ha una password, la rimozione SHALL generare una password temporanea da consegnare come per un nuovo socio. "Nuova password" SHALL funzionare anche per i soci che hanno solo Google.

#### Scenario: Telefono perso
- **WHEN** un socio segnala che il suo account Google è compromesso e il direttivo rimuove il collegamento
- **THEN** le sessioni del socio vengono chiuse e, se serve, compare una password temporanea da consegnargli

### Requirement: Uscite rimandate o annullate
Il direttivo SHALL poter segnare un'uscita come Rimandata o Annullata e riportarla a normale. Un'uscita rimandata o annullata SHALL restare negli elenchi con l'etichetta dello stato, SHALL NOT accettare nuove iscrizioni e SHALL NOT contare nelle uscite fatte, nei curriculum e nelle statistiche.

#### Scenario: Uscita annullata per maltempo
- **WHEN** il direttivo segna come Annullata un'uscita con 12 iscritti
- **THEN** l'uscita resta in elenco con l'etichetta "Annullata", il cartello pubblico lo mostra e i 12 iscritti non la vedono contata tra le uscite fatte

### Requirement: Conferma e nota del direttivo sugli iscritti
Il direttivo SHALL poter segnare ogni iscritto come Confermato e scrivere una nota del direttivo, condivise con tutto il direttivo. La nota del direttivo SHALL NOT essere mostrata al socio.

#### Scenario: Conferma condivisa
- **WHEN** un membro del direttivo spunta Confermato su un iscritto
- **THEN** gli altri membri del direttivo lo vedono confermato alla prossima apertura dell'elenco, con chi e quando nel registro

### Requirement: Disdetta di un iscritto
Il direttivo SHALL poter segnare un iscritto come Disdetto e annullare la segnatura. Un iscritto disdetto SHALL restare barrato in fondo all'elenco e SHALL NOT contare nei totali, negli avvisi, nelle email in CCN e nelle uscite fatte; nel CSV compare con stato "disdetto". "Prepara email di disdetta" SHALL aprire la posta con il testo già pronto.

#### Scenario: Disdetta il giorno prima
- **WHEN** il direttivo segna come Disdetto un iscritto
- **THEN** l'iscritto passa in fondo barrato, il totale scende di uno e "Prepara email di disdetta" apre la posta con il testo per lui

### Requirement: Cruscotto dei soci
L'elenco soci del direttivo SHALL mostrare i contatori dei soci attivi totali, con tessera Attiva, In scadenza, Scaduta e Da sollecitare; un clic su un contatore SHALL applicare il filtro corrispondente.

#### Scenario: Clic sul contatore Scadute
- **WHEN** il direttivo clicca il contatore "Scadute"
- **THEN** il filtro per stato passa a "Scadute" e l'elenco mostra solo quei soci

### Requirement: Filtri e ordinamento dei soci
L'elenco soci SHALL permettere di cercare per nome, cognome, numero di tessera, email e telefono e di filtrare per stato (Non scadute, Solo attive, In scadenza, Scadute, Da sollecitare, Tutti), tipo di tessera, tessera cartacea e metodo di accesso. SHALL ordinarsi cliccando sulle intestazioni e "Reset filtri" SHALL riportare tutto all'inizio. Su schermi stretti ogni socio SHALL diventare una scheda.

#### Scenario: Ordinamento per scadenza
- **WHEN** il direttivo clicca l'intestazione "Scadenza"
- **THEN** l'elenco si ordina dalla scadenza più vicina; un secondo clic inverte l'ordine

#### Scenario: Filtro tessera cartacea
- **WHEN** il direttivo sceglie "Preparata, da consegnare"
- **THEN** l'elenco mostra solo i soci con tessera preparata e non consegnata

### Requirement: Scheda del socio per il direttivo
Al clic sul nome di un socio il pannello SHALL aprire una scheda con i dati del socio, lo stato e la scadenza della tessera, i pulsanti Chiama, WhatsApp, Telegram ed Email quando il contatto c'è, il curriculum delle uscite, le spunte della tessera cartacea, la nota interna, il pannello dei solleciti, il ritrovo abituale e il passaggio abituale. Esc SHALL chiudere la scheda.

#### Scenario: Numero di telefono italiano
- **WHEN** il socio ha un cellulare di 10 cifre che inizia con 3, senza prefisso internazionale
- **THEN** i collegamenti WhatsApp e Telegram usano il numero con prefisso 39

#### Scenario: Numero non utilizzabile
- **WHEN** il numero, tolti spazi e simboli, ha meno di 8 cifre
- **THEN** i pulsanti WhatsApp e Telegram non vengono mostrati

#### Scenario: Curriculum
- **WHEN** il direttivo apre la scheda di un socio che ha fatto 7 uscite sul sito, una delle quali poi annullata
- **THEN** il curriculum elenca 6 uscite con data e titolo

### Requirement: Tessera cartacea condivisa
Il direttivo SHALL poter segnare per ogni socio la tessera cartacea come "Preparata" e "Consegnata"; segnare "Consegnata" SHALL segnare anche "Preparata" e togliere "Preparata" SHALL togliere anche "Consegnata". Le spunte SHALL essere salvate sul server e visibili a tutto il direttivo.

#### Scenario: Spunta consegnata
- **WHEN** un membro del direttivo spunta "Consegnata" per un socio con tessera non preparata
- **THEN** il socio risulta con tessera preparata e consegnata per tutto il direttivo

### Requirement: Nota interna sul socio
Il direttivo SHALL poter scrivere una nota libera per ogni socio (al massimo 1000 caratteri), visibile solo al direttivo; una nota svuotata SHALL essere cancellata. La nota SHALL NOT comparire in nessuna risposta destinata al socio.

#### Scenario: Socio che apre il profilo
- **WHEN** un socio con una nota interna apre il suo profilo
- **THEN** non vede la nota né la sua esistenza

### Requirement: Esportazione dell'elenco soci
Il direttivo SHALL poter scaricare in CSV (separatore `;`, BOM UTF-8) l'elenco soci con i filtri applicati, con tessera, scadenza, stato, tessera cartacea, nota e ultimo sollecito.

#### Scenario: Export dei soci scaduti
- **WHEN** il direttivo filtra "Scadute" e preme "Esporta CSV"
- **THEN** scarica un file con i soli soci scaduti, con le colonne delle spunte, della nota e dell'ultimo sollecito

### Requirement: Avvisi dell'uscita
Nell'elenco iscritti di un'uscita il pannello SHALL segnalare, contando solo gli iscritti non in coda e non disdetti: i soci con tessera scaduta o che scade prima della data dell'uscita, gli ospiti la cui email appartiene a un socio attivo o disattivato, gli iscritti senza email e i soci con tessera cartacea non ancora consegnata.

#### Scenario: Socio con tessera scaduta iscritto
- **WHEN** un socio con tessera scaduta è iscritto a un'uscita
- **THEN** l'elenco iscritti mostra un avviso con il suo nome e "tessera scaduta"

#### Scenario: Ospite che è socio
- **WHEN** una persona si iscrive come ospite con l'email di un socio attivo
- **THEN** l'avviso dice che è socia ma si è iscritta come ospite

### Requirement: Uscite fatte di ogni iscritto
L'elenco iscritti SHALL mostrare accanto a ogni iscritto il numero di uscite fatte: uscite passate, non rimandate né annullate, senza coda né disdetta e, nelle uscite in cui il direttivo ha confermato qualcuno, solo con la conferma. Per gli ospiti il conteggio SHALL usare l'email sulle iscrizioni ancora conservate.

#### Scenario: Doppia iscrizione alla stessa uscita
- **WHEN** un ospite risulta iscritto due volte alla stessa uscita con la stessa email
- **THEN** quell'uscita conta una volta sola

### Requirement: Comunicazioni ai partecipanti
L'elenco iscritti SHALL offrire: copia delle email in CCN senza duplicati, apertura del programma di posta con gli indirizzi in CCN, oggetto e testo, condivisione del testo su Telegram e i modelli di testo "Annullamento" e "Informazioni utili", modificabili prima di copiarli. Gli iscritti in coda e disdetti SHALL essere esclusi.

#### Scenario: Copia email in CCN
- **WHEN** il direttivo preme "Copia email in CCN" su un'uscita con 20 iscritti di cui 2 con la stessa email
- **THEN** negli appunti ci sono 19 indirizzi separati da virgola

#### Scenario: Troppi indirizzi per un link
- **WHEN** l'elenco degli indirizzi supera circa 1500 caratteri
- **THEN** il sito copia gli indirizzi negli appunti, apre la posta senza destinatari e invita a incollarli in CCN

### Requirement: Equipaggi automatici
L'elenco iscritti SHALL mostrare chi va direttamente alla partenza e le auto formate automaticamente: ogni iscritto con auto è un autista con i suoi posti liberi (al massimo 4 passeggeri), i passaggi scelti per l'uscita e poi quelli abituali sono rispettati se c'è posto, gli altri vanno per primi nelle auto meno piene. Chi resta senza posto SHALL essere segnalato.

#### Scenario: Auto equilibrate
- **WHEN** ci sono due autisti con 4 posti e 6 passeggeri senza passaggi scelti
- **THEN** ogni auto porta 3 passeggeri

#### Scenario: Passaggio abituale
- **WHEN** un socio ha come passaggio abituale un autista iscritto all'uscita con posti liberi
- **THEN** il socio viene messo nell'auto di quell'autista

#### Scenario: Posti insufficienti
- **WHEN** i passeggeri sono più dei posti liberi
- **THEN** chi resta compare in "Senza passaggio" e il riepilogo dice quanti posti mancano

### Requirement: Ritrovo e passaggio abituali
Toccando un iscritto nelle auto il direttivo SHALL poter impostare ritrovo e passaggio abituali del socio, validi per tutte le uscite e modificabili anche dalla scheda del socio, oppure un passaggio solo per quell'uscita. "Copia per il gruppo" SHALL copiare ritrovo, ora e composizione delle auto senza numeri di telefono.

#### Scenario: Passaggio solo per questa uscita
- **WHEN** il direttivo sposta un socio in un'altra auto scegliendo "solo per questa uscita"
- **THEN** l'uscita usa la nuova auto e il passaggio abituale del socio non cambia

### Requirement: Email di primo accesso al singolo socio
Il direttivo SHALL poter inviare dall'elenco soci l'email di primo accesso a un socio attivo che non ha ancora un accesso suo ("Mai entrato"). Un nuovo invio SHALL annullare il link precedente. L'elenco SHALL mostrare lo stato dell'ultimo invito del socio (in coda, inviato con la data, usato, errore). Se l'invio email non è configurato, il pulsante SHALL dirlo senza inviare nulla. Per un socio che ha già un accesso suo la richiesta SHALL essere rifiutata.

#### Scenario: Invio a un socio nuovo
- **WHEN** il direttivo preme "Invia email" su un socio arrivato dal foglio soci e mai entrato
- **THEN** il socio riceve l'email con il link e l'elenco mostra "inviata" con la data di oggi

#### Scenario: Reinvio
- **WHEN** il direttivo reinvia l'email a un socio che ha perso la prima
- **THEN** il link della prima email non vale più e vale solo quello nuovo

#### Scenario: Socio che ha già un accesso
- **WHEN** il direttivo chiede l'invito per un socio che entra già con Google
- **THEN** la richiesta viene rifiutata e non parte nessuna email

### Requirement: Email di primo accesso a tutti i soci in regola mai entrati
Il direttivo SHALL poter inviare l'email di primo accesso, con un solo pulsante, a tutti i soci attivi con la quota dell'anno in corso che non hanno ancora un accesso suo, esclusi quelli che hanno già un invito valido in coda o inviato. Prima dell'invio il pannello SHALL mostrare quante email partiranno e chiedere conferma.

#### Scenario: Conferma con il numero
- **WHEN** il direttivo preme il pulsante e ci sono 40 soci in regola mai entrati
- **THEN** vede "Partiranno 40 email" e nessuna email parte finché non conferma

#### Scenario: Doppio clic
- **WHEN** il direttivo conferma l'invio a tutti due volte di seguito
- **THEN** ogni socio riceve una sola email

### Requirement: Limite giornaliero delle email
Il sito MUST inviare al massimo 90 email di primo accesso in 24 ore. Le email oltre il limite SHALL restare in coda e partire da sole nelle ore e nei giorni seguenti, e il pannello SHALL mostrare quante sono in coda. Un invio che fallisce SHALL essere ritentato fino a 3 volte, poi segnato come errore.

#### Scenario: Più soci del limite
- **WHEN** il direttivo conferma l'invio a 150 soci
- **THEN** partono 90 email nelle prime 24 ore, le altre 60 nel giorno seguente, e il pannello mostra la coda che scende
