## Context

Le schede uscita del direttivo hanno già titolo, data, ora, ritrovo, grado, km, dislivello, solo soci e scadenza iscrizioni; la pagina dell'uscita (`eventi.pagina`) contiene i blocchi foto con URL `/foto/<uuid>`, sullo stesso dominio.

## Goals / Non-Goals

**Goals:** copertine pronte in un clic, identiche nello stile al sito, senza server.
**Non-Goals:** editor grafico, testi personalizzati, pubblicazione automatica su Instagram (l'API di Meta richiede un account business e token: fuori scopo).

## Decisions

- **Canvas 2D nel browser**: niente dipendenze nuove; le foto sono sullo stesso dominio, quindi il canvas non viene "sporcato" e `toBlob` funziona.
- **Carattere**: si attende `document.fonts.load` per Barlow (già usato dal sito) prima di disegnare.
- **Logo**: si usa il logo già presente in `public/img/`, disegnato in bianco.
- **Foto**: ritaglio "cover" al centro dentro un rettangolo arrotondato; senza foto si disegna la grafica `montagne` già usata nei blocchi.
- **Condivisione**: `navigator.share({ files })` se `navigator.canShare` lo permette, altrimenti solo download.
- **Zona sticker**: riquadro tratteggiato tra y=1530 e y=1700 della storia, sotto la zona di 250 px coperta in basso da Instagram.

## Risks / Trade-offs

- Titoli molto lunghi → il testo va a capo su massimo tre righe e il corpo si riduce finché ci sta.
- Font non ancora caricato → si aspetta il caricamento, con un ripiego sul carattere di sistema dopo 3 secondi.
