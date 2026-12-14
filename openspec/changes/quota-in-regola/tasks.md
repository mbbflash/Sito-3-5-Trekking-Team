## 1. Criterio unico

- [x] 1.1 `inRegola()` in `src/shared/tessera.ts` con test unitari (scadenza futura, in scadenza, scaduta, senza scadenza con anno di quota, senza nulla)
- [x] 1.2 `/api/me` restituisce `scadenza` del socio collegato (letta in `conProfilo`), con test API

## 2. Area soci

- [x] 2.1 Bollino della testata e del menu profilo con `inRegola()`: "quota ✓", "quota in scadenza", "quota da rinnovare", `title` con la scadenza
- [x] 2.2 Server finto dell'anteprima allineato

## 3. Direttivo

- [x] 3.1 Conteggio "N in regola" dell'elenco soci con `inRegola()`
- [x] 3.2 Soci da invitare (`inviti.ts`) con la scadenza, con test API (tessera valida e anno vuoto: invitato; scaduta: no)
- [x] 3.3 Avviso "data di tesseramento non leggibile" nel riepilogo della sincronizzazione e nell'elenco soci

## 4. Sincronizzazione

- [x] 4.1 Anno di tesseramento da `dataFoglio()` (gg/mm/aa, numero data del foglio) e poi dall'anno a quattro cifre, con test

## 5. Verifica

- [x] 5.1 `npm run check` e `npm run test:e2e` verdi
- [x] 5.2 Revisione di design con Impeccable di testata area soci, menu profilo ed elenco soci a 390 e 1440 px, chiaro e scuro
- [x] 5.3 README e `docs/foglio-soci.md` allineati
- [ ] 5.4 Dopo la pubblicazione: il direttivo controlla un socio con data di tesseramento non leggibile e il nuovo numero di soci in regola
