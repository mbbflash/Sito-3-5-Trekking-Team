# iscrizioni-uscite Specification

## Purpose
Iscrizione dei soci alle uscite (con gestione delle auto per i passaggi) e iscrizione degli ospiti alle uscite aperte ai non soci.

## Requirements

### Requirement: Iscrizione del socio
Un socio autenticato SHALL potersi iscrivere a un'uscita futura con iscrizioni aperte (`POST /api/eventi/:id/iscrivi`) indicando se viene in auto, quanti posti offre (0-8) e note. Una nuova iscrizione SHALL essere rifiutata se i posti sono esauriti; una seconda chiamata SHALL aggiornare l'iscrizione esistente.

#### Scenario: Posti esauriti
- **WHEN** l'uscita ha `posti` valorizzato e gli iscritti hanno raggiunto il limite
- **THEN** la nuova iscrizione riceve "Posti esauriti."

#### Scenario: Scadenza superata
- **WHEN** la data di oggi (fuso Europe/Rome) è successiva a `scadenza`
- **THEN** l'iscrizione riceve "Le iscrizioni sono chiuse."

### Requirement: Annullamento
Un socio SHALL poter annullare la propria iscrizione con `DELETE /api/eventi/:id/iscrivi` fino al giorno dell'uscita compreso (ora di Roma). Dal giorno dopo l'annullamento MUST essere rifiutato con un messaggio che invita a scrivere al direttivo, e l'iscrizione resta.

#### Scenario: Annullo
- **WHEN** il socio annulla un'uscita di oggi o futura
- **THEN** la sua riga in `iscrizioni` viene eliminata

#### Scenario: Uscita già passata
- **WHEN** il socio annulla un'uscita di due giorni fa
- **THEN** riceve "L'uscita è già passata: per cambiare la tua presenza scrivi al direttivo." e la sua iscrizione resta

### Requirement: Iscrizione ospite
Per le uscite con `aperto_non_soci = 1` chiunque SHALL potersi iscrivere con nome, email, telefono, note e consenso privacy (`POST /api/eventi/:id/ospite`). La stessa email SHALL NOT potersi iscrivere due volte alla stessa uscita. Il nome SHALL contenere solo lettere, spazi, punti, apostrofi e trattini. Valgono scadenza, posti e campo trappola anti-spam. Il consenso SHALL rimandare con un link a `/privacy` e i dati dell'ospite SHALL essere cancellati 12 mesi dopo l'uscita.

#### Scenario: Uscita riservata
- **WHEN** un ospite prova a iscriversi a un'uscita solo soci
- **THEN** la risposta è 403 "Questa uscita è riservata ai soci."

#### Scenario: Scadenza dei dati dell'ospite
- **WHEN** sono passati più di 12 mesi dall'uscita
- **THEN** l'iscrizione dell'ospite non esiste più

### Requirement: Le mie uscite
`GET /api/mie` SHALL restituire tutte le iscrizioni del socio con dati dell'evento, e l'interfaccia SHALL mostrare, nella scheda "I miei eventi", un riepilogo degli eventi fatti e di quelli in programma.

#### Scenario: Storico
- **WHEN** il socio apre "I miei eventi"
- **THEN** vede quanti eventi ha fatto e a quanti è iscritto

### Requirement: Scelta del ritrovo
Nel modulo di iscrizione a un'escursione il socio e l'ospite SHALL poter scegliere tra "Al punto di ritrovo" (predefinito) e "Vado direttamente alla partenza". La scelta SHALL essere modificabile finché l'iscrizione è aperta e SHALL comparire nell'elenco iscritti del direttivo. Il socio SHALL NOT vedere conferme, note del direttivo o composizione delle auto decise dal direttivo.

#### Scenario: Direttamente alla partenza
- **WHEN** un socio si iscrive scegliendo "Vado direttamente alla partenza"
- **THEN** nell'elenco iscritti del direttivo compare nel gruppo di chi va alla partenza e non viene messo in nessuna auto dal ritrovo

### Requirement: Pulsante Iscriviti delle pagine pubbliche
I pulsanti di iscrizione della pagina di un'uscita e dell'elenco delle uscite SHALL portare alla scheda Uscite dell'area soci con il modulo di quell'uscita già aperto (`/area/uscite?iscrivi=ID`), qualunque sia il ruolo (socio, direttivo, volontario). Se l'iscrizione è chiusa o l'uscita è piena senza lista d'attesa, la scheda SHALL mostrare l'uscita senza aprire il modulo.

#### Scenario: Direttivo dalla pagina dell'uscita
- **WHEN** un membro del direttivo già entrato preme "Iscriviti" nella pagina di un'uscita
- **THEN** arriva nella scheda Uscite dell'area soci con il modulo di quell'uscita aperto

### Requirement: Iscrizione dopo l'accesso
Chi non ha fatto l'accesso SHALL vedere prima la schermata di accesso e, dopo l'accesso con password o con Google, SHALL ritrovare aperto il modulo dell'uscita scelta.

#### Scenario: Accesso con Google in mezzo
- **WHEN** un socio non entrato preme "Entra e iscriviti" e accede con Google
- **THEN** dopo il ritorno sul sito trova aperto il modulo di quell'uscita

