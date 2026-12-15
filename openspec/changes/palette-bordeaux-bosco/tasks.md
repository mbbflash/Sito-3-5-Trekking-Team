## 1. Fonte unica dei colori

- [x] 1.1 Creare `src/app/colori.css` con tutti i ruoli di design.md nei due temi e importarlo da sito, anteprima e quiz; verifica: `npm run build` e `npm run build:anteprima` passano
- [x] 1.2 Creare `src/shared/colori.ts` con gli stessi valori; verifica: `tests/unit/colori.test.ts` controlla che CSS e TS coincidano
- [x] 1.3 Togliere i valori da `stili-storici.css`, `stili.css` (`@theme inline` che punta alle variabili) e `tema-scuro.css`; `--lichene` e `--rosso` diventano `--ok` ed `--errore`, `--accento` vale `--attenzione`; verifica: test end-to-end verdi in CI

## 2. Sito, area soci e direttivo

- [x] 2.1 Sostituire i bordeaux scritti a mano (testata, gioco, gradimento, traguardi, salta al contenuto, scudo) con `--marchio`/`--primario`; verifica: nessun `#730b2d` fuori dalla palette
- [x] 2.2 Portare messaggi, riquadri info/attenzione/consiglio, etichette di stato e barre di avviso su `--ok`, `--attenzione`, `--errore`, `--info`; verifica: messaggio di conferma verde in anteprima, chiaro e scuro
- [x] 2.3 Portare ombre, velature, piè di pagina e testo su bordeaux su `--profondo`, `--inchiostro`, `--su-marchio`; verifica a vista in anteprima
- [x] 2.4 Portare editor delle pagine (`stili-editor.css`, `inline.tsx`) e fogli delle stagioni sulla palette; verifica: editor e decorazioni in anteprima

## 3. Quiz e avatar

- [x] 3.1 `quiz.css` con `@theme inline` dalla palette; sostituire classi `stone`, `slate`, `red` e i colori in `Mondo.tsx`, `Testa.tsx`, `Escursionista.tsx`, `Accesso.tsx`, `admin/Admin.tsx`; verifica: toast admin verde e rosso con i colori di stato
- [x] 3.2 `avatar.ts`: vestiti, cappelli, zaini e sfondi da `--ill-*`, stesse lunghezze degli array; verifica: test che un avatar salvato si carichi uguale

## 4. Email, pagina beta e immagini generate

- [x] 4.1 `email.ts`, `email-layout.ts`, `errori.ts`, `pagina-beta.ts` con le costanti di `colori.ts`; verifica: test delle email esistenti verdi e un'email di prova a vista
- [x] 4.2 `copertine.ts`, `copertina-anno.ts`, `Gioco.tsx`, `Scudo.tsx`, `segnalibro.ts` con le costanti; verifica: copertina e scudo generati in anteprima

## 5. Controllo e documenti

- [x] 5.1 Nel test dei colori, controllo che fallisce su esadecimali e `rgb()` fuori dalla palette e dalle eccezioni; verifica: `npm run check` verde, e rosso con un colore finto aggiunto
- [x] 5.2 Nessun uso rimasto di `--lichene`, `--rosso`, `--sp-riflesso`; verifica: `grep` senza risultati e `npm run check` verde
- [x] 5.3 Aggiornare `DESIGN.md` (sezione Colore, tema scuro, quiz) e `README.md` se cita i colori; verifica: rilettura
- [x] 5.4 Revisione Impeccable (`critique` e `audit`) su home, uscita, area soci, direttivo, editor e quiz a 390 e 1440 px in chiaro e scuro, P0 e P1 corretti; esito nel template della PR
