# Proposal

## Why

Il terzo check grafico con Impeccable (17 e 18 dicembre 2026) ha trovato nelle pagine pubbliche: la pagina non trovata
ridotta a una riga senza strade per tornare; nella pagina di un evento un avviso che rimanda "in fondo alla pagina"
per un pulsante che è già nella testata; il dislivello senza il punto delle migliaia; la fila delle uscite successive
che col mouse non si può scorrere senza trascinare; titoli delle schede evento, canali dei contatti e documenti che
portano altrove ma non lo mostrano. Matteo ha chiesto di applicare tutte le correzioni del check (pacchetto G, ultimo
dei sette).

## What Changes

- **Pagina non trovata**: card con "Qui il sentiero finisce", una frase e due pulsanti ("Vedi i prossimi eventi",
  "Torna alla home").
- **Avviso nella pagina evento**: dice solo lo stato ("Sei già iscritto.", "Sei in lista d'attesa, posizione 2.",
  "Le iscrizioni aprono domenica 21 dicembre alle 09:00."), senza rimandi in fondo alla pagina.
- **Dislivello** scritto con `migliaia()` ("1.250 m").
- **Uscite successive**: col mouse due frecce tonde da 44 px scorrono la fila di una scheda; al tocco non compaiono.
- **Titoli che portano altrove**: titolo della scheda evento, canali dei contatti e documenti dell'area soci con la
  freccina ›, senza sottolineatura fissa (si sottolineano al passaggio del mouse).

## Impact

- Codice: `BlocchiSito.tsx` (pagina non trovata, fila scorrevole), `Uscita.tsx`, `area/Schede.tsx` (documenti).
  CSS: `stili.css`. `DESIGN.md`: link-titolo, file scorrevoli, pagina non trovata.
- Nessuna API o dato cambia; il titolo "Pagina non trovata" resta per i test.