### Requirement: Nessun modulo ospite per chi è entrato
Chi ha fatto l'accesso SHALL NOT ricevere il modulo per gli ospiti, anche per le uscite aperte ai non soci: si iscrive con il modulo dei soci.

#### Scenario: Socio entrato su un'uscita aperta a tutti
- **WHEN** un socio entrato preme "Iscriviti" su un'uscita aperta ai non soci nell'elenco pubblico
- **THEN** si apre il modulo dei soci (auto e ritrovo) e non quello per gli ospiti

### Requirement: Iscrizione ospite solo per uscite future
L'iscrizione di un ospite SHALL essere rifiutata con "Uscita già passata." se la data dell'uscita è precedente a oggi (fuso Europe/Rome).

#### Scenario: Uscita di ieri
- **WHEN** un ospite prova a iscriversi a un'uscita aperta di ieri
- **THEN** la risposta è "Uscita già passata." e nessuna iscrizione viene salvata

### Requirement: Disdetta vista dal socio
Se il direttivo ha segnato un'iscrizione come disdetta, `GET /api/mie` SHALL indicarlo e la scheda Uscite SHALL mostrarlo al socio al posto di "sei iscritto", con il pulsante "Iscriviti di nuovo". Una nuova iscrizione SHALL rendere di nuovo valida l'iscrizione alle stesse condizioni di un nuovo iscritto: posti, lista d'attesa (in fondo alla coda) e iscrizioni aperte.

#### Scenario: Iscrizione di nuovo dopo la disdetta
- **WHEN** il socio segnato come disdetto si iscrive di nuovo e c'è posto
- **THEN** torna iscritto e non è più segnato come disdetto

#### Scenario: Posto già occupato
- **WHEN** il socio segnato come disdetto si iscrive di nuovo e l'uscita nel frattempo è piena senza lista d'attesa
- **THEN** riceve "Posti esauriti." e resta disdetto

### Requirement: Coda con la lista d'attesa spenta
Spegnere la lista d'attesa di un'uscita SHALL fermare solo i nuovi ingressi in coda: chi era già in coda SHALL subentrare quando si libera un posto, come con la lista accesa.

#### Scenario: Posto libero dopo lo spegnimento
- **WHEN** il direttivo spegne la lista d'attesa e poi un iscritto annulla
- **THEN** il primo in coda subentra nel posto libero

