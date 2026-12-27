# copertine-social Specification

## Purpose

Copertine per i social (post e storia) generate dal sito per ogni uscita, visibili e scaricabili solo dal direttivo.

## Requirements

### Requirement: Pulsante copertina nella scheda dell'uscita
Il pannello del direttivo SHALL mostrare in ogni scheda uscita un pulsante "Copertina social" che apre un'anteprima con le due copertine dell'uscita. Il pulsante MUST essere visibile solo a chi ha ruolo `direttivo`.

#### Scenario: Apertura dell'anteprima
- **WHEN** un membro del direttivo preme "Copertina social" nella scheda di un'uscita
- **THEN** si apre un'anteprima con l'immagine per il post e quella per la storia

### Requirement: Contenuto delle copertine
Le copertine SHALL essere generate nel browser come PNG (post 1280×720, storia 1080×1920) con colori e carattere del sito, e SHALL riportare logo, titolo, data, ora, ritrovo, grado, km, dislivello, "solo soci" se riservata e scadenza iscrizioni. Un dato mancante MUST essere omesso. Ogni testo MUST avere contrasto almeno 4,5:1 con ciò che ha sotto, foto compresa. La generazione MUST NOT caricare risorse da siti esterni.

#### Scenario: Foto molto chiara
- **WHEN** la foto scelta è quasi tutta cielo chiaro
- **THEN** i testi sopra la foto restano leggibili, con contrasto almeno 4,5:1

#### Scenario: Uscita con tutti i dati
- **WHEN** l'uscita "Camaiore Antiqua" del 19 dicembre ha grado Medio-Facile, 6 km, 270 m D+ ed è solo per soci
- **THEN** entrambe le copertine mostrano titolo, "Sabato 19 dicembre", grado, "6 km", "270 m D+" e "solo soci"

### Requirement: Foto della copertina
L'anteprima SHALL chiedere di scegliere una foto dal dispositivo (galleria o fotocamera) e SHALL rigenerare subito le due copertine con quella foto. La foto MUST restare nel browser, senza essere caricata sul sito. Finché non si sceglie una foto SHALL comparire una grafica di montagne.

#### Scenario: Scelta della foto
- **WHEN** nell'anteprima si sceglie una foto dal telefono
- **THEN** post e storia si rigenerano con quella foto, ritagliata al centro

#### Scenario: Nessuna foto scelta e dislivello mancante
- **WHEN** non si sceglie una foto e il dislivello dell'uscita non è indicato
- **THEN** le copertine mostrano la grafica di montagne e nessuna etichetta del dislivello

### Requirement: Spazio per lo sticker link nella storia
La storia SHALL lasciare nella parte bassa un riquadro libero da testi e grafica, con sopra la scritta "Iscriviti dal link", dove inserire lo sticker link di Instagram. Il riquadro MUST stare fuori dai 250 px in alto e in basso coperti dall'interfaccia di Instagram.

#### Scenario: Storia pronta per lo sticker
- **WHEN** si genera la storia di un'uscita
- **THEN** in basso c'è un riquadro tratteggiato vuoto con sopra "Iscriviti dal link"

### Requirement: Testo per Telegram
L'anteprima SHALL proporre, modificabile e con il pulsante "Copia testo", il testo da pubblicare su Telegram breve, con titolo, data, percorso, ritrovo, scadenza e link alla pagina dell'uscita, senza orari né descrizione. Per le uscite solo soci SHALL invitare a fare la tessera entro 4 giorni prima dell'uscita. I dati mancanti e le date già passate MUST essere omessi.

#### Scenario: Testo di un'uscita solo soci
- **WHEN** si apre la copertina di "Camaiore Antiqua", sabato 19 dicembre, solo soci
- **THEN** il testo inizia con "Camaiore Antiqua - Sabato 19 dicembre", contiene il link alla pagina dell'uscita e invita a fare la tessera entro martedì 15 dicembre

#### Scenario: Testo copiato tardi
- **WHEN** si apre la copertina di un'uscita solo soci il giorno prima
- **THEN** il testo dice "Solo soci." senza invitare a fare la tessera entro una data già passata

