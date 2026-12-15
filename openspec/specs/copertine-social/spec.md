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
L'anteprima SHALL proporre, modificabile e con il pulsante "Copia testo", il testo da pubblicare su Telegram breve, con titolo, data, percorso, ritrovo, scadenza e link alla pagina dell'uscita, senza orari né descrizione. Per le uscite solo soci SHALL invitare a fare la tessera entro 4 giorni prima dell'uscita. I dati mancanti MUST essere omessi.

#### Scenario: Testo di un'uscita solo soci
- **WHEN** si apre la copertina di "Camaiore Antiqua", sabato 19 dicembre, solo soci
- **THEN** il testo inizia con "Camaiore Antiqua - Sabato 19 dicembre", contiene il link alla pagina dell'uscita e invita a fare la tessera entro martedì 15 dicembre

### Requirement: Download e condivisione
Ogni copertina SHALL potersi scaricare come file PNG con nome `copertina-<titolo>-post.png` o `copertina-<titolo>-storia.png`. Dove il browser supporta la condivisione di file, SHALL comparire anche il pulsante "Condividi" che apre la condivisione di sistema.

#### Scenario: Download della storia
- **WHEN** si preme "Scarica" sotto la storia di "Camaiore Antiqua"
- **THEN** il browser scarica `copertina-camaiore-antiqua-storia.png` di 1080×1920 pixel