### Requirement: Iscrizione mostrata nelle pagine pubbliche
A chi ha fatto l'accesso ed è già iscritto, l'elenco delle uscite SHALL mostrare "sei iscritto" (o la posizione in lista d'attesa) con il pulsante "Modifica", e la pagina dell'uscita SHALL mostrare "Modifica iscrizione"; entrambi aprono il modulo dell'area soci.

#### Scenario: Socio già iscritto sull'elenco
- **WHEN** un socio iscritto a un'uscita apre l'elenco delle uscite
- **THEN** vede "sei iscritto" e "Modifica" su quell'uscita

### Requirement: Email a chi subentra dalla lista d'attesa
Quando una persona passa dalla lista d'attesa agli iscritti il sito SHALL mandarle un'email con titolo e data
dell'uscita e, se l'uscita chiede la conferma, la scadenza per confermare e il link alle uscite dell'area soci.

#### Scenario: Posto liberato con conferma
- **WHEN** un iscritto si toglie da un'uscita piena con conferma del subentro e il primo in coda è un socio
- **THEN** il socio riceve un'email "si è liberato un posto" con la scadenza della conferma e il link per confermare

#### Scenario: Ospite che subentra
- **WHEN** il primo in coda è un ospite
- **THEN** riceve un'email che gli dice che ora è iscritto, senza conferma da dare

### Requirement: Email per uscite annullate, rimandate o cambiate
Quando il direttivo segna un'uscita futura come Annullata o Rimandata, o ne cambia data, ora o ritrovo, il sito
SHALL mandare un'email agli iscritti non disdetti e a chi è in lista d'attesa, soci e ospiti. Quando l'uscita torna
in programma SHALL avvisare solo chi aveva ricevuto l'email di annullamento o rinvio. Le uscite in bozza o passate
SHALL NOT generare email.

#### Scenario: Uscita annullata
- **WHEN** il direttivo annulla un'uscita con 12 iscritti e 2 in coda
- **THEN** 14 persone ricevono un'email che dice che l'uscita è annullata

#### Scenario: Cambio dell'ora
- **WHEN** il direttivo sposta la partenza dalle 8:00 alle 7:30
- **THEN** gli iscritti ricevono un'email con la nuova ora, la data e il ritrovo aggiornati

#### Scenario: Ripensamento
- **WHEN** il direttivo annulla un'uscita e la rimette in programma prima che gli avvisi siano partiti
- **THEN** l'avviso di annullamento non parte e nessuno riceve email

### Requirement: Invio degli avvisi entro i limiti
Gli avvisi SHALL partire subito dopo l'azione che li crea, al massimo 20 per volta, e i restanti a ogni giro orario,
rispettando il limite di email in 24 ore impostato dal direttivo, condiviso con le email di primo accesso. Il testo SHALL usare i dati
dell'uscita al momento dell'invio e due avvisi uguali in coda per la stessa persona SHALL diventare uno.

#### Scenario: Due modifiche ravvicinate
- **WHEN** il direttivo cambia l'ora e poco dopo il ritrovo, prima dell'invio
- **THEN** ogni iscritto riceve una sola email con ora e ritrovo nuovi

### Requirement: Il tuo anno con 3/5
In "I miei eventi" il sito SHALL mostrare, dal 1° dicembre al 31 gennaio (ora italiana), una scheda "Il tuo anno con
3/5": a dicembre per l'anno in corso, a gennaio per l'anno precedente. La scheda SHALL comparire solo se il socio ha
almeno un evento fatto in quell'anno, contato con la stessa regola delle uscite fatte, e solo se la funzione "Il tuo
anno con 3/5" è accesa nelle funzioni del sito del direttivo (accesa di partenza).

#### Scenario: Dicembre
- **WHEN** a dicembre un socio con eventi fatti nell'anno apre "I miei eventi"
- **THEN** vede la scheda dell'anno in corso con i suoi numeri

#### Scenario: Funzione spenta
- **WHEN** il direttivo spegne "Il tuo anno con 3/5" nelle funzioni del sito
- **THEN** a dicembre la scheda non compare a nessun socio

#### Scenario: Gennaio
- **WHEN** a gennaio lo stesso socio apre "I miei eventi"
- **THEN** vede la scheda dell'anno appena chiuso

#### Scenario: Resto dell'anno
- **WHEN** un socio apre "I miei eventi" tra febbraio e novembre
- **THEN** la scheda dell'anno non compare

#### Scenario: Nessun evento nell'anno
- **WHEN** a dicembre un socio senza eventi fatti nell'anno apre "I miei eventi"
- **THEN** la scheda dell'anno non compare

### Requirement: Contenuto del proprio anno
La scheda dell'anno SHALL mostrare eventi fatti, km a piedi e metri di salita delle escursioni dell'anno,
l'escursione con più metri di salita, il mese con più eventi fatti (solo se quel mese ne ha almeno due), i traguardi
raggiunti in quell'anno e i compagni di viaggio più frequenti dell'anno. La scheda SHALL NOT confrontare il socio con
altri soci.

#### Scenario: Numeri dell'anno
- **WHEN** il socio ha fatto tre escursioni nell'anno e due l'anno prima
- **THEN** la scheda conta solo le tre dell'anno, con i loro km e metri di salita

#### Scenario: Traguardo raggiunto nell'anno
- **WHEN** il socio ha superato i 100 km totali con le escursioni dell'anno
- **THEN** il traguardo "100 km" compare tra quelli dell'anno, mentre un traguardo raggiunto in un anno precedente no

### Requirement: Compagni di viaggio di un anno
`GET /api/mie/compagni` SHALL accettare il parametro facoltativo `anno` (quattro cifre) e, se presente, SHALL contare
solo le uscite di quell'anno, con le stesse regole di riservatezza dei compagni di viaggio.

#### Scenario: Compagni dell'anno
- **WHEN** un socio ha viaggiato con un compagno sia l'anno scorso sia quest'anno e chiede i compagni di quest'anno
- **THEN** il compagno è contato solo per le uscite di quest'anno

### Requirement: Immagine del proprio anno
Dalla scheda "Il tuo anno con 3/5" il socio SHALL poter aprire una storia animata a schermo intero del suo anno e
SHALL poter salvare un video verticale 1080 × 1920 e un'immagine verticale 1080 × 1920, disegnati nel browser con
caratteri e colori del sito, da scaricare o condividere. Video e immagine SHALL contenere solo il nome del socio,
l'anno, i suoi numeri e i totali del gruppo, e SHALL NOT contenere nomi di altri soci. Nulla SHALL essere inviato al
sito durante la preparazione.

#### Scenario: Scarica l'immagine
- **WHEN** il socio preme "Salva l'immagine" alla fine della storia
- **THEN** vede l'anteprima dell'immagine e può scaricarla, senza che nulla venga inviato al sito

#### Scenario: Salva il video
- **WHEN** il socio preme "Salva il video per le storie" in un browser che sa registrare video
- **THEN** il sito registra un video di circa 20 secondi con le schermate dell'anno e gli permette di scaricarlo o
  condividerlo

#### Scenario: Browser senza registrazione video
- **WHEN** il browser non sa registrare un video da un canvas
- **THEN** il pulsante del video non compare e resta "Salva l'immagine"

#### Scenario: Compagni solo nella storia
- **WHEN** il socio ha compagni di viaggio nell'anno
- **THEN** li vede in una schermata della storia, ma il video e l'immagine non contengono i loro nomi

### Requirement: Iscrizione nel cartello della home
Il cartello "Prossimo evento" della home SHALL mostrare a chi ha fatto l'accesso ed è iscritto a quell'uscita (iscrizione non disdetta) la riga "Tu" con "sei iscritto" o la posizione in lista d'attesa e il pulsante "Modifica iscrizione"; a chi ha fatto l'accesso e non è iscritto il pulsante "Iscriviti". Entrambi SHALL aprire il modulo dell'area soci per quell'uscita. A chi non ha fatto l'accesso il pulsante SHALL portare al calendario degli eventi.

#### Scenario: Socio già iscritto
- **WHEN** un socio iscritto alla prossima uscita apre la home
- **THEN** il cartello dice "sei iscritto" e il pulsante è "Modifica iscrizione"

#### Scenario: Visitatore
- **WHEN** chi non ha fatto l'accesso apre la home
- **THEN** il pulsante del cartello porta a `/eventi`

### Requirement: Email di conferma dell'iscrizione
Quando un socio o un ospite si iscrive a un'uscita il sito SHALL mandargli un'email con titolo, data, ora, ritrovo e
le scelte fatte. Se è iscritto l'email SHALL avere in allegato un file `.ics` dell'uscita; se è in lista d'attesa
SHALL indicare la posizione in coda e nessun allegato. Se la persona disdice prima che l'email parta, l'email
SHALL NOT partire. All'ospite che deve ancora confermare il posto SHALL andare prima l'email descritta in "Conferma del posto dell'ospite".

#### Scenario: Socio iscritto
- **WHEN** un socio si iscrive a un'uscita con posti liberi
- **THEN** riceve un'email "Sei iscritto" con data, ritrovo, il file `.ics` e il link alle sue uscite

#### Scenario: Ospite in lista d'attesa
- **WHEN** un ospite conferma l'iscrizione a un'uscita piena con lista d'attesa aperta a tutti
- **THEN** riceve un'email con la sua posizione in coda e il link per togliere l'iscrizione

### Requirement: Email di conferma della modifica
Quando un socio già iscritto cambia auto, posti, ritrovo o note il sito SHALL mandargli un'email con le scelte
aggiornate. Più modifiche ravvicinate SHALL produrre una sola email, e nessuna se la conferma dell'iscrizione non è
ancora partita.

#### Scenario: Offre posti in auto
- **WHEN** un socio iscritto modifica l'iscrizione dicendo che viene in auto con 3 posti
- **THEN** riceve un'email che riporta auto e 3 posti offerti

### Requirement: Email di conferma della disdetta
Quando un socio o un ospite toglie la sua iscrizione il sito SHALL mandargli un'email che conferma la disdetta.

#### Scenario: Socio che disdice
- **WHEN** un socio toglie la sua iscrizione dall'area soci
- **THEN** riceve un'email che conferma che non è più iscritto a quell'uscita

### Requirement: Disdetta dell'ospite con il link
Le email all'ospite su un'uscita futura SHALL contenere un link personale per togliere l'iscrizione. Il link SHALL
aprire una pagina che mostra l'uscita e chiede conferma con un pulsante; aprire il link SHALL NOT cancellare nulla.
Il link SHALL valere solo per quella iscrizione e SHALL scadere il giorno dopo l'uscita. Se il posto era valido
SHALL passare al primo in lista d'attesa.

#### Scenario: Ospite che non può più venire
- **WHEN** un ospite apre il link della sua email e preme "Togli l'iscrizione"
- **THEN** la sua iscrizione sparisce, il primo in coda subentra e l'ospite riceve l'email di disdetta

#### Scenario: Link manomesso
- **WHEN** qualcuno cambia il link o lo usa dopo l'uscita
- **THEN** la pagina dice che il link non è valido e nessuna iscrizione cambia

### Requirement: Promemoria la sera prima
Dalle 17 (ora italiana) del giorno prima di un'uscita pubblicata e in programma il sito SHALL mandare a ogni
iscritto, socio od ospite, non in lista d'attesa e non disdetto, un promemoria con ora, ritrovo e link all'uscita.
Ognuno SHALL riceverne al massimo uno per uscita, e nessuno se l'uscita viene annullata o rimandata.

#### Scenario: Uscita di domani
- **WHEN** alle 17 di sabato c'è un'uscita domenica con 10 iscritti e 2 in coda
- **THEN** i 10 iscritti ricevono il promemoria e i 2 in coda no

### Requirement: Gradimento dopo l'uscita
Dal giorno dopo un'uscita e per 14 giorni (date in ora italiana), il socio per cui quell'uscita conta come fatta
SHALL trovare nell'area soci la domanda "Com'è andata?" con un voto da 1 a 5 e una nota facoltativa di al massimo
500 caratteri. Il socio SHALL poter cambiare il voto finché la domanda è aperta. Chi non ha fatto l'uscita SHALL NOT
poter votare. Con la funzione "Gradimento dopo le uscite" spenta dal direttivo la domanda SHALL NOT comparire e il
voto SHALL essere rifiutato.

#### Scenario: Voto il giorno dopo
- **WHEN** il giorno dopo un'uscita fatta il socio sceglie 4 e scrive una nota
- **THEN** il voto viene salvato e la domanda per quell'uscita non compare più

#### Scenario: Chi non c'era
- **WHEN** un socio rimasto in lista d'attesa prova a votare quell'uscita
- **THEN** il sito rifiuta il voto

#### Scenario: Finestra chiusa
- **WHEN** un socio prova a votare un'uscita di 20 giorni fa
- **THEN** il sito rifiuta il voto e la domanda non compare

#### Scenario: Cambio del voto
- **WHEN** il socio vota di nuovo la stessa uscita entro 14 giorni
- **THEN** resta un solo voto, quello nuovo

#### Scenario: Funzione spenta
- **WHEN** il direttivo spegne "Gradimento dopo le uscite"
- **THEN** la domanda non compare e un voto inviato viene rifiutato

### Requirement: Promemoria secondo la preferenza del socio
Il promemoria della sera prima MUST NOT essere accodato per i soci che l'hanno spento nel Profilo. Gli ospiti e i
soci che non hanno cambiato la preferenza SHALL continuare a riceverlo. Le altre email agli iscritti (conferme,
modifiche, disdette, subentri, annullamenti, rimandi, cambi e comunicazioni) MUST NOT dipendere da questa preferenza.

#### Scenario: Socio senza promemoria
- **WHEN** alle 17 del giorno prima si accodano i promemoria e un socio iscritto li ha spenti
- **THEN** il promemoria parte per gli altri iscritti e non per lui

### Requirement: Riepilogo settimanale Nuovi eventi
Con la funzione "Riepilogo Nuovi eventi" accesa, il lunedì dalle 9 (ora italiana) il sito SHALL accodare una sola
volta a settimana un'email "Nuovi eventi" per ogni socio attivo che l'ha chiesta, con data, titolo, difficoltà e link
degli eventi pubblicati in programma (non annullati né rimandati) non ancora annunciati. Se non ci sono eventi nuovi
MUST NOT partire nessuna email. Dopo l'invio gli eventi SHALL risultare annunciati.

#### Scenario: Settimana con novità
- **WHEN** è lunedì dopo le 9, ci sono due eventi nuovi e tre soci hanno chiesto il riepilogo
- **THEN** si accodano tre email con i due eventi, e il lunedì dopo quei due eventi non ci sono più

#### Scenario: Settimana senza novità
- **WHEN** è lunedì e non ci sono eventi nuovi
- **THEN** non parte nessuna email

#### Scenario: Come smettere
- **WHEN** un socio legge il riepilogo
- **THEN** in fondo trova il link al Profilo per spegnerlo, e l'email parte con il limite giornaliero condiviso

#### Scenario: Bozza
- **WHEN** un evento è ancora in bozza il lunedì
- **THEN** non compare nel riepilogo e comparirà nel primo lunedì dopo la pubblicazione

### Requirement: Posti rispettati con iscrizioni contemporanee
Il controllo dei posti liberi e la scrittura dell'iscrizione (del socio, del socio che si iscrive di nuovo dopo una disdetta e dell'ospite) MUST avvenire nella stessa istruzione SQL, così che più richieste arrivate insieme non superino i posti dell'uscita. Chi non trova posto SHALL ricevere "Posti esauriti." oppure entrare in lista d'attesa, secondo le regole della lista.

