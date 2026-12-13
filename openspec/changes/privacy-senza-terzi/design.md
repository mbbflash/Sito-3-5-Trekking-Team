# Design

## Foto solo dal sito

- `src/shared/formatta.ts`: `urlFoto` accetta solo `/foto/<uuid>.(jpg|png|webp)`, `blob:` e `data:image/`
  (gli ultimi due servono all'anteprima locale nell'editor prima del caricamento). Il link dei pulsanti continua a
  usare la sua regola `https://`.
- Normalizzazione dei blocchi lato server: `foto.url` e `galleria.foto[].url` passano dalla stessa regola e un
  indirizzo esterno diventa vuoto. I pulsanti non cambiano.
- CSP in `src/worker/index.ts`: `img-src 'self' data: blob:`. Le immagini del quiz hanno già questa regola.

Query in sola lettura per trovare le pagine con foto esterne prima della pubblicazione (console D1 di
`tre-quinti-db`, la esegue Matteo):

```sql
SELECT e.id, e.titolo, json_extract(b.value, '$.tipo') AS tipo
FROM eventi e, json_each(e.pagina) b
WHERE e.pagina IS NOT NULL AND e.pagina <> ''
  AND (json_extract(b.value, '$.url') LIKE 'http%'
       OR EXISTS (SELECT 1 FROM json_each(json_extract(b.value, '$.foto')) f
                  WHERE json_extract(f.value, '$.url') LIKE 'http%'))
  AND json_extract(b.value, '$.tipo') IN ('foto', 'galleria');
```

## Informativa e quiz

- `src/app/dati.ts`: nuova voce "Quiz della serata" in `INFORMATIVA`, `INFORMATIVA_AGGIORNATA` aggiornata.
  La sezione cookie cita anche il cookie tecnico `tq_quiz` della partita e i dati salvati sul telefono dal quiz.
- La pagina `/privacy` e il quiz usano la stessa costante, così il testo resta uno solo.
- `src/quiz/Accesso.tsx`, componente `Schermata`: piè di pagina piccolo con nome, codice fiscale e pulsante
  "Privacy" che apre un pannello a tutta pagina con l'informativa (HTML dei testi fissi, già scritti da noi).
  Nessuna rotta nuova nel Worker.

## Pulizia

- `pulisciDatiScaduti` in `src/worker/iscrizione.ts` aggiunge
  `DELETE FROM quiz_risultati WHERE salvato < datetime('now', '-12 months')` e restituisce il conteggio `quiz`.
