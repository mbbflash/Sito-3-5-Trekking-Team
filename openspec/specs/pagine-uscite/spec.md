# pagine-uscite Specification

## Purpose
Pagina descrittiva di ogni uscita, costruita a blocchi con un editor grafico dal direttivo e pubblicata nel calendario e nell'archivio.

## Requirements

### Requirement: Modello a blocchi
Una pagina SHALL essere una lista JSON di massimo 80 blocchi salvata in `eventi.pagina`. I tipi ammessi SHALL essere `titolo`, `testo`, `foto`, `galleria`, `pulsante`, `separatore`, `dati`, `riquadro`, `grafica`; il server SHALL scartare tipi sconosciuti e normalizzare ogni campo con limiti di lunghezza e liste di valori ammessi (icone, stili `info`/`attenzione`/`consiglio`, grafiche `montagne`/`sentiero`/`bosco`/`segnavia`).

#### Scenario: Blocco non ammesso
- **WHEN** il client invia un blocco di tipo `script`
- **THEN** il blocco viene scartato al salvataggio

### Requirement: URL sicuri
Le URL dei pulsanti SHALL essere `https://` oppure percorsi `/foto/<uuid>.(jpg|png|webp)`. Le URL di foto e gallerie SHALL essere solo percorsi `/foto/<uuid>.(jpg|png|webp)`, cioè foto caricate sul sito, perché un'immagine presa da un altro sito farebbe arrivare l'IP del visitatore a quel sito senza consenso. Tutte le URL SHALL essere lunghe meno di 600 caratteri; ogni altra URL SHALL essere svuotata.

#### Scenario: Link javascript
- **WHEN** un pulsante ha URL `javascript:alert(1)`
- **THEN** l'URL salvata è vuota

#### Scenario: Foto da un altro sito
- **WHEN** un blocco foto ha URL `https://esempio.it/immagine.jpg`
- **THEN** l'URL salvata è vuota e la pagina pubblica non mostra la foto

#### Scenario: Pulsante verso un altro sito
- **WHEN** un pulsante ha URL `https://www.esempio.it/iscrizioni`
- **THEN** l'URL resta com'è

### Requirement: Testo formattato sicuro
Il testo dei blocchi SHALL essere salvato come testo semplice con una sintassi leggera (`**grassetto**`, `*corsivo*`, `__sottolineato__`, `==evidenziato==`, `^^bordeaux^^`, elenchi con `- `, link https automatici) e SHALL essere sempre escapato prima di essere trasformato in HTML.

#### Scenario: HTML nel testo
- **WHEN** un testo contiene `<img onerror=...>`
- **THEN** viene mostrato come testo e non eseguito

