## 1. Correzione

- [x] 1.1 `paginaDellApp(href)` in `BlocchiSito.tsx`: i link verso `/api/`, `/foto/`, `/quiz` e i file non passano dal router
- [x] 1.2 Service worker: la regola delle API non prende le navigazioni

## 2. Verifica

- [x] 2.1 Test e2e: "Compila con Google" nel modulo di adesione arriva a `/api/auth/google?scopo=adesione`; un link di
      testo verso una pagina resta dentro l'app
- [x] 2.2 Revisione Impeccable (critique + audit) della pagina Associazione a 390 e 1440 px, chiaro e scuro
- [x] 2.3 README e docs: controllare se descrivono i link delle pagine (nessun aggiornamento atteso)
- [x] 2.4 `npm run check`, PR e merge
