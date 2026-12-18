## Why

"Il tuo anno con 3/5" oggi è una scheda statica con un'immagine da scaricare. A fine anno i soci vogliono qualcosa da
rivedere e da mettere nelle storie di Instagram, come i riepiloghi annuali delle app che usano ogni giorno, e il gruppo
ha bisogno di farsi vedere fuori. Lo storico vero delle presenze ora c'è (452 presenze importate dal foglio Wrapped),
livelli, badge e sfide anche: i numeri per raccontare l'anno ci sono tutti. Il 2026 finisce tra due settimane.
Proposta grafica vista da Matteo il 17 dicembre 2026, che ha scelto di preparare il video nel telefono del socio.

## What Changes

- **Storia animata**: dalla scheda "Il tuo anno con 3/5" il pulsante "Guarda il tuo anno" apre una storia a schermo
  intero, come le storie di Instagram: barre di avanzamento in alto, tocco a destra per andare avanti e a sinistra per
  tornare indietro, pausa, chiusura con Esc o con la X. Nove schermate al massimo, che saltano se mancano i dati:
  copertina con anno e nome, numeri che salgono (eventi, km, metri di salita), paragone dei metri di salita con
  l'Everest, la salita più grande con un profilo disegnato, il mese per mese con il passaporto dei timbri, traguardi
  e livello, compagni di viaggio, l'anno del gruppo, finale con i pulsanti per salvare.
- **Video da condividere**: "Salva il video per le storie" registra nel browser un video verticale 1080 × 1920 di
  circa 20 secondi con le schermate senza nomi di altri soci (MP4 dove il browser lo sa fare, altrimenti WebM),
  da scaricare o condividere. Nulla viene inviato al sito e non serve nessuna libreria nuova.
- **Immagine**: resta "Salva l'immagine" (l'immagine 1080 × 1920 di oggi), anche come riserva se il browser non sa
  registrare video.
- **L'anno del gruppo**: nuova `GET /api/mie/anno-gruppo?anno=AAAA`, solo per chi ha fatto l'accesso, con i soli
  totali dell'anno (escursioni fatte, presenze, persone diverse, km e metri di salita sommati). Nessun dato per persona.
- **Movimento ridotto**: con "riduci movimento" attivo la storia non va avanti da sola e i numeri compaiono già pieni.
- **Peso**: storia e registratore sono un caricamento a parte che parte solo al tocco del pulsante; il primo
  caricamento della home non cambia.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `iscrizioni-uscite`: "Immagine del proprio anno" diventa storia animata con video e immagine; nuova rotta dei totali
  di gruppo dell'anno.

## Impact

- Frontend: `src/app/pagine/area/TuoAnno.tsx` (pulsante), nuovi `src/app/pagine/area/StoriaAnno.tsx` (caricato a
  parte) e `src/app/componenti/storia-anno.ts` (disegno su canvas delle schermate, usato anche per il video),
  `src/shared/anno.ts` (mesi dell'anno, paragone Everest), stili nella stessa cartella.
- Worker: rotta `GET /api/mie/anno-gruppo` in `src/worker/gioco.ts`, server finto dell'anteprima.
- Nessuna modifica allo schema del database, ai permessi o alla configurazione. Interruttore: lo stesso "Il tuo anno
  con 3/5" (`anno_socio`). Piano gratuito di Cloudflare: una query in più per socio, solo a dicembre e gennaio.