### Requirement: Editor grafico
L'editor SHALL modificare la pagina nel suo aspetto finale: testo con barra di formattazione, icone, aggiunta di
blocchi da un pannello con miniature, trascinamento (da telefono su e giù), duplicazione ed eliminazione. Una nuova
pagina SHALL partire da un modello fisso (foto, dati tecnici, difficoltà, necessario, percorso, auto e ritrovi,
com'è andata) e SHALL poter riusare i blocchi di un'altra uscita. Lo stesso editor SHALL servire le pagine del sito.

#### Scenario: Riuso
- **WHEN** il direttivo sceglie "Riusa una pagina già fatta"
- **THEN** i blocchi della pagina scelta vengono copiati nella pagina corrente

### Requirement: Foto su R2
`POST /api/admin/foto` SHALL accettare solo JPG, PNG o WebP fino a 5 MB, salvarli nel bucket R2 `FOTO` con nome UUID e restituire l'URL `/foto/<nome>`. Il client SHALL ridimensionare le foto a massimo 1600 px prima del caricamento e SHALL salvarle in WebP quando il browser sa crearlo, altrimenti in JPEG. `GET /foto/<nome>` SHALL servire il file con cache immutabile di un anno.

#### Scenario: Formato non supportato
- **WHEN** si carica un file GIF
- **THEN** la risposta è "Formato non supportato"

#### Scenario: Foto caricata da Chrome
- **WHEN** il direttivo carica una foto da Chrome o da un telefono Android
- **THEN** la foto viene salvata come `/foto/<nome>.webp`

#### Scenario: Foto caricata da Safari
- **WHEN** il direttivo carica una foto da Safari, che non sa creare WebP
- **THEN** la foto viene salvata come JPEG come prima

### Requirement: Pubblicazione
Una pagina SHALL essere visibile al pubblico (`GET /api/eventi/:id/pagina`) solo se `pagina_pubblicata = 1`; una bozza
SHALL essere visibile solo al direttivo e restituire 404 agli altri. Le modifiche a una pagina già pubblicata SHALL
essere salvate in `eventi.pagina_bozza` e SHALL diventare visibili solo con "Pubblica", con gli stessi riepilogo e
controlli delle pagine del sito.

#### Scenario: Bozza
- **WHEN** un visitatore apre `/uscite/<id>` di una pagina non pubblicata
- **THEN** vede "Pagina non trovata"

#### Scenario: Modifica di una pagina già online
- **WHEN** il direttivo cambia il ritrovo nella pagina di un'uscita già pubblicata senza premere "Pubblica"
- **THEN** i visitatori vedono ancora il ritrovo precedente

### Requirement: Strumenti dell'editor
L'editor SHALL avere Annulla e Ripeti (anche con Ctrl+Z e Ctrl+Y), la vista Telefono e Computer e le impostazioni
del blocco in un pannello laterale (da telefono un foglio dal basso). La bozza SHALL essere salvata da sola pochi
secondi dopo ogni modifica.

#### Scenario: Annulla
- **WHEN** il direttivo elimina un blocco per sbaglio e preme Annulla
- **THEN** il blocco torna al suo posto con il suo contenuto

#### Scenario: Salvataggio automatico
- **WHEN** il direttivo modifica un testo e aspetta qualche secondo
- **THEN** la barra mostra "Salvato" con l'ora e la modifica è nella bozza

### Requirement: Pagina compilata dai dati dell'uscita
Al quarto passo della nuova uscita la pagina SHALL essere già compilata con i dati dei passi precedenti: dati tecnici
(difficoltà, lunghezza, dislivello, durata, quote), descrizione del percorso dalla scheda tecnica, ritrovo e ora. I
testi rimasti come esempio SHALL essere evidenziati e contati ("3 testi da completare") senza impedire il salvataggio.
Il passo SHALL mostrare l'anteprima della pagina come al telefono e come al computer.

#### Scenario: Descrizione dalla scheda
- **WHEN** l'uscita parte da una scheda tecnica con una descrizione
- **THEN** il blocco "Descrizione del percorso" della pagina contiene quella descrizione

#### Scenario: Testi da completare
- **WHEN** la pagina ha ancora due testi di esempio
- **THEN** il passo mostra "2 testi da completare" e permette comunque di pubblicare

### Requirement: Testi da completare scrivibili nella nuova uscita
Al quarto passo della nuova uscita ogni testo di esempio ancora da completare (un testo o riquadro con "…") SHALL
avere un campo con il nome del blocco, già riempito con il testo del modello, che modifica la pagina e la sua
anteprima mentre si scrive. Nell'anteprima i blocchi da completare SHALL avere l'etichetta "Da completare".
La pubblicazione SHALL restare possibile con testi da completare.

#### Scenario: Descrizione scritta nel passo 4
- **WHEN** al quarto passo il direttivo scrive la descrizione del percorso nel campo "Descrizione del percorso"
  togliendo i puntini
- **THEN** l'anteprima mostra il nuovo testo, la voce risulta fatta e il conteggio dei testi da completare scende

#### Scenario: Anteprima evidenziata
- **WHEN** la pagina ha il blocco "Auto e punti di ritrovo" con "…"
- **THEN** nell'anteprima quel blocco ha l'etichetta "Da completare"

### Requirement: Testi da completare segnati nell'editor
Per un'uscita già salvata ogni voce dell'avviso dei testi da completare SHALL aprire l'editor della pagina con quel
blocco scelto. Nell'editor i blocchi da completare SHALL essere segnati "Da completare" e il messaggio iniziale SHALL
dire quanti sono.

#### Scenario: Voce che apre l'editor
- **WHEN** si modifica un'uscita salvata la cui pagina ha "Descrizione del percorso" da completare
- **THEN** la voce "Descrizione del percorso" è un link all'editor della pagina con quel blocco scelto

#### Scenario: Editor che segna i blocchi
- **WHEN** si apre l'editor di una pagina con due testi da completare
- **THEN** i due blocchi sono segnati "Da completare" e il messaggio iniziale dice che sono 2

### Requirement: Blocco Traccia GPX
Le pagine delle uscite SHALL ammettere il blocco `traccia` con il file GPX caricato dal direttivo (`/tracce/<nome>.gpx`), distanza, salita, discesa, quota massima e minima e un profilo di al massimo 300 punti calcolati dall'editor al caricamento. Con la funzione `traccia_gpx` accesa, la pagina SHALL mostrare i numeri, il profilo altimetrico e "Scarica la traccia GPX"; con la funzione spenta il blocco SHALL NOT comparire.

#### Scenario: Il direttivo carica un GPX
- **WHEN** il direttivo sceglie un file GPX con quote nel blocco Traccia GPX
- **THEN** il blocco mostra distanza, salita e profilo, e il file si scarica da `/tracce/<nome>.gpx`

#### Scenario: GPX senza quote
- **WHEN** il file non ha le quote dei punti
- **THEN** il blocco mostra la distanza e il file, e al posto del profilo una frase che lo spiega

#### Scenario: Blocco senza file
- **WHEN** il direttivo prova a pubblicare una pagina con un blocco Traccia GPX senza file
- **THEN** la pubblicazione si ferma con l'errore "Traccia GPX senza file"

### Requirement: File delle tracce
`POST /api/admin/tracce` SHALL accettare dal direttivo solo file fino a 5 MB che contengono `<gpx` nei primi 4 KB e hanno solo punti, quote e un nome generico, e salvarli con un nome casuale; `GET /tracce/<nome>.gpx` SHALL servirli come `application/gpx+xml` con `content-disposition: attachment`. L'editor SHALL preparare il file da caricare dai soli punti del GPX scelto, senza date, dispositivo, autore, note o altri dati.

#### Scenario: File che non è un GPX
- **WHEN** il direttivo carica un file che non è un GPX
- **THEN** riceve l'errore "Il file non è un GPX valido." e nulla viene salvato

#### Scenario: GPX registrato da un orologio
- **WHEN** il direttivo sceglie un GPX con orari, battito e nome dell'autore
- **THEN** il file scaricato dalla pagina ha solo il percorso con le quote

#### Scenario: Caricamento con dati in più
- **WHEN** arriva al server un GPX con altri elementi
- **THEN** il server lo rifiuta e nulla viene salvato

### Requirement: Foto dalla cache
`GET /foto/<nome>` SHALL rispondere dalla cache di Cloudflare quando la foto c'è, e alla prima lettura SHALL copiarla
in cache, così le visite successive non leggono R2.

#### Scenario: Seconda lettura
- **WHEN** la stessa foto viene chiesta due volte
- **THEN** la seconda risposta arriva dalla cache con lo stesso contenuto

### Requirement: Foto non usate
Il direttivo SHALL vedere, nella scheda "Pagine del sito", le foto in R2 caricate da più di 7 giorni che nessuna
pagina del sito, pagina o descrizione di un'uscita, versione salvata, avviso o impostazione usa, con anteprima, peso
e data. Il sito SHALL NOT cancellare foto da solo. Con la funzione "Foto non usate" spenta il riquadro SHALL NOT
comparire.

#### Scenario: Foto tolta da una pagina
- **WHEN** una foto caricata 10 giorni fa non è più in nessuna pagina né versione salvata
- **THEN** compare tra le foto non usate e il direttivo la può eliminare

#### Scenario: Foto in una versione salvata
- **WHEN** una foto non è più nella pagina ma c'è in una versione salvata dello storico
- **THEN** non compare tra le foto non usate

### Requirement: Eliminazione delle foto non usate
Il direttivo SHALL poter eliminare le foto non usate una per una o tutte insieme dopo una conferma. Prima di
eliminare il sito SHALL controllare di nuovo che la foto non sia usata né recente, SHALL toglierla anche dalla cache
e SHALL lasciare una voce nel registro.

#### Scenario: Eliminazione
- **WHEN** il direttivo conferma l'eliminazione di una foto non usata
- **THEN** la foto sparisce da R2 e dall'elenco e nel registro compare la voce con il nome del file

#### Scenario: Foto recente
- **WHEN** una foto non usata è stata caricata ieri
- **THEN** non compare e il sito rifiuta di eliminarla

#### Scenario: Foto tornata in uso
- **WHEN** il direttivo prova a eliminare una foto che nel frattempo è stata rimessa in una pagina
- **THEN** il sito rifiuta e la foto resta

### Requirement: Link automatici interi
Un indirizzo https scritto nel testo SHALL diventare un link intero anche se contiene `__`, `==`, `^^` o parentesi; i segni di
formattazione e la punteggiatura subito dopo l'indirizzo SHALL restare fuori dal link. Un indirizzo lungo accorciato a
schermo MUST NOT spezzare un carattere speciale.

#### Scenario: Indirizzo con trattini bassi doppi
- **WHEN** il testo contiene `https://esempio.it/a__b__c`
- **THEN** la pagina mostra un link a quell'indirizzo, senza sottolineato dentro

#### Scenario: Indirizzo a fine frase
- **WHEN** il testo contiene `Vedi https://esempio.it/a.`
- **THEN** il link porta a `https://esempio.it/a` e il punto resta nel testo

### Requirement: Dove sono sul percorso
Con le funzioni "Traccia GPX" e "Uscita senza rete" accese, il blocco Traccia GPX SHALL avere il pulsante "Dove
sono?" che, letto il file GPX anche dalla copia offline, segue il GPS e mostra la traccia disegnata senza mappe
esterne con partenza, arrivo, il proprio punto e la precisione, "Sei qui" sul profilo, km fatti, km e salita che
mancano, e la distanza dalla traccia oltre 200 m. La posizione SHALL NOT lasciare il dispositivo.

#### Scenario: Sul sentiero senza segnale
- **WHEN** un socio a metà percorso, senza rete, preme "Dove sono?" nella pagina dell'evento salvata
- **THEN** vede il suo punto sulla traccia, "Sei qui" sul profilo e quanti km e metri di salita mancano

#### Scenario: Fuori traccia
- **WHEN** il socio è a 350 m dal percorso
- **THEN** il testo dice che è a 350 m dalla traccia

#### Scenario: Smetti
- **WHEN** il socio preme "Smetti" o lascia la pagina
- **THEN** il GPS si ferma

#### Scenario: Posizione negata
- **WHEN** il socio nega l'accesso alla posizione
- **THEN** il sito spiega come consentirlo e la traccia resta disegnata

### Requirement: Dove sono caricato a richiesta
Il codice di "Dove sono?" SHALL essere caricato solo al primo tocco del pulsante, così il primo caricamento del sito
non cresce.

#### Scenario: Pagina dell'evento aperta
- **WHEN** un visitatore apre la pagina di un evento con la traccia senza toccare "Dove sono?"
- **THEN** il browser non scarica il codice della mappa

### Requirement: Box del percorso nella nuova uscita
Il percorso "Nuova uscita" SHALL avere, per le escursioni, le box Località di partenza, Partenza a piedi, Rientro previsto e Link della traccia, e la pagina SHALL nascere con "Descrizione del percorso", "Auto e punti di ritrovo" e il pulsante della traccia già compilati, senza segnaposto «…». Il link della traccia MUST essere http o https; un link http SHALL diventare https.

#### Scenario: Pagina completa
- **WHEN** si crea un'escursione con ritrovo, ora, località di partenza, partenza a piedi e rientro
- **THEN** la pagina non ha testi da completare e "Auto e punti di ritrovo" riporta ritrovo con link alla mappa, partenza e rientro

### Requirement: Pagina allineata alle box
Salvando le modifiche ai dati di un'uscita, nella pagina SHALL cambiare solo ciò che nasce dalle box modificate; il resto,
compresi i testi scritti a mano nelle stesse sezioni, MUST restare invariato. Se la pagina è online la nuova versione SHALL
entrare nello storico.

#### Scenario: Modifica dei dati
- **WHEN** si cambia il rientro previsto da Modifica dati
- **THEN** la sezione "Auto e punti di ritrovo" della pagina riporta il nuovo orario e le altre sezioni non cambiano

#### Scenario: Ritrovo scritto a mano
- **WHEN** nella sezione "Auto e punti di ritrovo" c'è una riga aggiunta a mano e si cambia l'ora del ritrovo
- **THEN** cambia solo la riga del ritrovo principale e quella scritta a mano resta

#### Scenario: Solo il titolo
- **WHEN** si salva un'uscita cambiando solo il titolo
- **THEN** la pagina resta identica

### Requirement: Pagina nuova allineata alle box
Se, dopo che la pagina di un'uscita nuova è stata scritta, cambiano ritrovo, ora, durata, partenza, rientro o traccia, le parti
della pagina che nascono da quei dati SHALL aggiornarsi prima del salvataggio, anche partendo da un'uscita già fatta. I testi
scritti a mano nelle altre sezioni e la descrizione del percorso riscritta a mano MUST restare.

#### Scenario: Ritrovo cambiato all'ultimo passo
- **WHEN** dal riepilogo il direttivo preme "Cambia" sul ritrovo, scrive un altro luogo e torna all'ultimo passo
- **THEN** "Auto e punti di ritrovo" della pagina riporta il luogo nuovo

### Requirement: Pagina di un'uscita modificata da due persone
Il salvataggio, la pubblicazione, lo scarto e il ripristino della bozza di un'uscita SHALL riuscire solo se la pagina è
ancora quella letta dall'editor. Altrimenti SHALL rispondere 409 senza cambiare nulla, e l'editor SHALL dire che
qualcun altro ha modificato la pagina.

#### Scenario: Due editor aperti insieme
- **WHEN** due persone aprono la stessa pagina, la prima salva e poi salva la seconda
- **THEN** resta il lavoro della prima e la seconda vede l'avviso con l'invito a ricaricare

#### Scenario: Risposta persa per strada
- **WHEN** il salvataggio riesce, ma la risposta non arriva e l'editor rimanda lo stesso contenuto
- **THEN** il salvataggio riesce senza avviso di conflitto

#### Scenario: Salvataggi nello stesso momento
- **WHEN** due salvataggi partiti dalla stessa versione arrivano insieme
- **THEN** ne riesce uno solo

#### Scenario: Box dell'uscita cambiate con l'editor aperto
- **WHEN** l'editor è aperto e un altro membro del direttivo cambia il ritrovo, che riscrive una parte della pagina
- **THEN** il salvataggio dell'editor non rimette il ritrovo vecchio e compare l'avviso

### Requirement: Traccia che passa due volte
Dove la traccia passa due volte nello stesso posto, "Dove sono?" SHALL scegliere il km più coerente con l'ultimo letto, SHALL
dire che la traccia passa due volte e SHALL offrire l'altro km con un pulsante. Il km letto SHALL NOT lasciare il dispositivo.

#### Scenario: Ritorno sullo stesso sentiero
- **WHEN** un socio segue "Dove sono?" fino in cima e torna per lo stesso sentiero
- **THEN** i km che mancano continuano a scendere

#### Scenario: Aperto solo al ritorno
- **WHEN** un socio apre "Dove sono?" per la prima volta a 500 m dalla fine di un percorso di 4 km andata e ritorno
- **THEN** può premere "Sono al km 3,5" e vede che mancano 0,5 km

### Requirement: Link conservati dall'editor
Quando si modifica un testo nell'editor, i link già presenti SHALL mantenere parole e indirizzo, compresi quelli verso pagine del sito, email e telefoni.

#### Scenario: Una parola aggiunta
- **WHEN** il direttivo aggiunge una parola a un paragrafo con il link "regolamento"
- **THEN** la bozza salvata ha ancora il link sulla parola "regolamento"

### Requirement: Limiti dichiarati dall'editor
Se una parte della pagina supera i limiti o ha un link non valido, l'editor SHALL dirlo al salvataggio e MUST NOT permettere la pubblicazione finché non è sistemata.

#### Scenario: Didascalia troppo lunga
- **WHEN** il direttivo scrive una didascalia di 203 caratteri
- **THEN** legge che gli ultimi 3 non si salvano e "Pubblica ora" resta spento

### Requirement: Pannello e pagina allineati
Ciò che si scrive nel pannello delle impostazioni SHALL comparire subito anche sulla pagina dell'editor.

#### Scenario: Descrizione di una foto
- **WHEN** il direttivo scrive la descrizione di una foto nel pannello di destra
- **THEN** la stessa descrizione compare sotto la foto

### Requirement: Stato della pagina nell'editor
L'editor SHALL mostrare lo stato vero della pagina anche dopo averla pubblicata o tolta dal sito, senza doverlo riaprire, e
SHALL offrire "Togli la pagina dal sito" solo se la pagina è online.

#### Scenario: Pagina tolta dal sito
- **WHEN** il direttivo toglie la pagina dal sito dall'editor
- **THEN** l'etichetta diventa "Bozza" e la voce per toglierla sparisce dal menu

### Requirement: Dislivello con il punto delle migliaia
Il dislivello di un'uscita scritto con il punto delle migliaia SHALL essere salvato per intero.

#### Scenario: Milleduecento metri
- **WHEN** il direttivo scrive "1.200" come dislivello
- **THEN** l'uscita ha 1200 metri di dislivello
