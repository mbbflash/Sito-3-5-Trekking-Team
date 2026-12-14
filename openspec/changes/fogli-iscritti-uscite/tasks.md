## 1. Rotta per lo script

- [ ] 1.1 Test in `tests/api/` dagli scenari della spec (token giusto, sbagliato, segreto assente, emergenza esclusa, bozze escluse, finestra di 7 giorni, ospiti, lista d'attesa)
- [ ] 1.2 `src/worker/fogli-uscite.ts` con la query a colonne scelte e la forma della risposta
- [ ] 1.3 Rotta `GET /api/fogli-uscite` con `confrontoSicuro`, 404 senza segreto, `Cache-Control: no-store`
- [ ] 1.4 Segreto `FOGLI_USCITE_TOKEN` in `src/worker/segreti.d.ts` e `docs/contributi-e-segreti.md`

## 2. Script Apps Script

- [ ] 2.1 `apps-script/fogli-uscite.js`: `installa`, `allinea`, `disinstalla`, lock, cartella, mappa uscita → file, nome del file
- [ ] 2.2 Funzione pura `piano` (aggiungere, aggiornare, barrare) e test in `tests/unit/` con `vm`
- [ ] 2.3 Lint e tipi: escludere o configurare `apps-script/` senza abbassare le regole del resto della repo

## 3. Testi e documenti

- [ ] 3.1 Informativa in `src/app/dati.ts` (iscrizioni alle uscite nei fogli del direttivo); revisione Impeccable della pagina privacy
- [ ] 3.2 Guida `docs/fogli-uscite.md`: generare il token, segreto Cloudflare, incollare lo script, proprietà, `installa`, cambio del token, ospiti dopo 12 mesi, non cancellare righe
- [ ] 3.3 `README.md` e `docs/api.md`

## 4. Verifica e rilascio

- [ ] 4.1 `npm run check` e `npm run test:e2e` verdi, PR e merge
- [ ] 4.2 Matteo imposta il segreto e installa lo script sull'account dell'associazione (dopo "pubblica")
- [ ] 4.3 Prova con un'uscita di prova: iscrizione, modifica, disiscrizione; poi archiviare la change