#### Scenario: Ultimo posto conteso
- **WHEN** quattro soci si iscrivono nello stesso momento a un'uscita con un posto e la lista d'attesa spenta
- **THEN** uno solo risulta iscritto e gli altri tre ricevono "Posti esauriti."

#### Scenario: Ultimo posto con la coda
- **WHEN** quattro soci si iscrivono nello stesso momento a un'uscita con un posto e la lista d'attesa aperta a tutti
- **THEN** uno solo ha il posto e gli altri tre sono in lista d'attesa

### Requirement: Ospite non iscritto due volte
L'iscrizione dell'ospite MUST controllare nella stessa istruzione SQL che la sua email (senza distinguere maiuscole e minuscole) non sia già iscritta all'uscita. SHALL valere come la stessa email anche la stessa casella scritta con una parte dopo il "+" o, su Gmail, con i punti in posti diversi. Un'iscrizione segnata come disdetta SHALL NOT impedirne una nuova.

#### Scenario: Doppio invio
- **WHEN** lo stesso modulo ospite viene inviato due volte nello stesso momento
- **THEN** l'uscita ha una sola iscrizione con quell'email

### Requirement: Moduli di iscrizione senza doppio invio
I moduli di iscrizione del socio e dell'ospite SHALL tenere fermo il pulsante di invio finché la risposta non arriva. Il modulo ospite MUST NOT comparire per un'uscita con le iscrizioni scadute o non ancora aperte. Se l'annullamento di un'iscrizione non riesce, la scheda dell'uscita SHALL mostrare il motivo.

