## Why

Il 18 dicembre un'uscita annullata è rimasta in cima alla home come "Prossimo evento", con "9 liberi" in verde e il
pulsante "Iscriviti". L'unico segno dell'annullamento era la riga "Stato: Annullata", in mezzo alle altre. Lo stesso
succede in altri punti: le card mostrano posti liberi e "iscrizioni entro", l'area soci offre "Annulla iscrizione" su
un'uscita che non c'è più, "Le mie uscite" la chiama "in programma", e un'uscita rimandata offre ancora "Aggiungi al
calendario" con la vecchia data. Chi guarda di fretta può capire il contrario di quello che è successo.

## What Changes

- **Home**: il cartello mostra il prossimo evento valido (non annullato né rimandato). Sopra compare una striscia
  "<uscita> di sab 19 dic è annullata" (o "rimandata a data da definire") con il link ai dettagli e, per chi era
  iscritto, una riga che dice cosa succede alla sua iscrizione. Se nessun evento è valido il cartello mostra quello
  fermo con lo stato in evidenza, senza posti né iscrizione, e il pulsante "Guarda gli altri eventi". La fila degli
  eventi successivi non ripete quelli già in cima e conta come "in programma" solo quelli validi.
- **Card degli eventi** (pagina Eventi, home, area soci): con uscita annullata o rimandata la data è grigia, sotto il
  titolo compare lo stato con l'icona di attenzione, spariscono posti liberi e "iscrizioni entro"; una rimandata
  mostra la vecchia data barrata e "nuova data da definire". Nella vista Mese il titolo è barrato e lo stato è letto
  dagli screen reader. Il filtro "con posti liberi" non mostra le uscite ferme.
- **Area soci**: su un'uscita annullata niente "Annulla iscrizione" né conferma del posto, ma "Uscita annullata, non
  devi fare nulla"; su una rimandata l'iscrizione resta valida e si può ancora annullare. "Le mie uscite" mostra
  l'etichetta "annullata" o "rimandata" al posto di "in programma".
- **Pagina dell'evento**: lo stato nella testata, avviso rosso con cosa fare e link agli altri eventi; niente ritrovo
  nella testata. "Aggiungi al calendario" e "Ritrovo su Maps" spariscono anche per le rimandate.
- **Calendario .ics** (feed pubblico, file del singolo evento e calendario personale): titolo con "Annullata: " o
  "Rimandata: " davanti; la rimandata ha `STATUS:TENTATIVE`.
- **Pannello direttivo**: "Prossima uscita in evidenza" salta le uscite annullate o rimandate.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `sito-pubblico`: home con il prossimo evento valido e la striscia sull'annullamento; uscite ferme riconoscibili in
  card, vista Mese e pagina dell'evento; niente calendario e Maps per le rimandate.
- `area-soci`: iscrizioni a uscite annullate o rimandate nella scheda Uscite e in "Le mie uscite".
- `calendario-ics`: stato nel titolo dell'evento, rimandata provvisoria.
- `menu-direttivo`: la prossima uscita in evidenza salta quelle annullate o rimandate.

## Impact

- `src/shared/uscite.ts` (`ferma`, `inEvidenza`), `src/shared/filtri-eventi.ts`.
- `src/app/componenti/Uscite.tsx` (card e cartello), `src/app/componenti/BlocchiSito.tsx` (home), pagine Eventi,
  Evento, area soci (Uscite, Le mie uscite), `StrumentiEvento`, pannello Uscite del direttivo, `src/app/stili.css`.
- `src/worker/lib/ics.ts`.
- Nessun cambio a database, API, permessi o dipendenze. Peso del primo caricamento quasi invariato.
