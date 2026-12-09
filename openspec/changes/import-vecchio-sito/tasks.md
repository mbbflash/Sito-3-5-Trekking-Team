## 1. Dati di partenza

- [ ] 1.1 Creare `import/vecchio-sito/archivio.json` con le 69 escursioni (data ISO, titolo, file foto) usando l'abbinamento file n+1 alla voce n
- [ ] 1.2 Controllare l'abbinamento foto e voce su tutto l'elenco (si importano tutte le foto, decisione del 9 dicembre 2026)
- [ ] 1.3 Aggiungere `import/privato/` a `.gitignore`

## 2. Script archivio

- [ ] 2.1 `scripts/importa-archivio.mjs` con opzioni `--local` e `--remote`: nomi foto, upload R2 con salto dei file già presenti, SQL idempotente, riepilogo
- [ ] 2.2 Test del calcolo dei nomi e delle date (date di due giorni, accenti, apostrofi) in `tests/`
- [ ] 2.3 Prova completa in locale e controllo dell'archivio su `npm run dev`

## 3. Script soci

- [ ] 3.1 `scripts/importa-soci.mjs`: lettura del foglio `.xlsx` con `read-excel-file`, validazione righe, password temporanee, hash compatibile con il Worker, file credenziali in `import/privato/`
- [ ] 3.2 Test: un utente importato in locale riesce a entrare con la password temporanea e gli viene chiesto di cambiarla
- [ ] 3.3 Test di ripetibilità: secondo lancio senza duplicati

## 4. Foto del sito

- [ ] 4.1 Scegliere e ridimensionare `home.jpg`, `associazione.jpg`, `ultima.jpg` in `public/img/`
- [ ] 4.2 Cambiare `VERSIONE` in `public/sw.js`

## 5. Documentazione e produzione

- [ ] 5.1 Procedura di import in `LEGGIMI.md` e `docs/`
- [ ] 5.2 Import in produzione dopo il primo deploy, poi cancellazione del branch `claude/foto-vecchio-sito`
