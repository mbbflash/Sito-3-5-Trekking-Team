# gestione-direttivo Specification

## Purpose
Pannello per gli utenti con ruolo `direttivo`: richieste di adesione, soci, uscite, iscritti, proposte, avvisi e documenti.

## Requirements

### Requirement: Accesso riservato
Tutte le API sotto `/api/admin/` SHALL richiedere un utente autenticato con ruolo `direttivo`: senza sessione valida SHALL rispondere 401 "Accesso richiesto.", con la password temporanea ancora da cambiare 403, agli altri soci 403 "Riservato al direttivo.". Il controllo MUST valere per ogni rotta sotto `/api/admin/`, indipendentemente dal punto del Worker in cui è registrata, e anche per le chiamate interne del connettore per assistenti AI.

#### Scenario: Socio semplice
- **WHEN** un socio con ruolo `socio` chiama `/api/admin/soci`
- **THEN** la risposta è 403 "Riservato al direttivo."

#### Scenario: Senza sessione
- **WHEN** qualcuno senza sessione chiama `/api/admin/richieste/1/ricevuta`
- **THEN** la risposta è 401 "Accesso richiesto."

#### Scenario: Rotta registrata prima del login
- **WHEN** una rotta del pannello è registrata nel Worker prima del login obbligatorio e un socio la chiama
- **THEN** la risposta è 403 "Riservato al direttivo." senza che la rotta faccia controlli propri

### Requirement: Gestione soci
Il direttivo SHALL poter elencare i soci, aggiungerne uno a mano (con password temporanea), generare una nuova password temporanea (chiudendo le sue sessioni), e modificare tessera, anno di quota, ruolo e stato attivo. Un membro del direttivo SHALL NOT poter togliere a se stesso il ruolo o disattivarsi. La disattivazione SHALL chiudere tutte le sessioni del socio.

#### Scenario: Password dimenticata
- **WHEN** il direttivo preme "Nuova password" su un socio
- **THEN** viene mostrata una password temporanea e il socio dovrà cambiarla al prossimo accesso

### Requirement: Gestione uscite
Il direttivo SHALL poter creare, modificare ed eliminare uscite (titolo, tipo `escursione` o `evento`, data, ora, ritrovo, difficoltà, km, dislivello, ore di cammino, descrizione, posti, apertura ai non soci, prezzo, scadenza iscrizioni). Le ore di cammino sono facoltative, con decimali (per esempio 4,5). L'eliminazione SHALL cancellare anche le iscrizioni collegate.

#### Scenario: Uscita senza data
- **WHEN** si salva un'uscita senza titolo o con data non in formato AAAA-MM-GG
- **THEN** la risposta è "Servono titolo e data."

#### Scenario: Ore di cammino
- **WHEN** il direttivo scrive "4,30 h" nella durata di un'escursione e salva
- **THEN** l'uscita ha 4,5 ore e il foglio Wrapped le riceverà con le presenze

### Requirement: Iscritti a un'uscita
Il direttivo SHALL poter vedere gli iscritti di un'uscita (soci e ospiti, con contatti, auto, posti, note, uscite fatte e, per i soci, stato della tessera), eliminare singole iscrizioni e scaricare l'elenco in CSV (separatore `;`, BOM UTF-8) con le colonne Presente, Nota direttivo e Stato.

#### Scenario: Esportazione
- **WHEN** il direttivo preme "Scarica CSV"
- **THEN** scarica `iscritti-<data>.csv` apribile in Excel, con presenze e note del direttivo

### Requirement: Proposte, avvisi e documenti
Il direttivo SHALL poter leggere e archiviare le proposte dei soci, pubblicare ed eliminare avvisi in bacheca, e aggiungere ed eliminare documenti (titolo, link https, categoria).

#### Scenario: Documento con link non sicuro
- **WHEN** si aggiunge un documento con link `http://`
- **THEN** la risposta è "Servono un titolo e un link https."

### Requirement: Organizzazione del pannello
Per un utente con ruolo `direttivo` l'area soci SHALL mostrare un interruttore "Area soci / Direttivo". In modalità Direttivo SHALL mostrare le schede Richieste, Soci, Uscite e pagine, Pagine del sito, Bacheca e documenti, Statistiche, Prossima uscita, Registro e poi Consumi, più la campanella. Richieste SHALL mostrare le richieste di adesione e sotto le proposte dei soci. Il pannello SHALL NOT essere mostrato agli utenti con ruolo `socio`.

#### Scenario: Passaggio al pannello
- **WHEN** un membro del direttivo preme "Direttivo" nell'interruttore
- **THEN** compaiono le schede Richieste, Soci, Uscite e pagine, Pagine del sito, Bacheca e documenti, Statistiche, Prossima uscita e Registro, con Richieste selezionata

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
L'elenco soci del direttivo SHALL indicare per ogni socio un solo metodo di accesso ("Mai entrato", "Solo password", "Solo Google", "Google + password", "Google, password temporanea") e, per chi ha Google, l'email Google. Il direttivo SHALL poter rimuovere il collegamento Google di un socio, chiudendone le sessioni; se il socio non ha una password, la rimozione SHALL generare una password temporanea da consegnare. "Nuova password" SHALL funzionare anche per i soci solo Google.

#### Scenario: Telefono perso
- **WHEN** un socio segnala che il suo account Google è compromesso e il direttivo rimuove il collegamento
- **THEN** le sessioni del socio vengono chiuse e, se serve, compare una password temporanea da consegnargli

#### Scenario: Password temporanea mai usata
- **WHEN** un socio ha ricevuto la password temporanea, non l'ha mai cambiata e non ha collegato Google
- **THEN** l'elenco lo mostra come "Mai entrato" e non come "Solo password"

#### Scenario: Google e password
- **WHEN** un socio ha collegato Google e ha anche una password scelta da lui
- **THEN** l'elenco lo mostra come "Google + password" con l'email Google

### Requirement: Uscite rimandate o annullate
Il direttivo SHALL poter segnare un'uscita come Rimandata o Annullata e riportarla a normale. Un'uscita rimandata o annullata SHALL restare negli elenchi con l'etichetta dello stato, SHALL NOT accettare nuove iscrizioni e SHALL NOT contare nelle uscite fatte, nei curriculum e nelle statistiche.

#### Scenario: Uscita annullata per maltempo
- **WHEN** il direttivo segna come Annullata un'uscita con 12 iscritti
- **THEN** l'uscita resta in elenco con l'etichetta "Annullata", il cartello pubblico lo mostra e i 12 iscritti non la vedono contata tra le uscite fatte

### Requirement: Presenze e nota del direttivo sugli iscritti
Dal giorno dell'uscita in poi ogni iscritto valido (non in coda, non disdetto) SHALL avere un interruttore "Presente", acceso finché il direttivo non lo spegne; un assente resta in elenco con la riga attenuata e l'etichetta "assente". Prima di quel giorno il sistema SHALL rifiutare di segnare presenze. Il direttivo SHALL poter scrivere una nota su ogni iscritto. Presenze e note SHALL essere condivise nel direttivo, finire nel registro con chi e quando e SHALL NOT essere mostrate al socio.

#### Scenario: Conferma condivisa
- **WHEN** il giorno dopo l'uscita un membro del direttivo spegne "Presente" su un iscritto
- **THEN** la riga diventa grigia con l'etichetta "assente", il conteggio scende di uno e gli altri membri del direttivo lo vedono assente alla prossima apertura, con chi e quando nel registro

#### Scenario: Uscita non ancora fatta
- **WHEN** il direttivo apre gli iscritti di un'uscita di domani
- **THEN** non vede la colonna Presente né la barra del registro presenze

#### Scenario: Dati salvati prima del registro presenze
- **WHEN** un'uscita passata aveva 3 iscritti confermati su 10 con la vecchia spunta "Confermato"
- **THEN** dopo l'aggiornamento risultano 3 presenti e 7 assenti, l'uscita risulta controllata e nessun conteggio di uscite fatte cambia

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
L'elenco iscritti SHALL mostrare accanto a ogni iscritto il numero di uscite fatte: uscite passate, non rimandate né annullate, senza coda né disdetta e senza essere stato segnato assente. Per gli ospiti il conteggio SHALL usare l'email sulle iscrizioni ancora conservate.

#### Scenario: Doppia iscrizione alla stessa uscita
- **WHEN** un ospite risulta iscritto due volte alla stessa uscita con la stessa email
- **THEN** quell'uscita conta una volta sola

#### Scenario: Assente
- **WHEN** il direttivo segna assente un socio in un'uscita passata
- **THEN** quell'uscita non conta più tra le sue uscite fatte, né per il direttivo né nella sua area soci

