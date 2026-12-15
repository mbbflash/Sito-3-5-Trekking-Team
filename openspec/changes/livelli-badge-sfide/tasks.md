## 1. Dati e server

- [ ] 1.1 Migrazione (primo numero libero) e `schema.sql`: tabelle `badge_speciali` e `riconoscimenti` con vincoli e indici
- [ ] 1.2 `GET /api/gruppo` con totali dell'anno e dei mesi (anno in corso e precedente) e obiettivi, cache 10 minuti
- [ ] 1.3 `GET /api/mie/riconoscimenti` per il socio collegato
- [ ] 1.4 Rotte del direttivo per badge speciali, assegnazioni, rimozioni e obiettivi, con voci di registro senza motivo
- [ ] 1.5 Cancellazione dei dati del socio estesa a `riconoscimenti`; scarico "i miei dati" con le assegnazioni
- [ ] 1.6 Test API in `tests/api/` dagli scenari delle spec (gruppo senza nomi, motivo obbligatorio, badge doppio, CASCADE)

## 2. Calcolo condiviso

- [ ] 2.1 `src/shared/gioco.ts`: punti, livelli e stelle, badge a gradi con data di presa e quanto manca, badge a sorpresa
- [ ] 2.2 Sfide dell'anno, passaporto, badge del mese, contributo al gruppo, badge speciali e punti del direttivo
- [ ] 2.3 `tests/unit/gioco.test.ts` con gli scenari delle spec (267 punti Alpeggio, 1.520 due stelle, Habitué 27, nuovo anno)
- [ ] 2.4 Interruttori `gioco` e `gioco_home` in `src/shared/funzioni.ts`

## 3. Interfaccia del socio

- [ ] 3.1 Componente `Scudo` per badge, gradi, sfide dell'anno e badge speciali; regole in `DESIGN.md`
- [ ] 3.2 "I miei eventi": card Livello con profilo della montagna, Badge, Passaporto, Sfide dell'anno e degli anni passati; Traguardi solo a gioco spento
- [ ] 3.3 Finestra "Badge nuovo" con `localStorage`, Condividi come immagine
- [ ] 3.4 Bacheca: prossimo obiettivo e barra del gruppo; home pubblica: barra del gruppo
- [ ] 3.5 Pagina dell'evento: nota "Con questa arrivi a…"; "Il tuo anno": sfide completate e timbri
- [ ] 3.6 Server finto dell'anteprima con dati di esempio per gruppo e riconoscimenti

## 4. Interfaccia del direttivo

- [ ] 4.1 Card "Badge speciali" (crea, modifica, elimina con conferma) e "Obiettivi del gruppo"
- [ ] 4.2 Scheda del socio: assegna badge o punti con motivo, elenco e rimozione con conferma

## 5. Verifiche e consegna

- [ ] 5.1 Test e2e: collezione visibile, finestra badge nuovo, assegnazione dal direttivo vista dal socio
- [ ] 5.2 `npm run check`, revisione Impeccable (critique e audit a 390 e 1440 px, chiaro e scuro), P0 e P1 corretti
- [ ] 5.3 README e docs aggiornati
- [ ] 5.4 Dopo "pubblica": il direttivo imposta l'obiettivo 2027 e prova un'assegnazione; poi archiviare la change