#### Scenario: Doppio tocco
- **WHEN** il socio tocca due volte di seguito "Conferma"
- **THEN** parte una sola richiesta

#### Scenario: Scadenza passata
- **WHEN** un visitatore apre l'elenco eventi dopo la scadenza delle iscrizioni di un'uscita aperta ai non soci
- **THEN** non vede il pulsante per iscriversi come ospite

### Requirement: Storia animata del proprio anno
La storia SHALL mostrare in ordine, saltando quelle senza dati: copertina con anno e nome, eventi fatti, km e metri
di salita, paragone dei metri di salita con l'Everest (solo da 1.000 m), la salita più grande, il mese per mese con il
passaporto dei timbri (solo con almeno due mesi con eventi fatti), traguardi e livello, compagni di viaggio, totali
del gruppo nell'anno e una schermata finale con i pulsanti per salvare.

#### Scenario: Salita sotto i 1.000 metri
- **WHEN** il socio ha fatto meno di 1.000 metri di salita nell'anno
- **THEN** la schermata del paragone con l'Everest non compare

### Requirement: Comandi della storia
Ogni schermata della storia SHALL durare circa 5 secondi; il socio SHALL poter andare avanti, tornare indietro,
mettere in pausa e chiudere con tocco, mouse e tastiera. I testi di ogni schermata SHALL essere letti dai lettori di
schermo.

