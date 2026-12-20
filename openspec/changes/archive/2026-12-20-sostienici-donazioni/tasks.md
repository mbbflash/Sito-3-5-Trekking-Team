# Tasks

## 1. Dati condivisi

- [x] 1.1 Interruttore `donazioni` (predefinito spento) in `src/shared/funzioni.ts`
- [x] 1.2 Blocco `donazione` (causale 120, nota 300; nessun IBAN) in `src/shared/blocchi.ts`
- [x] 1.3 Pagina di base `sostienici` con titolo e contenuto di partenza in `src/shared/pagine-predefinite.ts`

## 2. Server

- [x] 2.1 `/api/pagine/sostienici` 404 con l'interruttore spento (Worker e `src/app/anteprima/server.ts`)
- [x] 2.2 Meta della pagina e mappa del sito rispettano l'interruttore

## 3. Interfaccia

- [x] 3.1 Vista del blocco `donazione` con intestatario, IBAN a gruppi e due pulsanti Copia
- [x] 3.2 Pulsante `Copia` secondo la guida copy-button (stato annunciato, errore, ritorno dopo 2 s)
- [x] 3.3 Campi del blocco nell'editor delle pagine
- [x] 3.4 Link "Sostienici" nel piè di pagina con l'interruttore acceso
- [x] 3.5 Invito "Sostieni l'associazione" in fondo alla pagina Associazione con l'interruttore acceso

## 4. Verifica e documenti

- [x] 4.1 Test API: pagina 404 da spenta, visibile da accesa, campo `iban` scartato
- [x] 4.2 Test e2e: pagina e link nel piè di pagina con l'interruttore acceso; rotta nel giro di `impaginazione.spec.ts` se serve
- [x] 4.3 README e docs aggiornati (pagina Sostienici, interruttore)
- [x] 4.4 Revisione Impeccable a 390 e 1440 px, chiaro e scuro; `npm run check` e `npm run test:e2e`