### Requirement: Comunicazioni ai partecipanti
L'elenco iscritti SHALL offrire: copia delle email in CCN senza duplicati, apertura del programma di posta con gli indirizzi in CCN, oggetto e testo, invio dal sito, condivisione del testo su Telegram e i modelli di testo "Annullamento" e "Informazioni utili", modificabili prima di copiarli o inviarli. Gli iscritti in coda e disdetti SHALL essere esclusi.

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
In 24 ore il sito MUST inviare al massimo le email del limite impostato dal direttivo. Quelle oltre SHALL restare in coda e partire da sole nelle ore e nei giorni seguenti, e il pannello SHALL mostrare quante sono in coda. Un'email rifiutata SHALL essere ritentata fino a 3 volte, poi segnata come errore. Con Gmail fermo o la configurazione sbagliata gli inviti SHALL invece restare in coda e partire da soli quando l'invio torna a funzionare.

#### Scenario: Più soci del limite
- **WHEN** il direttivo conferma l'invio a 500 soci con il limite a 400
- **THEN** partono 400 email nelle prime 24 ore, le altre 100 nel giorno seguente, e il pannello mostra la coda che scende

#### Scenario: Gmail fermo
- **WHEN** Gmail non risponde per più di 3 giri di invio
- **THEN** gli inviti restano in coda e partono quando Gmail torna a rispondere

### Requirement: Ultimo accesso nell'elenco soci
L'elenco soci del direttivo SHALL mostrare per ogni socio la data (ora italiana) e il metodo del suo ultimo accesso, oppure un trattino se non è mai entrato da quando il sito lo registra.

#### Scenario: Socio entrato con Google
- **WHEN** un socio è entrato l'ultima volta con Google il 12 dicembre 2026
- **THEN** l'elenco mostra "12/12/2026" e "Google" nella colonna dell'ultimo accesso

### Requirement: Riepilogo dei metodi di accesso
L'elenco soci del direttivo SHALL mostrare quanti soci attivi hanno ciascun metodo di accesso e SHALL permettere di filtrare per metodo, insieme alla ricerca per nome o email.

#### Scenario: Filtro per metodo
- **WHEN** il direttivo sceglie "Solo Google" nel filtro
- **THEN** l'elenco mostra solo i soci che entrano esclusivamente con Google, e i conteggi restano quelli di tutti i soci attivi

### Requirement: Doppioni scartati
Ogni gruppo dell'avviso Possibili doppioni SHALL avere un pulsante per segnarlo come "non doppione", salvato nel database per ogni coppia di persone del gruppo. Un gruppo in cui tutte le coppie sono scartate MUST NOT comparire. Il direttivo SHALL poter rimettere tutte le coppie scartate.

#### Scenario: Telefono di famiglia
- **WHEN** due persone diverse hanno lo stesso telefono e il direttivo preme "Non è un doppione"
- **THEN** il gruppo sparisce dall'avviso, anche ricaricando la pagina o da un altro dispositivo

#### Scenario: Persona nuova con lo stesso telefono
- **WHEN** un gruppo è stato scartato e arriva una terza persona con lo stesso telefono
- **THEN** l'avviso mostra di nuovo il gruppo con tutte e tre le righe

#### Scenario: Ripensamento
- **WHEN** il direttivo preme "Mostrale di nuovo"
- **THEN** tutte le coppie scartate tornano a comparire tra i possibili doppioni

#### Scenario: Socio semplice
- **WHEN** un socio con ruolo `socio` chiama `POST /api/admin/doppioni-scartati`
- **THEN** la risposta è 403 "Riservato al direttivo."

### Requirement: Motivo dei possibili doppioni
Ogni gruppo dell'avviso Possibili doppioni SHALL dire cosa hanno in comune le righe: stesso nome e cognome, oppure stesso telefono con il numero. Le email MUST essere confrontate così come sono.

#### Scenario: Stesso telefono
- **WHEN** due righe sono segnalate perché hanno lo stesso telefono
- **THEN** il gruppo dice "Stesso telefono" con il numero

#### Scenario: Email con il più
- **WHEN** una persona ha l'email `nome@esempio.it` e un'altra `nome+altro@esempio.it`
- **THEN** le due email sono considerate diverse e non bastano a segnalarle come doppioni

### Requirement: Elenco soci leggibile
L'elenco soci del direttivo SHALL stare nella larghezza della pagina da computer, senza testi spezzati lettera per lettera: nome e contatti SHALL stare nella stessa colonna con un contatto per riga, e la colonna Accesso SHALL mostrare etichetta, ultimo accesso, invito e pulsante su righe separate. Su telefono ogni socio SHALL restare una scheda.

#### Scenario: Socio mai entrato
- **WHEN** un socio non è mai entrato nel sito
- **THEN** la colonna Accesso mostra "Mai entrato" senza la riga "Ultimo accesso: —"

### Requirement: Menu Azioni nell'elenco soci
Le azioni meno frequenti di una riga dell'elenco soci (Altre email, Unisci, Nuova password, Rimuovi Google, Disattiva o Riattiva) SHALL stare in un menu "Azioni" che si chiude dopo la scelta, con Esc o con un clic fuori.

#### Scenario: Azioni dal menu
- **WHEN** il direttivo preme "Azioni" sulla riga di un socio
- **THEN** vede i pulsanti Altre email, Unisci, Nuova password e Disattiva, e premendo Esc il menu si chiude

### Requirement: Nuova uscita a passi
Il pannello SHALL creare una nuova uscita con un percorso di 4 passi (Da dove parti, Quando e dove, Iscrizioni,
Pagina e anteprima) con barra di avanzamento, pulsanti Indietro e Avanti ed errori mostrati sotto il campo.
*Modifica dati* SHALL usare gli stessi passi.

#### Scenario: Data passata
- **WHEN** nel secondo passo si sceglie una data già passata
- **THEN** sotto il campo compare "La data è già passata" e Avanti non porta al passo successivo

### Requirement: Punto di partenza della nuova uscita
Il primo passo SHALL permettere di partire da una scheda tecnica del foglio (se configurato), da un'uscita già fatta
o da zero. Partendo da un'uscita già fatta SHALL essere copiati titolo, tipo, ritrovo, dati tecnici, posti e pagina,
ma non data, scadenza e iscrizioni.

#### Scenario: Partenza da una scheda tecnica
- **WHEN** il direttivo sceglie la scheda "Il Giro del Diavolo" nel primo passo
- **THEN** nel secondo passo titolo, difficoltà, dislivello e ritrovo sono già compilati con i dati della scheda

#### Scenario: Rifare un'uscita
- **WHEN** il direttivo sceglie "Rifai" su un'uscita dell'anno scorso
- **THEN** il nuovo percorso ha i suoi dati e la sua pagina, con la data vuota e nessun iscritto

### Requirement: Uscita in bozza
Un'uscita SHALL poter essere salvata come bozza (`eventi.bozza = 1`). Una bozza SHALL essere visibile solo nel
pannello del direttivo con l'etichetta "Bozza" e MUST NOT comparire in home, calendario, archivio, pagina pubblica,
calendario ICS, numeri della comunità, statistiche e assistente, né accettare iscrizioni. Un'uscita pubblicata con
iscritti MUST NOT tornare bozza.

#### Scenario: Bozza nascosta
- **WHEN** il direttivo salva un'uscita come bozza
- **THEN** `GET /api/eventi` e il calendario ICS non la contengono e il pannello la mostra con l'etichetta "Bozza"

#### Scenario: Iscrizione a una bozza
- **WHEN** qualcuno invia un'iscrizione all'id di un'uscita in bozza
- **THEN** la risposta è 404 come per un'uscita inesistente

#### Scenario: Pubblicazione della bozza
- **WHEN** il direttivo preme "Pubblica" su una bozza
- **THEN** l'uscita compare nel calendario e accetta iscrizioni

### Requirement: Ripresa del lavoro interrotto
Il percorso SHALL salvare i campi sul dispositivo a ogni passo e, se viene chiuso prima della fine, SHALL proporre
alla stessa persona, entro 30 giorni, di riprendere o ricominciare. I dati salvati sul dispositivo SHALL essere cancellati alla
pubblicazione, al salvataggio come bozza, all'uscita dall'account e quando entra un'altra persona.

#### Scenario: Finestra chiusa per sbaglio
- **WHEN** il direttivo chiude il browser al terzo passo e poi riapre "Nuova uscita"
- **THEN** il sito chiede "Riprendi l'uscita che stavi preparando?" e riparte dal terzo passo con i campi compilati