#### Scenario: Avanti e indietro
- **WHEN** il socio tocca la parte destra della storia
- **THEN** passa alla schermata successiva; toccando la parte sinistra torna a quella precedente

### Requirement: Storia con movimento ridotto
Con la preferenza "riduci movimento" del dispositivo la storia SHALL NOT avanzare da sola e i numeri SHALL comparire
già completi.

#### Scenario: Movimento ridotto
- **WHEN** il dispositivo chiede di ridurre il movimento
- **THEN** la storia resta ferma su ogni schermata finché il socio non va avanti e i numeri sono già completi

### Requirement: Totali del gruppo di un anno
`GET /api/mie/anno-gruppo?anno=AAAA` SHALL rispondere solo a chi ha fatto l'accesso con i totali dell'anno sulle
uscite fatte: escursioni, presenze, persone diverse, km e metri di salita sommati per presenza. La risposta SHALL NOT
contenere dati di singole persone. Un anno mancante, prima del 2020 o successivo a quello in corso SHALL avere
risposta 400.

#### Scenario: Totali dell'anno
- **WHEN** un socio chiede i totali del 2026
- **THEN** riceve solo i numeri sommati delle uscite fatte nel 2026

#### Scenario: Senza accesso
- **WHEN** chi non ha fatto l'accesso chiede i totali
- **THEN** riceve 401

### Requirement: Ora di apertura delle iscrizioni
Un'uscita con l'ora di apertura delle iscrizioni nel futuro SHALL rifiutare le iscrizioni di soci e ospiti con un
messaggio che dice giorno e ora dell'apertura (ora italiana). Al posto del pulsante per iscriversi il sito SHALL
mostrare "Iscrizioni dal" con giorno e ora. Un'uscita senza ora di apertura SHALL restare aperta come prima.

#### Scenario: Prima dell'apertura
- **WHEN** un socio prova a iscriversi alle 19:30 a un'uscita che apre alle 20:00
- **THEN** il sito rifiuta e dice che le iscrizioni aprono alle 20:00

#### Scenario: Dopo l'apertura
- **WHEN** alle 20:01 lo stesso socio si iscrive
- **THEN** l'iscrizione va a buon fine

#### Scenario: Ospite
- **WHEN** un ospite prova a iscriversi prima dell'apertura a un'uscita aperta ai non soci
- **THEN** il sito rifiuta l'iscrizione

### Requirement: Avvisami all'apertura delle iscrizioni
Su un'uscita con l'apertura nel futuro il socio entrato SHALL poter chiedere "Avvisami" e toglierlo. Il sito SHALL
mandargli una sola email nell'ora prima dell'apertura, con l'ora e il link per iscriversi, oppure appena possibile
dopo l'apertura se il giro orario non è passato. Le email SHALL rispettare i limiti del giro orario e delle 24 ore.
Con la funzione "Avvisami all'apertura delle iscrizioni" spenta il pulsante SHALL NOT comparire e nessuna email SHALL
partire.

#### Scenario: Email l'ora prima
- **WHEN** l'apertura è alle 20:00 e il giro delle 19:00 trova la richiesta
- **THEN** parte l'email "aprono oggi alle 20:00" e la richiesta non riceve altre email

#### Scenario: Troppo presto
- **WHEN** il giro gira tre ore prima dell'apertura
- **THEN** l'email non parte

#### Scenario: Apertura spostata
- **WHEN** dopo l'email il direttivo sposta l'apertura al giorno dopo
- **THEN** il socio riceve una nuova email l'ora prima della nuova apertura

#### Scenario: Uscita già aperta
- **WHEN** un socio chiede "Avvisami" per un'uscita già aperta alle iscrizioni
- **THEN** il sito rifiuta la richiesta

#### Scenario: Funzione spenta
- **WHEN** il direttivo spegne la funzione
- **THEN** il pulsante sparisce, la richiesta viene rifiutata e il giro orario non manda email

### Requirement: Conferma del posto dell'ospite
Con le email di conferma accese e configurate, l'iscrizione di un ospite SHALL tenere il posto ma restare da confermare. Il sito SHALL mandare all'indirizzo indicato un'email con i dati dell'uscita, la scadenza e i pulsanti "Conferma il posto" e "Cancella iscrizione", senza nome, note o altri testi scritti nel modulo. Il link SHALL aprire `/conferma-posto`, dove serve il pulsante; aprire il link SHALL NOT confermare.

#### Scenario: Ospite che conferma
- **WHEN** l'ospite apre il link e preme "Conferma il posto"
- **THEN** il posto è suo e riceve l'email con le scelte fatte e il file per il calendario

#### Scenario: Email spente
- **WHEN** le email di conferma sono spente o non configurate
- **THEN** l'ospite è iscritto subito e il modulo dice "Iscrizione ricevuta"

### Requirement: Riepilogo dopo la conferma
Quando l'ospite conferma, il sito SHALL mandargli il riepilogo con le scelte fatte. Le note SHALL restare solo al direttivo.

