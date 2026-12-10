## 1. Dati di partenza

- [x] 1.1 Creare `import/vecchio-sito/archivio.json` con le 69 escursioni (più Monte Fiocca 21/11/2026 dalla home: 70 voci) (data ISO, titolo, file foto) usando l'abbinamento file n+1 alla voce n
- [x] 1.2 Controllare l'abbinamento foto e voce su tutto l'elenco (si importano tutte le foto, decisione del 9 dicembre 2026)
- [x] 1.3 Aggiungere `import/privato/` a `.gitignore`

## 2. Script archivio

- [x] 2.1 `scripts/importa-archivio.ts` con opzioni `--local` e `--remote`: nomi foto, upload R2 (riscrittura idempotente), foto delle altre pagine, SQL idempotente, riepilogo
- [x] 2.4 Workflow manuale `importa-vecchio-sito.yml` con conferma `IMPORTA`
- [x] 2.2 Test del calcolo dei nomi e delle date (date di due giorni, accenti, apostrofi) in `tests/`
- [x] 2.3 Prova completa in locale e controllo dell'archivio su `npm run dev`

## 3. Script soci

- [x] 3.1 `scripts/importa-soci.mjs`: lettura del foglio `.xlsx` con `read-excel-file`, validazione righe, password temporanee, hash compatibile con il Worker, file credenziali in `import/privato/` — (chiuso il 10 dicembre 2026: non fatto, sostituito dalla sincronizzazione con il foglio soci, change sincronizzazione-soci; requisito tolto dalla delta spec)
- [x] 3.2 Test: un utente importato in locale riesce a entrare con la password temporanea e gli viene chiesto di cambiarla — (chiuso il 10 dicembre 2026: non fatto, sostituito dalla sincronizzazione con il foglio soci, change sincronizzazione-soci; requisito tolto dalla delta spec)
- [x] 3.3 Test di ripetibilità: secondo lancio senza duplicati — (chiuso il 10 dicembre 2026: non fatto, sostituito dalla sincronizzazione con il foglio soci, change sincronizzazione-soci; requisito tolto dalla delta spec)

## 4. Foto del sito

- [x] 4.1 Scegliere e ridimensionare `home.jpg`, `associazione.jpg`, `ultima.jpg` in `public/img/`
- [x] 4.2 Cambiare `VERSIONE` in `public/sw.js`

## 5. Documentazione e produzione

- [x] 5.1 Procedura di import in `LEGGIMI.md` e `docs/`
- [x] 5.2 Import in produzione dopo il primo deploy, poi cancellazione del branch `claude/foto-vecchio-sito` — (chiuso il 10 dicembre 2026: import in produzione fatto, 70 uscite e 90 foto; su decisione di Matteo il branch delle foto resta come copia dell'archivio)