### Requirement: Interruttore del pulsante Quiz nella scheda Pagine del sito
L'interruttore "Mostra il pulsante Quiz nel sito" SHALL stare in cima alla scheda "Pagine del sito" del pannello del direttivo, perché decide cosa compare nel menu e nella home del sito, e SHALL NOT comparire nella scheda "Bacheca e documenti".

#### Scenario: Spegnere il pulsante Quiz
- **WHEN** un membro del direttivo apre "Pagine del sito" e spegne l'interruttore del pulsante Quiz
- **THEN** l'interruttore resta spento, anche ricaricando la pagina, e il pulsante Quiz sparisce dal sito

### Requirement: Avvisi email nella finestra degli iscritti
Scegliendo Annullata o Rimandata il pannello SHALL chiedere conferma dicendo che iscritti e lista d'attesa
riceveranno un'email. La finestra degli iscritti SHALL mostrare quanti avvisi email dell'uscita sono stati inviati,
quanti sono in coda e quanti hanno dato errore, e dire se l'invio delle email non è configurato. Dopo il salvataggio
di una modifica di data, ora o ritrovo il messaggio SHALL dire quante persone riceveranno l'email.

#### Scenario: Annullamento con conferma
- **WHEN** il direttivo sceglie Annullata e poi Annulla nella conferma
- **THEN** l'uscita resta in programma e non parte nessuna email

#### Scenario: Riepilogo
- **WHEN** il direttivo apre gli iscritti di un'uscita annullata da poco
- **THEN** vede per esempio "Avvisi email: 12 inviati, 2 in coda"

### Requirement: Interruttori delle funzioni del sito
Le funzioni non essenziali del sito SHALL essere elencate in un unico registro con chiave, nome, descrizione e valore predefinito. Il direttivo SHALL poterle accendere e spegnere dalla card "Funzioni del sito" della scheda Pagine del sito (`PUT /api/admin/impostazioni/funzioni`); `GET /api/impostazioni` SHALL restituire per ognuna se è accesa, con il predefinito finché il direttivo non la cambia.

#### Scenario: Funzione mai toccata
- **WHEN** il direttivo non ha mai cambiato l'interruttore di una funzione
- **THEN** `/api/impostazioni` la riporta con il suo valore predefinito

#### Scenario: Il direttivo spegne una funzione
- **WHEN** il direttivo spegne "Calendario, Maps e Condividi nella pagina dell'evento"
- **THEN** entro un minuto le pagine degli eventi non mostrano più quei pulsanti

#### Scenario: Socio senza permessi
- **WHEN** un socio che non è del direttivo prova a cambiare un interruttore
- **THEN** riceve 403

#### Scenario: Funzione sconosciuta
- **WHEN** arriva una chiave che non è nel registro
- **THEN** la richiesta è rifiutata con 400 e nulla viene salvato

### Requirement: Rinnovi da controllare
La scheda Richieste del pannello SHALL mostrare la sezione "Rinnovi da controllare" con i rinnovi inviati dai soci:
nome e cognome, numero di tessera, scadenza attuale, tessera scelta, modo di pagamento, data e link "Ricevuta" che
apre il file solo per il direttivo. Ogni rinnovo da controllare SHALL avere i pulsanti "Registrato", che chiede
conferma di aver aggiornato la scadenza nel Libro Soci, e "Scarta". I rinnovi decisi negli ultimi 60 giorni SHALL
restare visibili con il loro stato.

#### Scenario: Rinnovo registrato
- **WHEN** un membro del direttivo apre la ricevuta di un rinnovo, aggiorna la scadenza nel Libro Soci e preme "Registrato"
- **THEN** dopo la conferma il rinnovo risulta registrato e il socio lo vede nel suo Profilo

#### Scenario: Ricevuta per un socio
- **WHEN** un socio prova ad aprire l'indirizzo della ricevuta di un rinnovo
- **THEN** la risposta è un errore 403

### Requirement: Registro e notifiche dei rinnovi
Ogni decisione su un rinnovo SHALL finire nel registro del direttivo e la campanella SHALL contare anche i rinnovi
arrivati dall'ultimo controllo.

#### Scenario: Notifica di un rinnovo
- **WHEN** un socio invia la ricevuta di rinnovo e un membro del direttivo ha le notifiche attive
- **THEN** la notifica successiva conta il rinnovo arrivato

### Requirement: Interruttore del rinnovo dal sito
Tra le funzioni del sito SHALL esserci l'interruttore "Rinnovo della tessera dal sito con ricevuta", acceso di default. Da spento il
Profilo e la Bacheca dei soci SHALL NOT mostrare la sezione di rinnovo e il server SHALL rifiutare nuovi rinnovi; i
rinnovi già arrivati SHALL restare nella sezione "Rinnovi da controllare".

#### Scenario: Rinnovo spento
- **WHEN** il direttivo spegne "Rinnovo della tessera dal sito con ricevuta" e un socio con tessera scaduta apre il Profilo
- **THEN** la sezione "Quota e rinnovo" non c'è e un invio diretto al server riceve un errore

### Requirement: Interruttore del pagamento con PayPal
Tra le funzioni del sito SHALL esserci l'interruttore "Pagamento con PayPal" e la scheda Richieste SHALL avere il
campo per il nome paypal.me dell'associazione, che accetta anche il link incollato. Il nome SHALL essere fatto di lettere e numeri, da 1 a 20
caratteri. Il pagamento con PayPal SHALL partire spento e SHALL comparire a soci e visitatori solo da acceso e con un
nome valido.

#### Scenario: Link incollato
- **WHEN** il direttivo incolla `https://www.paypal.com/paypalme/TreQuintiProva` e accende l'interruttore
- **THEN** il sito salva il nome `TreQuintiProva` e modulo di adesione e rinnovo mostrano "Paga con PayPal"

#### Scenario: Nome non valido
- **WHEN** il direttivo scrive un nome con spazi o simboli
- **THEN** il sito mostra un errore e non salva