#### Scenario: Ospite con una nota
- **WHEN** un ospite che ha scritto una nota conferma il posto
- **THEN** il riepilogo ha data, ritrovo e scelta del ritrovo, e la nota si vede solo nell'elenco del direttivo

### Requirement: Posto non confermato in tempo
L'ospite SHALL avere 48 ore da quando l'email è partita. Passato il tempo, il giro orario SHALL togliere l'iscrizione e passare il posto al primo in lista d'attesa. SHALL NOT togliere niente a meno di due giorni dall'uscita, né quando le email non possono partire. Un ospite in lista d'attesa SHALL subentrare solo dopo aver confermato.

#### Scenario: Tempo scaduto
- **WHEN** sono passate 48 ore senza conferma e l'uscita è tra due settimane
- **THEN** il posto passa al primo in lista d'attesa

#### Scenario: Uscita vicina
- **WHEN** il tempo scade il giorno prima dell'uscita
- **THEN** l'iscrizione resta e decide il direttivo

### Requirement: Avvisi solo a indirizzi confermati
Promemoria, avvisi di annullamento, rinvio, cambio e subentro e le comunicazioni del direttivo SHALL NOT partire verso un ospite che non ha confermato.

#### Scenario: Promemoria
- **WHEN** alle 17 del giorno prima un ospite non ha ancora confermato
- **THEN** non riceve il promemoria

### Requirement: Stessa risposta per chi è già iscritto
Con le email accese il modulo dell'ospite SHALL rispondere "Controlla l'email" sia a chi è nuovo sia a chi è già iscritto. Chi è già iscritto SHALL ricevere un'altra copia dell'email, al massimo due in 24 ore; la copia SHALL NOT allungare le 48 ore.

#### Scenario: Seconda iscrizione
- **WHEN** arriva un'iscrizione con un indirizzo già iscritto a quell'uscita
- **THEN** la risposta è la stessa di una nuova e l'uscita ha una sola iscrizione

### Requirement: Email di chi non ha un account entro un tetto
Delle email permesse in 24 ore, al massimo 150 SHALL essere avviate da chi non ha un account (domanda di adesione, iscrizione e disdetta di un ospite). Oltre, quelle email SHALL restare in coda e partire più tardi, senza fermare le email ai soci e gli avvisi sulle uscite.

#### Scenario: Tetto raggiunto
- **WHEN** nelle ultime 24 ore sono partite 150 email avviate da ospiti e un socio si iscrive
- **THEN** la conferma del socio parte subito e quella di un nuovo ospite resta in coda

### Requirement: Posto con l'email ferma in coda
Il posto di un ospite la cui email di conferma è ancora in coda dopo 4 giorni SHALL liberarsi, con le stesse eccezioni del posto non confermato in tempo.

#### Scenario: Tetto degli ospiti finito da giorni
- **WHEN** l'email di conferma di un ospite è in coda da più di 4 giorni e l'uscita è tra due settimane
- **THEN** il giro orario libera il posto

### Requirement: Conferme per socio
Un socio SHALL ricevere al massimo 20 email al giorno tra conferme di iscrizione, modifica e disdetta. Oltre, l'azione SHALL riuscire senza email.

#### Scenario: Iscrizioni ripetute
- **WHEN** un socio si iscrive e disdice molte volte nello stesso giorno
- **THEN** dopo 20 email le azioni continuano a riuscire e non parte altro

### Requirement: Iscrizioni ferme dopo la partenza
Dopo "Partiamo", e il giorno dell'evento per chi ha già la presenza segnata dal direttivo come mancante, soci e ospiti SHALL NOT potersi iscrivere, iscrivere di nuovo o togliere. Il sito SHALL rispondere "Le presenze di oggi sono già chiuse: per cambiare la tua iscrizione scrivi al direttivo." senza dire la presenza segnata. Il direttivo SHALL poter correggere sempre.

#### Scenario: Disdetta dopo la partenza
- **WHEN** dopo "Partiamo" un socio annulla l'iscrizione, o un ospite usa il link della sua email
- **THEN** riceve quel messaggio e la sua iscrizione resta com'è

#### Scenario: Evento spostato
- **WHEN** un evento per cui era stato premuto "Partiamo" viene spostato a un altro giorno
- **THEN** le iscrizioni si possono cambiare di nuovo

### Requirement: Coda ferma per gli eventi non in programma
Il subentro dalla coda e la scadenza della conferma SHALL valere solo per eventi in programma. Quando un evento torna in programma, chi doveva ancora confermare SHALL avere un tempo nuovo e i posti liberi SHALL andare alla coda.

#### Scenario: Evento rimandato con un posto da confermare
- **WHEN** un socio deve confermare il posto, l'evento viene rimandato e passano due giorni
- **THEN** l'iscrizione resta e, quando l'evento torna in programma, il tempo per confermare riparte

### Requirement: Precedenza alla coda
Un'iscrizione nuova SHALL NOT prendere un posto libero se in quel momento c'è qualcuno in lista d'attesa che può subentrare. Il controllo SHALL stare nella stessa istruzione che scrive.

#### Scenario: Posto appena liberato
- **WHEN** si libera un posto e, prima che la coda si muova, arriva un'iscrizione nuova
- **THEN** la nuova iscrizione va in lista d'attesa, o riceve "Posti esauriti." se non l'ha chiesta

