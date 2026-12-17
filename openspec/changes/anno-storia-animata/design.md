## Context

Oggi `TuoAnno.tsx` mostra la scheda e `copertina-anno.ts` disegna l'immagine 1080 × 1920 nel browser, con caratteri,
logo e colori di `copertine.ts`. `riepilogoAnno()` in `src/shared/anno.ts` calcola numeri, salita più grande, mese più
attivo e traguardi da `/api/mie`; livello e sfide vengono da `src/shared/gioco.ts`; i compagni dell'anno da
`/api/mie/compagni?anno=`. Matteo ha scelto di registrare il video sul dispositivo.

## Goals / Non-Goals

**Goals:** storia a schermo intero che si vede bene a 390 px e a 1440 px, video MP4 verticale per le storie di
Instagram senza dipendenze nuove, nessun nome di altri soci in ciò che esce dal telefono, peso della home invariato.

**Non-Goals:** generare immagini o video nel Worker; musica nel video; storia per il direttivo o per i visitatori;
cambiare il calcolo dei numeri dell'anno.

## Decisions

1. **Un solo disegno per storia e video: canvas.** Ogni schermata è una funzione
   `disegna(ctx, schermata, t)` che disegna su un canvas 1080 × 1920 il fotogramma al tempo `t` (0-1) della schermata
   (entrate, numeri che salgono, linee che si tracciano). La storia mostra quel canvas scalato a tutta altezza; il video
   registra lo stesso canvas. Così ciò che il socio vede è esattamente ciò che condivide. Alternativa scartata: storia in
   HTML/CSS e video ridisegnato a parte, due disegni da tenere uguali.
   I testi accessibili (titolo e numeri di ogni schermata) stanno in un elemento nascosto alla vista ma letto dai lettori
   di schermo, con `aria-live` alla scelta della schermata.
2. **Video con `MediaRecorder` su `canvas.captureStream(30)`.** Tipo scelto con `MediaRecorder.isTypeSupported`:
   prima `video/mp4;codecs=avc1` (Safari, Chrome recenti), poi `video/mp4`, poi `video/webm;codecs=vp9`, poi
   `video/webm`. La registrazione dura quanto il video (circa 15 secondi, 2,5 secondi per schermata pubblicabile) e
   mostra l'avanzamento; il canvas della registrazione è fuori dalla vista. Senza `MediaRecorder` o senza
   `captureStream` il pulsante del video non compare e resta l'immagine. Se il file è WebM la finestra lo dice ("su
   Instagram carica l'immagine": Instagram non accetta WebM). Alternativa scartata: WebCodecs + muxer MP4, libreria
   nuova.
3. **Schermate pubblicabili e private.** Ogni schermata ha `privata: boolean`; i compagni di viaggio sono privati e
   non entrano nel video né nell'immagine. Il video usa: copertina, numeri, Everest, salita più grande, mese per mese,
   traguardi e livello, gruppo, finale.
4. **Schermate che saltano.** Everest solo con almeno 1.000 m di salita; salita più grande solo se c'è; mese per mese
   con almeno due mesi con uscite; traguardi e livello se c'è almeno un traguardo dell'anno o la funzione "gioco" è
   accesa; compagni se la risposta ne ha; gruppo se la rotta risponde.
5. **Paragone Everest**: `salita / 8849` arrotondato a un decimale, frase "1,3 volte l'Everest, partendo dal mare"; sotto
   1 la frase usa la percentuale ("il 40% dell'Everest").
6. **Tempo e comandi.** 5 secondi per schermata nella storia, `requestAnimationFrame` fermo quando la pagina è nascosta
   o in pausa. Comandi: tocco o clic sui due terzi destri e sinistro, frecce, spazio per la pausa, Esc chiude. Focus
   intrappolato nella finestra come le altre (`Modale`); con `prefers-reduced-motion` niente avanzamento automatico e
   `t = 1` subito.
7. **Rotta del gruppo** in `src/worker/gioco.ts`, dopo il controllo dell'accesso dei soci, con una sola query aggregata
   sulle uscite fatte (`uscitaFatta()`) dell'anno: `COUNT(DISTINCT evento)` delle escursioni, `COUNT(*)` presenze,
   `COUNT(DISTINCT utente)` persone, somme di km e salita per presenza. Anno da 2020 all'anno in corso, altrimenti 400.
8. **Caricamento a parte**: `StoriaAnno` con `lazy()` e `storia-anno.ts` con import dinamico; `npm run bundle:check`
   verifica che il primo caricamento non cresca.

## Risks / Trade-offs

- [Registrazione lenta o a scatti su telefoni vecchi] → canvas della registrazione disegnato solo dal ciclo del video,
  30 fotogrammi al secondo, bitrate 6 Mbit/s; il socio può sempre salvare l'immagine.
- [Firefox registra solo WebM] → la finestra lo dice e propone l'immagine per Instagram.
- [Caratteri non ancora caricati sul canvas] → `document.fonts.load` dei pesi usati prima del primo fotogramma, come fa
  già `preparaRisorse()`.