### Requirement: Interruttori delle email di conferma
Il direttivo SHALL poter accendere e spegnere separatamente le email di conferma (iscrizione, modifica, disdetta,
ricevuta dell'adesione), il promemoria della sera prima e il file per il calendario allegato. All'inizio SHALL essere
tutti accesi. Con un interruttore spento il sito SHALL NOT accodare nuove email di quel tipo e SHALL segnare saltate quelle
già in coda, senza spedirle.

#### Scenario: Promemoria spento
- **WHEN** il direttivo spegne "Promemoria la sera prima"
- **THEN** il giorno prima delle uscite nessun iscritto riceve il promemoria, e le conferme continuano a partire

#### Scenario: Calendario spento
- **WHEN** il direttivo spegne "File per il calendario"
- **THEN** le email di conferma partono senza allegato

#### Scenario: Conferme spente con la coda piena
- **WHEN** ci sono conferme in coda e il direttivo spegne "Email di conferma"
- **THEN** quelle conferme non partono

### Requirement: Interruttori del registro errori e del riepilogo
La card "Funzioni del sito" SHALL avere gli interruttori "Registro e avviso degli errori" e "Riepilogo settimanale per email", accesi finché il direttivo non li spegne.

#### Scenario: Riepilogo spento
- **WHEN** il direttivo spegne "Riepilogo settimanale per email"
- **THEN** il lunedì non parte nessun riepilogo, mentre registro e avviso degli errori continuano

### Requirement: Invio dal sito delle comunicazioni
La sezione Comunicazioni SHALL spiegare la differenza tra "Apri in posta" (parte dal programma di posta di chi lo usa) e "Invia dal sito" (un'email a ciascuno da "3/5 Trekking Team", risposte alla casella dell'associazione). "Invia dal sito" SHALL chiedere conferma con la finestra di livello forte, con numero e nomi dei destinatari, oggetto, testo e quando partono le email, e SHALL esserci solo con la funzione omonima accesa.

#### Scenario: Invio dal sito
- **WHEN** il direttivo sceglie "Informazioni utili", preme "Invia dal sito" su un'uscita con 12 iscritti e 3 in lista d'attesa, mette la spunta e conferma
- **THEN** partono 12 email con l'oggetto e il testo scritti, da "3/5 Trekking Team", e la comunicazione compare nell'elenco delle inviate

#### Scenario: Ripensamento
- **WHEN** il direttivo preme "Invia dal sito" e poi Annulla
- **THEN** non parte nessuna email e non viene salvato niente

#### Scenario: Doppio clic
- **WHEN** la stessa comunicazione per la stessa uscita viene inviata di nuovo entro 10 minuti
- **THEN** il sito non la rispedisce e dice che è appena partita

#### Scenario: Limite delle 24 ore
- **WHEN** restano 10 email nel limite di oggi e gli iscritti sono 25
- **THEN** la conferma dice che 10 email partono adesso e le altre 15 appena il limite lo permette

#### Scenario: Annullamento già automatico
- **WHEN** il direttivo sceglie il modello Annullamento su un'uscita già segnata come Annullata o Rimandata
- **THEN** la sezione ricorda che il sito ha già avvisato gli iscritti e che questo testo serve solo per aggiungere qualcosa

#### Scenario: Funzione spenta
- **WHEN** il direttivo spegne "Invio dal sito delle comunicazioni ai partecipanti"
- **THEN** il pulsante "Invia dal sito" non c'è e il Worker rifiuta l'invio

### Requirement: Storico delle comunicazioni inviate
La sezione SHALL elencare le comunicazioni inviate dal sito per l'uscita con data, oggetto, chi le ha inviate e quante email sono partite, in coda o non riuscite.

#### Scenario: Elenco
- **WHEN** il direttivo riapre gli iscritti di un'uscita a cui ha mandato "Informazioni utili" a 12 persone
- **THEN** vede la comunicazione con data, oggetto, il suo nome e "12 inviate"

### Requirement: Barra del registro presenze
Dal giorno dell'uscita, sopra l'elenco iscritti SHALL esserci il numero di presenti sugli iscritti validi, il pulsante "Tutti presenti", che dopo conferma riporta presenti tutti gli assenti, e il pulsante "Presenze a posto", che registra chi ha controllato e quando e lo mostra al suo posto. Le presenze SHALL restare modificabili anche dopo.

#### Scenario: C'erano tutti
- **WHEN** il direttivo apre il registro di un'uscita di ieri e preme "Presenze a posto" senza spegnere nulla
- **THEN** tutti gli iscritti validi risultano presenti e la barra dice chi ha segnato le presenze e quando

#### Scenario: Tutti presenti dopo un errore
- **WHEN** il direttivo ha segnato per sbaglio tre assenti e preme "Tutti presenti" confermando
- **THEN** i tre tornano presenti

### Requirement: Promemoria delle presenze al direttivo
Con la funzione `promemoria_presenze` accesa e l'email configurata, dalle 9 (ora italiana) del giorno dopo un'uscita pubblicata, non rimandata né annullata, con almeno un iscritto valido e presenze non ancora a posto, il sistema SHALL mandare a ogni membro attivo del direttivo una sola email con titolo, data e numero di iscritti delle uscite da controllare e il link al registro presenze. L'email SHALL NOT contenere nomi di soci o ospiti. Ogni uscita SHALL avere il promemoria una volta sola.

#### Scenario: Mattina dopo l'uscita
- **WHEN** domenica c'è stata un'uscita con 14 iscritti e lunedì alle 9 nessuno ha ancora premuto "Presenze a posto"
- **THEN** ogni membro attivo del direttivo riceve un'email "Chi c'era?" con il link al registro di quell'uscita, e alle 10 non ne parte un'altra

#### Scenario: Già controllata
- **WHEN** un membro del direttivo ha premuto "Presenze a posto" la sera stessa dell'uscita
- **THEN** la mattina dopo non parte nessun promemoria e l'uscita non compare in "Presenze da segnare"

#### Scenario: Link dall'email
- **WHEN** un membro del direttivo apre il link dell'email
- **THEN** dopo l'accesso vede la scheda Uscite con la finestra degli iscritti di quell'uscita già aperta

### Requirement: Presenze da segnare
Con la funzione `promemoria_presenze` accesa, la scheda Uscite del direttivo SHALL mostrare la card "Presenze da segnare" con le uscite di oggi, dalla mattina, e degli ultimi 14 giorni nelle condizioni del promemoria, quelle di oggi in cima con "Oggi", ciascuna con il pulsante "Segna le presenze" che apre il registro. Con la funzione spenta non partono promemoria e la card SHALL NOT comparire; il registro presenze resta.

#### Scenario: Uscita in attesa
- **WHEN** un'uscita di tre giorni fa non ha ancora le presenze a posto
- **THEN** compare nella card e "Segna le presenze" apre la sua finestra iscritti

#### Scenario: Al punto di ritrovo
- **WHEN** la mattina dell'uscita un membro del direttivo apre la scheda Uscite dal telefono
- **THEN** l'uscita del giorno compare in cima alla card con "Oggi" e "Segna le presenze" apre il registro; se preme "Presenze a posto" il giorno dopo non parte il promemoria

#### Scenario: Funzione spenta
- **WHEN** il direttivo spegne "Promemoria presenze dopo l'uscita" nelle Funzioni del sito
- **THEN** non partono email e la card "Presenze da segnare" non compare, mentre il registro presenze resta

### Requirement: Proposte mostrate ai soci
Nella card Proposte il direttivo SHALL vedere per ogni proposta lo stato e il numero di voti, con le proposte visibili
ai soci ordinate per voti, e SHALL poter mostrarla ai soci, toglierla dai soci, chiuderla o segnarla "Diventata un
evento". Ogni cambio di stato SHALL finire nel registro con il titolo della proposta e senza il nome dell'autore.
Archiviare una proposta SHALL cancellare anche i suoi voti.

#### Scenario: Mostrare una proposta
- **WHEN** il direttivo preme "Mostra ai soci" su una proposta nuova
- **THEN** la proposta diventa votabile nell'area soci e il registro annota il cambio

#### Scenario: Idea realizzata
- **WHEN** il direttivo preme "Diventata un evento"
- **THEN** la proposta non è più votabile e compare tra le idee diventate eventi

### Requirement: Invio delle email con Gmail
Il sito SHALL spedire le email con l'API Gmail del Google Workspace dell'associazione, a nome di un utente del dominio indicato nella configurazione, con mittente `3/5 Trekking Team <noreply@trequintitrekking.it>` e risposte alla casella dell'associazione. Il sito SHALL chiedere a Google solo il permesso di invio (`gmail.send`), mai di lettura. Senza l'utente Workspace e l'account di servizio configurati, il sito SHALL NOT tentare invii e il pannello SHALL dire che l'invio non è configurato.

#### Scenario: Email inviata da Gmail
- **WHEN** il direttivo invia l'email di primo accesso a un socio e la configurazione è completa
- **THEN** il socio riceve l'email da `noreply@trequintitrekking.it` e, se risponde, la risposta arriva alla casella dell'associazione

#### Scenario: Delega non ancora attiva
- **WHEN** Google rifiuta il token perché la delega nell'amministrazione Workspace manca
- **THEN** l'invito resta in coda e parte da solo quando la delega è attiva

#### Scenario: Invio non configurato
- **WHEN** manca l'utente Workspace da cui spedire
- **THEN** il pannello dice che l'invio non è configurato e non parte nessuna email

### Requirement: Email di prova
Il pannello del direttivo SHALL permettere di mandare una email di prova a un indirizzo scelto da chi la manda, precompilato con l'email di chi è entrato. L'email SHALL partire subito, con lo stesso mittente e la stessa risposta delle email ai soci, fuori dalla coda e dal limite giornaliero delle email di primo accesso. Solo il direttivo SHALL poter usare l'invio di prova, al massimo 10 volte ogni 15 minuti per persona.

#### Scenario: Prova riuscita
- **WHEN** un membro del direttivo lascia il proprio indirizzo nel campo e preme "Invia email di prova"
- **THEN** l'email parte subito da `noreply@trequintitrekking.it` e il pannello dice che è stata inviata a quell'indirizzo

#### Scenario: Indirizzo scelto
- **WHEN** un membro del direttivo scrive un altro indirizzo valido e preme "Invia email di prova"
- **THEN** l'email parte verso l'indirizzo scritto

#### Scenario: Invio non configurato
- **WHEN** manca l'utente Workspace da cui spedire
- **THEN** il pulsante è disattivato e il pannello dice che l'invio non è configurato

#### Scenario: Troppe prove
- **WHEN** un membro del direttivo ha già mandato 10 email di prova negli ultimi 15 minuti
- **THEN** l'undicesima non parte e il pannello dice di riprovare più tardi

#### Scenario: Socio senza ruolo direttivo
- **WHEN** un socio prova a chiamare l'invio di prova
- **THEN** riceve un rifiuto e nessuna email parte

### Requirement: Errore preciso dell'email di prova
Se l'email di prova non parte, il pannello SHALL mostrare il passo che ha fallito, il codice e il messaggio di errore restituito da Google, con un suggerimento sulla causa probabile. Una chiave dell'account di servizio che il sito non riesce a leggere SHALL essere segnalata come tale, con il motivo, e mai come errore di rete. Il sito SHALL accettare la chiave sia come sola `private_key` (anche tra virgolette o con i `\n` scritti come testo) sia come intero file JSON dell'account di servizio.

#### Scenario: Delega mancante
- **WHEN** Google rifiuta il token con `unauthorized_client`
- **THEN** il pannello mostra che il token non è stato concesso, il codice e il messaggio di Google, e suggerisce di controllare la delega a livello di dominio con lo scope `gmail.send`

#### Scenario: Gmail rifiuta l'invio
- **WHEN** il token è concesso ma l'API Gmail risponde con un errore
- **THEN** il pannello mostra il codice HTTP e il messaggio di Gmail, e suggerisce di controllare che l'API Gmail sia attiva e che il mittente sia l'utente o un suo alias

#### Scenario: Chiave non leggibile
- **WHEN** il secret della chiave è tagliato o contiene testo in più
- **THEN** il pannello dice che il sito non riesce a leggere la chiave, mostra il motivo e suggerisce di ricreare il secret con `private_key` del file JSON, senza chiamare Google

#### Scenario: File JSON intero
- **WHEN** nel secret della chiave è incollato l'intero file JSON dell'account di servizio
- **THEN** il sito ne prende `private_key` e l'email parte

### Requirement: Anno della quota salvato a campo finito
Nell'elenco Soci l'anno della quota SHALL salvarsi quando si esce dal campo o si preme Invio, solo se è vuoto o di quattro cifre e se è cambiato; un valore diverso MUST essere segnalato senza salvarlo.

#### Scenario: Scrittura di un anno
- **WHEN** il direttivo scrive 2026 e passa al campo successivo
- **THEN** parte un solo salvataggio con 2026

### Requirement: Disattivazioni confermate dal direttivo
Quando la sincronizzazione del foglio soci si è fermata per la soglia di sicurezza, la scheda Foglio soci SHALL mostrare "Disattiva comunque" che, dopo una conferma, sincronizza con `{ forza: true }`.

#### Scenario: Soglia superata
- **WHEN** l'ultima sincronizzazione dice che il foglio farebbe disattivare troppi soci
- **THEN** compare "Disattiva comunque" e, confermato, i soci tolti dal foglio vengono disattivati

### Requirement: Esiti veri nel pannello
Le azioni del pannello SHALL mostrare l'esito reale: la finestra del passaggio di un iscritto MUST restare aperta con un messaggio se il salvataggio non riesce, "Approva" SHALL aggiornare anche l'elenco Soci e "Ricontrolla adesso" del foglio Wrapped SHALL leggere dal server e mostrare l'errore.

#### Scenario: Passaggio non salvato
- **WHEN** il salvataggio del passaggio fallisce
- **THEN** la finestra resta aperta con "Salvataggio non riuscito: riprova."

### Requirement: Importazione dello storico prudente
L'importazione dello storico delle presenze SHALL leggere "12.5" come 12,5 e "1.200" come 1200. Le assenze SHALL essere segnate solo ai soci iscritti sul sito e solo negli eventi in cui tutti i nomi del foglio sono abbinati a un socio; gli ospiti MUST NOT essere toccati e gli altri eventi SHALL restare da controllare, con il loro numero nell'esito. Due giorni consecutivi SHALL essere uniti solo con lo stesso titolo o con più di metà delle parole significative in comune.

#### Scenario: Nome non abbinato
- **WHEN** nel foglio di un'escursione c'è un nome saltato e un socio iscritto sul sito non compare
- **THEN** il socio non risulta assente e l'evento resta da controllare nel registro presenze

#### Scenario: Ospite iscritto
- **WHEN** un evento importato ha un ospite iscritto dal sito
- **THEN** la sua presenza resta com'era

#### Scenario: Una parola in comune
- **WHEN** il foglio ha "Pania della Croce" un sabato e "Pania Secca" la domenica
- **THEN** sono due escursioni distinte

### Requirement: Importazione dello storico delle presenze
Il direttivo SHALL poter importare una volta, dalla scheda Foglio soci, le presenze passate da un foglio Google condiviso con l'account di servizio, con schede che hanno le colonne Socio, Data e NomeEscursione. Prima di salvare il sito SHALL mostrare un'anteprima senza scrivere nulla. Le presenze SHALL diventare iscrizioni confermate agli eventi passati e MUST NOT essere duplicate se l'import si ripete.

#### Scenario: Anteprima
- **WHEN** il direttivo incolla il link del foglio e preme Anteprima
- **THEN** vede per ogni escursione la data, l'evento abbinato o "nuovo in archivio" e quanti partecipanti sono abbinati, e il database non cambia

#### Scenario: Import ripetuto
- **WHEN** il direttivo importa due volte lo stesso foglio
- **THEN** ogni socio ha una sola presenza per escursione

### Requirement: Uscite di più giorni nello storico
Le uscite di più giorni del foglio (giorni consecutivi con lo stesso titolo) SHALL diventare una sola escursione con la data del primo giorno, km e dislivello sommati e ogni socio contato una volta.

#### Scenario: Uscita di due giorni
- **WHEN** il foglio ha "Alta Via (Day 1)" il 19 luglio 2025 con 10 km e "Alta Via (Day 2)" il 20 luglio con 12 km, e nessun evento in quei giorni
- **THEN** l'import crea un solo evento "Alta Via" del 19 luglio 2025 con 22 km, e chi c'era in entrambi i giorni ha una presenza

### Requirement: Abbinamento delle escursioni agli eventi
Ogni escursione SHALL essere abbinata all'evento passato in uno dei suoi giorni con almeno una parola significativa del titolo in comune, archivio del vecchio sito compreso. Se non c'è, l'import SHALL creare un evento passato con nome, data, km e dislivello del foglio, e l'anteprima SHALL segnalare un evento dello stesso giorno con titolo diverso. Se l'evento abbinato non ha km o dislivello, l'import SHALL completarli con i valori del foglio, senza cambiare quelli già scritti.

#### Scenario: Evento già in archivio
- **WHEN** il foglio ha "Monte Prova" il 16 marzo 2025 e l'archivio ha "Giro del Monte Prova" in quella data
- **THEN** le presenze vanno su quell'evento e non se ne crea uno nuovo

#### Scenario: Evento d'archivio senza km
- **WHEN** l'evento abbinato non ha km né dislivello e il foglio dice 9 km e 480 m
- **THEN** dopo l'import l'evento ha 9 km e 480 m, e un evento che aveva già 7 km resta a 7 km

#### Scenario: Stesso giorno, titolo diverso
- **WHEN** il foglio ha "Prado e Cusna" in un giorno in cui l'archivio ha "Monte Altro e Monte Lontano"
- **THEN** l'anteprima mostra l'escursione come nuova in archivio e cita l'evento dello stesso giorno con il titolo diverso

### Requirement: Abbinamento dei nomi ai soci
Ogni nome del foglio SHALL essere abbinato al socio con lo stesso nome e cognome, in qualunque ordine e senza badare a maiuscole, accenti e apostrofi, anche se oggi non è attivo. Un nome senza socio o con più soci possibili MUST NOT essere abbinato da solo: l'anteprima SHALL elencarlo per una scelta del direttivo (un socio oppure "salta"). Le persone saltate MUST NOT essere salvate e i nomi MUST NOT finire nei log né nel registro, che riporta solo i numeri.

#### Scenario: Omonimi
- **WHEN** due soci del sito hanno lo stesso nome e cognome di una riga del foglio
- **THEN** il nome compare tra quelli da scegliere e non viene abbinato a nessuno finché il direttivo non sceglie

#### Scenario: Ospite
- **WHEN** un nome del foglio non corrisponde a nessun socio e il direttivo lascia "salta"
- **THEN** l'import non salva nulla per quella persona

#### Scenario: Storico nel profilo
- **WHEN** l'import ha salvato 12 presenze di un socio
- **THEN** il socio in "I miei eventi" vede 12 eventi fatti e i traguardi aggiornati

### Requirement: Conferma dei ruoli che cambiano l'accesso

Nell'elenco soci, dare o togliere il ruolo Direttivo e togliere il ruolo Socio SHALL chiedere conferma con la finestra
del sito, che dice cosa cambia per la persona; finché non si conferma il ruolo SHALL restare com'era. Il ruolo
Volontario SHALL salvarsi subito.

#### Scenario: Accesso al direttivo

- **WHEN** un membro del direttivo accende "Direttivo" sulla riga di un socio
- **THEN** compare la finestra "Dare a Nome Cognome l'accesso al direttivo?" e il ruolo si salva solo con "Dai l'accesso"

#### Scenario: Ripensamento

- **WHEN** nella finestra si preme "Annulla"
- **THEN** l'interruttore torna spento e nulla si salva

### Requirement: Funzioni del sito in gruppi

La card "Funzioni del sito" SHALL mostrare le funzioni divise in gruppi che si aprono, ognuno con quante funzioni sono
accese. Ogni funzione SHALL appartenere a un gruppo.

#### Scenario: Gruppo chiuso

- **WHEN** un membro del direttivo apre "Funzioni del sito"
- **THEN** vede i gruppi con "N accese su M" e apre solo quello che gli serve

### Requirement: Apertura delle iscrizioni nel percorso dell'uscita
Nel passo "Iscrizioni" del percorso dell'uscita il direttivo SHALL poter indicare giorno e ora (ora italiana) da cui
si aprono le iscrizioni, oppure lasciarlo vuoto per aprirle subito. Un salvataggio senza il campo SHALL lasciare
l'apertura com'era.

#### Scenario: Apertura salvata
- **WHEN** il direttivo indica giovedì alle 20:00 e salva
- **THEN** riaprendo l'uscita trova giovedì alle 20:00 e l'elenco pubblico mostra "Iscrizioni dal giovedì … alle 20:00"

#### Scenario: Apertura tolta
- **WHEN** il direttivo svuota il campo e salva
- **THEN** le iscrizioni sono aperte subito

### Requirement: Contatto per il giorno dell'uscita
Nel percorso dell'uscita il direttivo SHALL poter scrivere e cancellare un contatto per il giorno dell'uscita (al
massimo 120 caratteri, per esempio nome e telefono). Il contatto SHALL arrivare solo agli iscritti, nella scheda del
giorno, e SHALL NOT comparire in elenco pubblico, calendari, pagine pubbliche o email. Un salvataggio senza il campo
SHALL lasciarlo com'era.

#### Scenario: Contatto salvato
- **WHEN** il direttivo scrive il contatto e salva l'uscita
- **THEN** riaprendo l'uscita il contatto c'è, e `GET /api/eventi` non lo contiene

#### Scenario: Salvataggio senza il campo
- **WHEN** arriva un salvataggio dell'uscita senza il campo contatto
- **THEN** il contatto resta quello di prima

### Requirement: Liste dello zaino
In "Pagine del sito" il direttivo SHALL trovare la card "Lista dello zaino" con quattro liste (inverno, primavera,
estate, autunno), una voce per riga, al massimo 40 voci da 80 caratteri per stagione. Finché il direttivo non le
salva SHALL valere una lista di partenza per ogni stagione. Il salvataggio SHALL finire nel registro del direttivo.

#### Scenario: Lista cambiata
- **WHEN** il direttivo aggiunge "Ciaspole" alla lista dell'inverno e salva
- **THEN** i soci iscritti a un'escursione di gennaio trovano "Ciaspole" nel loro zaino

#### Scenario: Liste di partenza
- **WHEN** il direttivo non ha mai salvato le liste
- **THEN** i soci vedono le liste di partenza e la card le mostra pronte da modificare

### Requirement: Calendario delle decorazioni
Nella scheda Pagine del sito il direttivo SHALL vedere le ricorrenze delle decorazioni in ordine di priorità, con quella di oggi segnata, e SHALL poter accendere o spegnere ognuna, cambiarne inizio e fine (giorno e mese; se la fine è prima dell'inizio il periodo continua nell'anno dopo), dare nome e date alla ricorrenza a scelta e spostare il compleanno, e aprirne l'anteprima. Pasqua e Carnevale SHALL avere date calcolate, non modificabili.

#### Scenario: Cambiare le date di Natale
- **WHEN** il direttivo porta l'inizio di Natale al 1 dicembre e salva
- **THEN** dal 1 dicembre `/api/impostazioni` riporta `stagione: "natale"`

### Requirement: Salvataggio del calendario controllato
`PUT /api/admin/impostazioni/stagioni` SHALL essere riservato al direttivo e SHALL accettare solo ricorrenze conosciute, date esistenti e nomi fino a 60 caratteri.

#### Scenario: Data non valida
- **WHEN** arriva una data come "02-30" o una ricorrenza sconosciuta
- **THEN** la richiesta è rifiutata con 400 e nulla viene salvato

#### Scenario: Socio senza permessi
- **WHEN** un socio che non è del direttivo prova a salvare il calendario
- **THEN** riceve 403

### Requirement: Presenze al ritrovo in Bacheca
Con la funzione "Uscita senza rete" accesa, il giorno dell'uscita la Bacheca del direttivo SHALL mostrare la card
"Presenze al ritrovo" con, per ogni uscita di oggi non annullata, non rimandata e non in bozza, i nomi degli iscritti
con il posto e l'interruttore "Presente" (tutti presenti di partenza), il conteggio e il link al registro completo.
La card SHALL funzionare senza rete: ogni tocco passa dalla coda delle azioni senza rete.

#### Scenario: Al ritrovo senza segnale
- **WHEN** un membro del direttivo, che ha aperto la Bacheca la mattina con la rete, senza segnale spegne "Presente"
  per un iscritto
- **THEN** il conteggio si aggiorna, la modifica resta in attesa e al ritorno della rete il registro segna l'assenza

### Requirement: Nomi delle presenze sul dispositivo
`GET /api/admin/presenze-oggi` SHALL restituire, solo al direttivo e con `cache-control: no-store`, id, nome e
presenza degli iscritti, mai contatti o note. Il dispositivo SHALL conservare quei nomi solo per il giorno, SHALL NOT
usarli dal giorno dopo e SHALL cancellarli al logout.

#### Scenario: Il giorno dopo
- **WHEN** il giorno dopo lo stesso membro apre la Bacheca senza rete
- **THEN** la card non mostra i nomi del giorno prima e la copia viene cancellata

#### Scenario: Socio senza ruolo
- **WHEN** un socio chiede `GET /api/admin/presenze-oggi`
- **THEN** riceve 403

#### Scenario: Solo nomi
- **WHEN** il direttivo legge le presenze di oggi
- **THEN** ogni iscritto ha solo id, nome e presenza, senza email, telefono o nota

### Requirement: Motivo della disattivazione nell'elenco soci
L'elenco soci SHALL dire con un testo se una persona è disattivata, distinguendo la disattivazione decisa dal direttivo da
quella dovuta al Libro Soci.

#### Scenario: Due persone disattivate
- **WHEN** il direttivo guarda l'elenco con una persona disattivata dal pannello e una uscita dal foglio
- **THEN** la prima ha "Disattivato dal direttivo" e la seconda "Non è più nel Libro Soci"

### Requirement: Ruolo Direttivo nell'unione di due righe
Unendo due righe della stessa persona, la riga unita SHALL avere il ruolo Direttivo solo se lo aveva almeno una riga
attiva.

#### Scenario: Riga disattivata con il ruolo Direttivo
- **WHEN** si uniscono la riga attiva di un socio e una riga disattivata che aveva il ruolo Direttivo
- **THEN** la riga unita è attiva e non ha il ruolo Direttivo

#### Scenario: Due righe attive
- **WHEN** si uniscono una riga attiva del direttivo e una riga attiva da socio
- **THEN** la riga unita ha il ruolo Direttivo

### Requirement: Riepilogo prima di unire
Prima dell'unione la finestra SHALL mostrare di ognuna delle due righe tutte le email, i ruoli e se è attiva. Quando la
riga unita avrà il ruolo Direttivo SHALL dirlo prima della conferma.

#### Scenario: Una delle due righe è del direttivo
- **WHEN** il direttivo sceglie due righe attive e una ha il ruolo Direttivo
- **THEN** la finestra avvisa che tutte le email elencate potranno entrare nel pannello

### Requirement: Accessi chiusi dal pannello
"Nuova password" e "Rimuovi Google" SHALL lasciare come unico modo di entrare la password temporanea mostrata al direttivo.
Disattivare una persona, darle o toglierle il ruolo Direttivo SHALL chiudere i suoi dispositivi e scollegare i suoi
assistenti AI, che MUST NOT tornare validi riattivandola.

#### Scenario: Nuova password a un account compromesso
- **WHEN** il direttivo genera una nuova password per un socio
- **THEN** dispositivi, Google, inviti, assistenti AI, vecchio link del calendario e vecchia password non valgono più

### Requirement: Accessi legati a un'email tolta
Togliere un'email SHALL chiudere i dispositivi, annullare gli inviti e togliere il Google con quell'indirizzo; se la
persona aveva ancora la password temporanea, o non le resta un altro modo di entrare, SHALL nascerne una nuova.

#### Scenario: Email sbagliata tolta
- **WHEN** il direttivo toglie un'email a cui era partito un invito
- **THEN** il link di quell'invito non vale più

### Requirement: Modifiche contemporanee dello stesso socio
La modifica di un socio SHALL cambiare solo i campi inviati e MUST avvenire solo se chi la fa è ancora nel direttivo e, quando
toglie un membro del direttivo, se ne resta almeno un altro attivo.

#### Scenario: Due modifiche insieme
- **WHEN** un membro del direttivo disattiva un socio mentre un altro ne cambia la tessera
- **THEN** valgono entrambe le modifiche

#### Scenario: Due direttivi che si tolgono a vicenda
- **WHEN** gli ultimi due membri del direttivo si tolgono il ruolo nello stesso momento
- **THEN** uno dei due resta nel direttivo

### Requirement: Ospiti da confermare nell'elenco
Nell'elenco degli iscritti e nella lista d'attesa un ospite che non ha ancora confermato SHALL avere l'etichetta "email da confermare", con la scadenza quando c'è, e il pulsante "Conferma posto" con cui il direttivo conferma al suo posto. Le comunicazioni ai partecipanti SHALL escluderlo finché non ha confermato.

#### Scenario: Ospite che non trova l'email
- **WHEN** l'ospite telefona e il direttivo preme "Conferma posto"
- **THEN** l'etichetta sparisce e il posto non scade più

### Requirement: Ospiti confermati solo da una persona
Il connettore per assistenti AI SHALL NOT poter confermare un ospite.

#### Scenario: Conferma chiesta da un assistente
- **WHEN** un assistente collegato usa "Conferma il posto" su un ospite da confermare
- **THEN** l'ospite resta da confermare

### Requirement: Email tolta e rimessa
Quando il direttivo toglie un'email secondaria il sito SHALL ricordare che è stata tolta da quella persona. Unire due righe MUST NOT rimetterla. Aggiungerla di nuovo a mano, creare un socio con quell'indirizzo o approvare una domanda che lo usa SHALL farla valere come le altre.

#### Scenario: Email rimessa
- **WHEN** il direttivo toglie un'email e poi crea un socio con lo stesso indirizzo
- **THEN** la sincronizzazione riconosce il socio nuovo da quell'email

### Requirement: Comunicazioni solo ai soci attivi
Le comunicazioni inviate dal sito SHALL NOT avere tra i destinatari i soci disattivati, né nella conferma né al momento dell'invio.

#### Scenario: Disattivato con l'email in coda
- **WHEN** un socio viene disattivato mentre la sua email è ancora in coda
- **THEN** l'email non parte

### Requirement: CSV con qualsiasi separatore
Nei CSV scaricati dal direttivo un segno da formula (`=`, `+`, `-`, `@`) dopo una virgola, un punto e virgola, una tabulazione o un a capo dentro una cella SHALL ricevere un apostrofo davanti. Fanno eccezione i numeri, come un telefono con il prefisso.

#### Scenario: File aperto con la virgola
- **WHEN** una nota contiene `ciao,=1+1` e il file si apre con la virgola come separatore
- **THEN** il foglio di calcolo mostra testo e non un risultato

### Requirement: Richiesta di adesione decisa una volta sola
Una richiesta di adesione già approvata o rifiutata MUST NOT essere decisa di nuovo; il sito SHALL rispondere che è già stata decisa.

#### Scenario: Due membri del direttivo
- **WHEN** uno approva una richiesta e un altro, con la pagina già aperta, la rifiuta
- **THEN** la richiesta resta approvata e il secondo legge che è già stata decisa

### Requirement: Comunicazione inviata per intero o per niente
Il testo di una comunicazione e le email ai destinatari SHALL essere registrati insieme, e due invii uguali nello stesso istante MUST NOT partire entrambi.

#### Scenario: Errore durante l'invio
- **WHEN** le email non entrano in coda per un errore
- **THEN** la comunicazione non compare tra quelle inviate e il direttivo può riprovare

#### Scenario: Doppio invio contemporaneo
- **WHEN** arrivano due invii uguali nello stesso istante
- **THEN** ogni partecipante riceve una sola email

### Requirement: Chiusura delle iscrizioni proposta una volta
Nel percorso "Nuova uscita" il sito SHALL proporre di chiudere le iscrizioni due giorni prima e SHALL aggiornare la proposta se
cambia la data, finché il direttivo non modifica il campo. Una data tolta o cambiata dal direttivo MUST restare com'è. Se la
proposta cadrebbe nel passato il campo SHALL restare vuoto. "Modifica dati" SHALL proporre una nuova chiusura solo se la data
dell'uscita cambia e la chiusura salvata è già passata.

#### Scenario: Chiusura tolta
- **WHEN** il direttivo svuota "Iscrizioni entro" e va avanti
- **THEN** il campo resta vuoto e il riepilogo dice "fino al giorno dell'uscita"

#### Scenario: Modifica di un'uscita senza chiusura
- **WHEN** il direttivo corregge il titolo di un'uscita senza chiusura delle iscrizioni e salva
- **THEN** l'uscita resta senza chiusura

#### Scenario: Uscita rimandata
- **WHEN** il direttivo sposta di un mese un'uscita con le iscrizioni già chiuse
- **THEN** il passo "Iscrizioni" propone la chiusura due giorni prima della nuova data

### Requirement: Eliminazione di un'uscita senza avvisi
La finestra che conferma l'eliminazione di un'uscita con iscritti SHALL dire che nessuno riceve un'email e SHALL
suggerire di segnarla prima come annullata.

#### Scenario: Uscita con iscritti
- **WHEN** il direttivo preme "Elimina" su un'uscita con 8 iscritti
- **THEN** la finestra dice che nessuno riceve un'email e che, se l'uscita salta, va prima segnata come annullata

### Requirement: Prossima uscita nel giorno di Roma
La prossima uscita in evidenza e i giorni che mancano SHALL essere calcolati con la data di Roma, qualunque sia il fuso
del dispositivo.

#### Scenario: Dispositivo in un altro fuso
- **WHEN** a Roma è già il 2 luglio e il dispositivo segna ancora il 1º luglio
- **THEN** un'uscita del 2 luglio risulta di oggi

### Requirement: Uscita cambiata mentre la si modifica
"Modifica dati" SHALL partire dai dati di quel momento. Se prima del salvataggio l'uscita è stata cambiata da altri, il sito
MUST NOT salvare e SHALL chiedere di ricaricare la pagina; se è stata cancellata SHALL dire che non c'è più.

#### Scenario: Due persone insieme
- **WHEN** due persone aprono "Modifica dati" della stessa uscita e la seconda salva dopo la prima
- **THEN** la seconda riceve l'avviso e i dati della prima restano

#### Scenario: Uscita cancellata
- **WHEN** si salva un'uscita che intanto è stata cancellata
- **THEN** compare "Uscita non trovata."

### Requirement: Scelte personali nell'unione di due righe
Unendo due righe della stessa persona il sito SHALL conservare il "no" al promemoria della sera prima se c'è in una delle due, il
riepilogo dei nuovi eventi se chiesto in una delle due, ritrovo e passaggio abituali della riga principale o, se mancano,
dell'altra, e la scadenza più lontana con il suo numero di tessera. Il link del calendario personale della riga tolta MUST NOT
passare alla riga che resta.

#### Scenario: Promemoria già rifiutato
- **WHEN** il direttivo unisce due righe e in una la persona aveva spento il promemoria
- **THEN** la persona continua a non riceverlo

### Requirement: Conferma prima di disattivare un socio
"Disattiva" nell'elenco soci SHALL chiedere conferma dicendo che la persona esce da tutti i dispositivi. "Riattiva" SHALL agire subito.

#### Scenario: Tocco per sbaglio
- **WHEN** un membro del direttivo tocca "Disattiva" e poi "Annulla"
- **THEN** il socio resta attivo

### Requirement: Esito vero delle azioni del direttivo
Un errore SHALL avere l'aspetto di un errore, e un valore non salvato MUST NOT restare nella cella come se lo fosse. Il registro del
direttivo MUST NOT annotare un'azione che non è avvenuta.

#### Scenario: Tessera non salvata
- **WHEN** il cambio del tipo di tessera non riesce
- **THEN** la cella torna al tipo di prima

#### Scenario: Stessa azione in due
- **WHEN** due membri del direttivo annullano insieme la stessa ricevuta
- **THEN** il secondo legge che è già annullata e il registro ha una voce sola

### Requirement: Foglio degli iscritti nel cestino
Il giro di controllo SHALL rifare il foglio di un'uscita quando quello di prima è nel cestino di Google Drive.

#### Scenario: Foglio cestinato per errore
- **WHEN** qualcuno sposta nel cestino il foglio di un'uscita in programma
- **THEN** entro i giri di controllo successivi l'uscita ha un foglio nuovo con gli iscritti

### Requirement: Differenze del foglio Wrapped con Google fermo
Se Google non risponde mentre si applicano le differenze, il sito SHALL conservare quelle già salvate, annotarle nel registro e dire
quante sono da rifare.

#### Scenario: Metà applicate
- **WHEN** Google smette di rispondere dopo che una parte delle scelte è stata salvata
- **THEN** la pagina mostra quante sono applicate e quante da rifare

### Requirement: Annullamento o rinvio inviato dal sito
Con l'uscita in programma e un testo che parla di annullamento o rinvio, la sezione SHALL offrire la casella "segna
anche l'uscita come Annullata" (o Rimandata), spuntata solo col modello "Annullamento". Con la spunta, alla conferma
di "Invia dal sito" il sito SHALL cambiare lo stato, con voce nel registro, e mandare il testo agli iscritti con il
posto; l'email automatica MUST NOT partire per loro e SHALL partire per la lista d'attesa.

#### Scenario: Annullamento dal sito
- **WHEN** il giorno prima di un'uscita in programma con 11 iscritti e 2 in lista d'attesa il direttivo sceglie
  "Annullamento", preme "Annulla l'uscita e invia", mette la spunta e conferma
- **THEN** l'uscita risulta Annullata, gli 11 ricevono solo il testo scritto, i 2 in coda ricevono l'email automatica
  di annullamento e alle 17 non parte nessun promemoria

#### Scenario: Rinvio scritto a mano
- **WHEN** il direttivo sceglie "Informazioni utili" e scrive nell'oggetto "Uscita rimandata per neve"
- **THEN** la sezione avvisa che l'uscita è ancora in programma e offre la casella "Rimandata", non spuntata

#### Scenario: Uscita già annullata
- **WHEN** il direttivo ha già segnato l'uscita come Annullata e poi manda il modello "Annullamento" dal sito
- **THEN** non c'è nessuna casella, parte solo la comunicazione e nel registro non c'è un secondo cambio di stato

### Requirement: Promemoria del cambio di stato
Se l'uscita è in programma e il testo parla di annullamento o di rinvio, la sezione SHALL ricordare che senza
cambiare lo stato la sera prima parte comunque il promemoria, e SHALL offrire il pulsante per segnare l'uscita come
Annullata o Rimandata dal menu dello stato, utile per chi scrive con posta, copia o Telegram. Se la casella resta
vuota, la conferma di "Invia dal sito" SHALL ricordarlo ancora. Frasi come "annullare l'iscrizione" MUST NOT
attivare l'avviso.

#### Scenario: Annullamento scritto senza cambiare lo stato
- **WHEN** il direttivo scrive "l'uscita di domani è annullata", lascia la casella vuota e preme "Invia dal sito"
- **THEN** la conferma dice che l'uscita resta in programma e che il promemoria partirà lo stesso

#### Scenario: Frase normale
- **WHEN** il testo dice "chi non può venire può annullare l'iscrizione dal sito"
- **THEN** la sezione non mostra nessun avviso

### Requirement: Elenco delle chiavi con scadenza
Il direttivo SHALL poter scrivere, cambiare e togliere dal pannello le chiavi del sito che scadono, ognuna con un nome e una data
di scadenza. L'elenco SHALL mostrare le chiavi dalla più vicina alla più lontana, con i giorni che mancano, ed evidenziare quelle
che scadono entro 30 giorni e quelle scadute. Il modulo MUST dire di non scrivere mai il valore della chiave.

#### Scenario: Data nuova dopo un rinnovo
- **WHEN** il direttivo cambia la data di una chiave con quella nuova e salva
- **THEN** l'elenco mostra la data nuova e la chiave non è più tra quelle in scadenza

### Requirement: Elenco delle chiavi controllato e riservato
Il server MUST rifiutare, senza salvare nulla, nomi vuoti o ripetuti e date che non esistono. L'elenco SHALL essere leggibile e
modificabile solo dal direttivo, e MUST NOT essere raggiungibile dal connettore per assistenti AI.

#### Scenario: Data impossibile
- **WHEN** arriva al server una chiave con scadenza 30 febbraio
- **THEN** la risposta è un errore che dice quale chiave correggere e l'elenco salvato non cambia

#### Scenario: Socio semplice
- **WHEN** un socio con ruolo `socio` chiede l'elenco
- **THEN** la risposta è 403 "Riservato al direttivo."

### Requirement: Destinatari degli avvisi tecnici
Il direttivo SHALL poter scrivere dal pannello gli indirizzi email che ricevono gli avvisi tecnici (chiavi in scadenza, errori nuovi e
riepilogo settimanale), al massimo 10. Il server MUST
rifiutare gli indirizzi non validi e salvare una volta sola quelli ripetuti. Senza indirizzi gli avvisi SHALL andare a quelli del
secret `EMAIL_RIEPILOGO` o, se manca, alla casella dell'associazione, e il pannello SHALL dire quali sono.

#### Scenario: Destinatario aggiunto
- **WHEN** il direttivo aggiunge un indirizzo e salva
- **THEN** scadenze, errori nuovi e riepilogo successivi arrivano anche a quell'indirizzo

#### Scenario: Indirizzo non valido
- **WHEN** uno degli indirizzi non è un'email valida
- **THEN** la risposta è un errore che riporta quell'indirizzo e l'elenco salvato non cambia

#### Scenario: Nessun destinatario
- **WHEN** l'elenco dei destinatari è vuoto e `EMAIL_RIEPILOGO` non è impostato
- **THEN** gli avvisi vanno alla casella dell'associazione e il pannello lo scrive

### Requirement: Interruttore degli avvisi di scadenza
La card "Funzioni del sito" SHALL avere l'interruttore "Avvisi per le chiavi in scadenza", acceso finché il direttivo non lo spegne.
Spento, le email MUST NOT partire; l'elenco e il numero nel menu SHALL restare.

#### Scenario: Avvisi spenti
- **WHEN** l'interruttore è spento e una chiave scade tra 7 giorni
- **THEN** non parte nessuna email e la chiave resta evidenziata nel pannello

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

### Requirement: Freno sui valori dei secret
Il pannello MUST dire di non scrivere mai i valori. Se un nome o un testo contiene qualcosa che somiglia al valore di una chiave, il
salvataggio MUST fermarsi senza salvare nulla, nel browser e nel server, con un messaggio che dice in quale voce e non ripete il valore.

#### Scenario: Token incollato per sbaglio
- **WHEN** il direttivo incolla un token nella spiegazione di una chiave e salva
- **THEN** il salvataggio si ferma, il messaggio nomina la chiave e il token non parte dal browser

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

### Requirement: Limite delle email regolabile dal pannello
In Gestione, Impostazioni il direttivo SHALL poter leggere e cambiare quante email il sito manda al massimo in 24 ore, vedendo quante ne sono partite nelle ultime 24 ore e quante sono in coda. Il valore MUST essere un numero intero da 200 a 1.800, senza valore salvato SHALL valere 1.000, e una modifica SHALL valere dall'invio seguente senza pubblicare il sito. Un valore non valido SHALL essere rifiutato con un messaggio, lasciando quello di prima.

#### Scenario: Limite abbassato
- **WHEN** nelle ultime 24 ore sono partite 300 email e il direttivo porta il limite a 250
- **THEN** le email in coda aspettano finché le partite nelle 24 ore scendono sotto 250

#### Scenario: Valore troppo alto
- **WHEN** il direttivo scrive 2.500
- **THEN** il pannello spiega che il massimo è 1.800 e il limite resta quello di prima

#### Scenario: Socio
- **WHEN** un socio che non è nel direttivo prova a leggere o cambiare il limite
- **THEN** la richiesta è rifiutata

### Requirement: Stima degli inviti in partenza oggi
Prima dell'invio a tutti i soci mai entrati, il numero di email che partono oggi SHALL tenere conto sia del limite delle 24 ore sia del ritmo del giro orario, 30 email per volta.

#### Scenario: Più inviti del ritmo orario
- **WHEN** ci sono 900 soci da invitare e il limite è 1.000
- **THEN** la conferma dice che oggi ne partono 720 e le altre nei prossimi giorni