### Requirement: Contatto del giorno a chi ha il posto
Il contatto per il giorno dell'uscita SHALL arrivare solo a chi ha il posto, non a chi è in lista d'attesa o ha disdetto.

#### Scenario: Socio in coda
- **WHEN** un socio in lista d'attesa apre "I miei eventi"
- **THEN** vede l'evento senza il contatto

### Requirement: Promemoria solo ai soci attivi
Il promemoria della sera prima SHALL NOT partire verso un socio disattivato, anche se è stato disattivato dopo che l'email era in coda.

#### Scenario: Socio disattivato
- **WHEN** un socio iscritto a un evento di domani è stato disattivato
- **THEN** non riceve il promemoria

### Requirement: Avvisi della propria richiesta
L'invio delle email subito dopo una richiesta SHALL partire solo se quella richiesta ne ha accodate. Richieste servite nello stesso momento MUST NOT
scambiarsi il segnale.

#### Scenario: Due richieste insieme
- **WHEN** un socio si iscrive mentre un altro visitatore legge gli eventi
- **THEN** l'invio parte dalla richiesta del socio e non dall'altra

### Requirement: Email in coda con Gmail fermo
Conferme, avvisi, comunicazioni ed avvisi di apertura che non partono perché Gmail non risponde o la configurazione è sbagliata SHALL restare in coda, senza limite di tentativi, e partire da soli quando l'invio torna a funzionare. Un'email rifiutata SHALL andare in errore dopo 3 tentativi. Un'email che non riesce mai a partire MUST NOT fermare le altre.

#### Scenario: Gmail fermo durante un picco
- **WHEN** Gmail non risponde e le richieste di quei minuti fanno partire più di 3 tentativi
- **THEN** le email restano in coda con il loro destinatario e partono quando Gmail torna a rispondere

#### Scenario: Una sola email bloccata
- **WHEN** Gmail risponde con un errore interno sempre e solo per un'email
- **THEN** le altre email in coda partono lo stesso

### Requirement: Disdetti fuori dalla lista d'attesa
Chi è in lista d'attesa e risulta disdetto MUST NOT contare nella lunghezza della coda e nella posizione degli altri.

#### Scenario: Primo in coda disdetto
- **WHEN** il primo in coda risulta disdetto
- **THEN** il secondo vede la posizione 1

### Requirement: Pagine pubbliche a iscrizioni chiuse
Passata la chiusura delle iscrizioni, la pagina di un'uscita e il cartello della home SHALL dire che le iscrizioni sono chiuse e
SHALL NOT mostrare "Iscriviti" o "Modifica iscrizione". A chi è già iscritto SHALL restare il pulsante "La tua iscrizione",
che porta alla sua scheda nell'area soci.

#### Scenario: Visitatore dopo la chiusura
- **WHEN** un visitatore apre la pagina di un'uscita di domani con le iscrizioni chiuse ieri
- **THEN** legge "Le iscrizioni sono chiuse." e non trova il pulsante "Iscriviti"

### Requirement: Esito positivo dell'iscrizione
La conferma di un'iscrizione salvata SHALL avere l'aspetto dei messaggi riusciti, mai quello degli errori.

#### Scenario: Iscrizione con email di conferma
- **WHEN** un socio si iscrive e il sito gli manda l'email di conferma
- **THEN** "Iscrizione salvata" compare come messaggio riuscito

### Requirement: Escursioni difficili nei traguardi
Il traguardo "Prima EE" e i badge EE SHALL contare le escursioni fatte con difficoltà "Difficile" oppure "EE", e SHALL NOT
contare "Medio-Difficile".

#### Scenario: Uscita difficile
- **WHEN** un socio partecipa a un'escursione "Difficile"
- **THEN** ottiene "Prima EE"

### Requirement: Limite giornaliero su tutte le email
Il limite di email in 24 ore impostato dal direttivo SHALL contare ogni email partita dal sito, comprese quelle che non stanno in una coda
(promemoria delle presenze, avviso degli errori, riepilogo settimanale, email di prova).

#### Scenario: Riepiloghi già partiti
- **WHEN** nelle ultime 24 ore sono già partite tante email quante ne permette il limite, tra code e riepiloghi
- **THEN** gli avvisi in coda aspettano e nessuna email in più parte

### Requirement: Avvisi urgenti prima del riepilogo
Nello stesso invio il sito SHALL spedire prima le conferme, poi gli avvisi agli iscritti e per ultimo il riepilogo
"Nuovi eventi".

#### Scenario: Lunedì con un subentro
- **WHEN** il riepilogo del lunedì e un avviso di annullamento sono in coda e c'è posto per una sola email
- **THEN** parte l'avviso; il riepilogo parte al giro successivo

### Requirement: Avvisi di uscite non più in programma
Gli avvisi di cambio di orario o ritrovo e di subentro MUST NOT partire se, al momento dell'invio, l'uscita è annullata
o rimandata.

#### Scenario: Cambio di orario e poi annullamento
- **WHEN** il direttivo cambia l'orario e poco dopo annulla l'uscita, prima dell'invio
- **THEN** gli iscritti ricevono solo l'avviso di annullamento
