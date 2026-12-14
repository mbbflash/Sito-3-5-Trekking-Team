## Context

Le schede uscita del direttivo hanno già titolo, data, ora, ritrovo, grado, km, dislivello, solo soci e scadenza iscrizioni.

## Goals / Non-Goals

**Goals:** copertine pronte in un clic, identiche nello stile al sito, senza server.
**Non-Goals:** editor grafico, testi personalizzati, pubblicazione automatica su Instagram (l'API di Meta richiede un account business e token: fuori scopo).

## Decisions

- **Canvas 2D nel browser**: niente dipendenze nuove; la foto è un file locale, quindi `toBlob` funziona.
- **Carattere**: si attende `document.fonts.load` per Barlow (già usato dal sito) prima di disegnare.
- **Logo**: si usa il logo già presente in `public/img/`, disegnato in bianco.
- **Foto**: un campo file (`accept="image/*"`) nell'anteprima; il file si legge con `createImageBitmap`, resta nel browser e si ritaglia "cover" al centro; senza foto si disegna la grafica `montagne` già usata nei blocchi.
- **Condivisione**: `navigator.share({ files })` se `navigator.canShare` lo permette, altrimenti solo download.
- **Zona sticker**: riquadro tratteggiato tra y=1530 e y=1700 della storia, sotto la zona di 250 px coperta in basso da Instagram.

- **Stile** (scelto dal direttivo): foto a tutta pagina scurita dal basso con una sfumatura bordeaux; titolo in maiuscolo molto grande in bianco con riga rosa sotto; data in un riquadro bordeaux pieno; giorno e ora in giallo; etichette a colore pieno (rosa per il grado, bianco per km e dislivello, giallo per "solo soci"); logo bianco in alto.
- **Contrasto**: ogni testo sopra la foto sta solo nella zona già scurita dalla sfumatura, oppure dentro un riquadro pieno; il contrasto MUST essere almeno 4,5:1 misurato sul colore più chiaro della foto sotto il testo, e se non basta la sfumatura si scurisce di più.

## Risks / Trade-offs

- Titoli molto lunghi → il testo va a capo su massimo tre righe e il corpo si riduce finché ci sta.
- Font non ancora caricato → si aspetta il caricamento, con un ripiego sul carattere di sistema dopo 3 secondi.
