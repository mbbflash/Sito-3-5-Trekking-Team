## 1. Politica e punti di scrittura

- [x] 1.1 `src/app/fidato.ts` con la politica `tq`, `htmlFidato` (stesso oggetto per la stessa stringa) e `scriptFidato`
- [x] 1.2 `dangerouslySetInnerHTML`, `innerHTML` dell'anteprima, `DOMParser` del GPX, script di Turnstile e service
  worker attraverso la politica
- [x] 1.3 Zod in modalità `jitless`

## 2. Osservazione

- [x] 2.1 Intestazione `Content-Security-Policy-Report-Only: require-trusted-types-for 'script'` sulle pagine del sito
- [x] 2.2 Violazioni nel registro degli errori da `securitypolicyviolation`, senza il testo
- [x] 2.3 `AGENTS.md` e `docs/architettura.md` aggiornati

## 3. Verifica

- [x] 3.1 Test unitari di `fidato.ts`, test API dell'intestazione, giro di tutte le schermate dell'anteprima con
  l'intestazione: nessuna violazione
- [x] 3.2 `npm run check`, test e2e, revisione Impeccable (aspetto invariato a 390 e 1440 px, chiaro e scuro)

## 4. Dopo la pubblicazione

- [ ] 4.1 Qualche settimana di osservazione del registro degli errori; se a zero, change per il blocco vero
