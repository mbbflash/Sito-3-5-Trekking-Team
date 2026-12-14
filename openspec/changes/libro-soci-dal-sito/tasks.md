# Tasks

## 1. Preparazione

- [x] 1.1 Aspettare che la PR 139 (change `copie-database`) sia in `main` e aggiornare il branch; verificare che esistano `BACKUP_CARTELLA` in `src/worker/segreti.d.ts` e la funzione che trova o crea la sottocartella di backup (verifica: `npm run check` verde sul branch aggiornato)

## 2. Backup del foglio soci

- [x] 2.1 Nuovo `src/worker/backup-foglio-soci.ts`: copia con `files.copy` di `FOGLIO_SOCI_ID` e, se diverso, `FOGLIO_ISCRIZIONI_ID` nella sottocartella "Foglio soci", nome `AAAA-MM-GG HH.MM - <titolo>`, ambiti `drive.file` + `drive.readonly`; errore chiaro se manca `BACKUP_CARTELLA` (verifica: test in `tests/api/` con fetch finto che controllano parametri, nome senza dati dei soci, una sola copia se i file coincidono)
- [x] 2.2 Pulizia delle copie: tutte negli ultimi 60 giorni, la più recente di ogni mese fino a 24 mesi, le altre nel cestino; solo i file del sito; agganciata al cron notturno in `src/worker/index.ts` senza fermare le altre pulizie (verifica: test con un elenco finto di copie su più mesi)

## 3. Scrittura nel Libro Soci a formule

- [x] 3.1 `accodaNuovoSocio` riceve l'id della richiesta e lo salva in `valore` (`richiesta:<id>`) dalle due approvazioni in `src/worker/rotte/direttivo.ts`; l'aggiunta a mano resta senza (verifica: test API sull'approvazione che controlla la modifica creata)
- [x] 3.2 Blocco `libro_soci_blocco` in `impostazioni` con scadenza di 120 secondi intorno a `scriviApprovate`; con il blocco occupato il giro non scrive (verifica: test con due chiamate sovrapposte che assegnano numeri diversi o una sola scrittura)
- [x] 3.3 Backup fatto una volta per giro prima della prima scrittura (nuovo o telefono); senza backup nessuna scrittura e motivo nella modifica (verifica: test "copia non riuscita" e "backup non configurato" in cui il foglio non riceve scritture)
- [x] 3.4 Riga della richiesta nelle risposte (email + data e ora, poi ultima con colonna A vuota), copia della richiesta se manca, numero già presente riusato, altrimenti massimo + 1 scritto in colonna A; soci nuovi in ordine di `richieste.creato` (verifica: test degli scenari "Primo socio approvato", "Due richieste approvate insieme", "Numero già messo dal direttivo")
- [x] 3.5 Riga nel Libro Soci: destinazione sotto l'ultimo numero, controllo che sia vuota, `copyPaste` delle formule mancanti a gruppi di colonne, `appendDimension` se serve, numero e data di tesseramento, scadenza vuota; socio già presente chiude la modifica senza scrivere (verifica: test con fetch finto che controllano le richieste a Fogli e lo scenario "Riga sotto l'ultimo socio occupata")
- [x] 3.6 Verifica finale della riga: email non mostrata lascia la modifica aperta con "controlla la riga nel Libro Soci" e non la ritenta finché il socio non compare (verifica: test "Formule che non trovano il socio")
- [x] 3.7 Scrittura in sottofondo dopo l'approvazione con `waitUntil(sincronizzaSoci(...))` (verifica: test API che l'approvazione risponde anche con Google lento o in errore)
- [x] 3.8 Aggiornare `docs/foglio-soci.md` (sezione "Libro Soci con formule", backup, come configurare `BACKUP_CARTELLA`, i numeri li assegna il sito) e il README se descrive il foglio soci (verifica: rilettura)

## 4. Interfaccia e informativa

- [x] 4.1 Nuovo testo del `confirm` di "Approva" sul pagamento ricevuto e riga di spiegazione in "Aggiungi socio a mano" in `src/app/pagine/area/Direttivo.tsx` (verifica: test e2e esistenti del pannello verdi, aggiornati se controllano il testo)
- [x] 4.2 Informativa in `src/app/dati.ts`: copie di sicurezza del foglio soci, dove e per quanto, cancellazione valida anche sulle copie (verifica: lettura di `/privacy` in locale)
- [x] 4.3 Revisione di design con Impeccable (`critique` e `audit`) sulle schermate Richieste, Soci e Privacy a 390 e 1440 px, tema chiaro e scuro; P0 e P1 corretti; esito nel template della PR

## 5. Verifica

- [ ] 5.1 `npm run check` e `npm run test:e2e` verdi
- [ ] 5.2 Prova di Matteo su una copia del Libro Soci e delle risposte con dati finti: approvazione di due richieste di prova, numeri, formule copiate, data di tesseramento, backup nella cartella "Foglio soci"
- [ ] 5.3 Dopo la pubblicazione ("pubblica" di Matteo), primo socio vero controllato nel Libro Soci

## Workflow follow-up

- Archiviare la change con `/openspec-archive-change` dopo le prove 5.2 e 5.3.

## Permesso Drive (14 dicembre)

- [x] Ambito `drive` al posto di `drive.file`/`drive.readonly`; motivo di Google ed email dell'account di servizio negli errori