### Requirement: Download e condivisione
Ogni copertina SHALL potersi scaricare come file PNG con nome `copertina-<titolo>-post.png` o `copertina-<titolo>-storia.png`. Dove il browser supporta la condivisione di file, SHALL comparire anche il pulsante "Condividi" che apre la condivisione di sistema.

#### Scenario: Download della storia
- **WHEN** si preme "Scarica" sotto la storia di "Camaiore Antiqua"
- **THEN** il browser scarica `copertina-camaiore-antiqua-storia.png` di 1080×1920 pixel

### Requirement: Calendario del mese
Il pannello del direttivo SHALL offrire "Calendario del mese", che genera nel browser un post 1080×1350 e una storia 1080×1920 con le uscite pubblicate del mese scelto in ordine di data, bozze escluse. Ogni riga SHALL mostrare giorno e data, titolo, località di partenza se indicata e difficoltà. La storia SHALL lasciare lo spazio per lo sticker link fuori dai 250 px in basso. I testi MUST avere contrasto almeno 4,5:1.

#### Scenario: Mese con quattro uscite
- **WHEN** si sceglie gennaio e ci sono quattro uscite pubblicate e una bozza
- **THEN** le immagini mostrano le quattro uscite in ordine di data e non la bozza

#### Scenario: Mese vuoto
- **WHEN** nel mese scelto non ci sono uscite pubblicate
- **THEN** l'anteprima lo dice e non genera immagini

### Requirement: Testo del calendario per Telegram
L'anteprima del calendario SHALL proporre un testo modificabile con il mese, una riga per uscita (data, titolo, difficoltà) e il link al calendario del sito, con "Copia testo", e SHALL permettere di scaricare o condividere le immagini.

#### Scenario: Copia del testo
- **WHEN** si preme "Copia testo"
- **THEN** il testo del calendario finisce negli appunti

### Requirement: Generatore di post social
Il gruppo Sito del direttivo SHALL avere la voce "Post social" con i tipi Annuncio, Carosello, Curiosità e Consiglio. Le immagini SHALL nascere nel browser nello stile delle copertine delle escursioni, in formato post 1080×1350 e storia 1080×1920 con lo spazio per lo sticker link, con testi a contrasto almeno 4,5:1, e SHALL potersi scaricare o condividere. Il carosello SHALL avere da 3 a 8 schede.

#### Scenario: Carosello da un testo proposto
- **WHEN** si sceglie un carosello tra i testi proposti e si cambia il titolo della seconda scheda
- **THEN** l'anteprima mostra tutte le schede con il titolo nuovo e si possono scaricare

### Requirement: Testi proposti e didascalia
Il generatore SHALL offrire una raccolta di testi pronti per ogni tipo, modificabili prima di generare, e la possibilità di scrivere da zero; SHALL proporre la didascalia per Instagram e Telegram con "Copia testo".

#### Scenario: Curiosità pronta
- **WHEN** si sceglie una curiosità tra quelle proposte
- **THEN** titolo, testo e didascalia si compilano e restano modificabili

### Requirement: Scelta delle uscite del calendario
Il calendario del mese SHALL elencare le uscite pubblicate del mese con una casella ciascuna, tutte scelte all'inizio, e SHALL permettere di aggiungere a mano voci con data, titolo, località e difficoltà; le immagini SHALL contenere solo le voci scelte, in ordine di data.

#### Scenario: Una uscita tolta e una aggiunta
- **WHEN** si toglie la spunta a un'uscita e si aggiunge a mano una cena il 20
- **THEN** il calendario mostra le altre uscite e la cena, in ordine di data, e non l'uscita tolta

### Requirement: Errori visibili nelle immagini per i social
Se la foto scelta per un post non si può aprire, o se le immagini del calendario non si creano, il pannello SHALL dirlo con un messaggio. Aggiungendo a mano una voce al calendario senza titolo o con un giorno di un altro mese, SHALL dire cosa manca.

#### Scenario: Foto non leggibile
- **WHEN** si sceglie per un post una foto in un formato che il browser non apre
- **THEN** compare l'invito a provare con un JPG o un PNG

#### Scenario: Voce senza titolo
- **WHEN** si preme "Aggiungi al calendario" senza aver scritto il titolo
- **THEN** compare "Scrivi il titolo." e la voce non si aggiunge
