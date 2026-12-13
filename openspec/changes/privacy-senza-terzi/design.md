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

## Informativa del quiz

- `src/quiz/informativa.ts`: `INFORMATIVA_QUIZ` e `INFORMATIVA_QUIZ_AGGIORNATA`, stessa forma di `INFORMATIVA` del sito.
- `src/app/dati.ts`: voce "Quiz della serata" che rimanda all'informativa del quiz; data di aggiornamento portata al
  13 dicembre 2026.
- `src/quiz/Privacy.tsx`: `PiedeLegale` (nome, codice fiscale, pulsante "Privacy") e finestra `<dialog>` a tutta
  pagina con l'informativa del quiz. `Schermata` di `src/quiz/Accesso.tsx` lo mostra in fondo. Nessuna rotta nuova.

## Pulizia

- `pulisciRisultatiQuiz` in `src/worker/quiz/foglio.ts`, chiamata dal cron giornaliero accanto a `pulisciDatiScaduti`:
  `DELETE FROM quiz_risultati WHERE salvato < datetime('now', '-24 months')`. Il foglio Google non viene toccato.
