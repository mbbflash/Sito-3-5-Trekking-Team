# Tasks

## 1. Codice

- [x] 1.1 `src/worker/mcp/oauth.ts`: interruttore controllato all'inizio di `validateToken`, con 403 `access_denied`; tolto da `controllaCollegamento`
- [x] 1.2 Test in `tests/api/connettore.test.ts` per i tre scenari

## 2. Documenti e controlli

- [x] 2.1 `docs/connettore-mcp.md`: cosa riceve l'assistente a funzione spenta; README riletto
- [x] 2.2 `npm run check` e revisione di sicurezza della modifica

## 3. Dopo la pubblicazione

- [ ] 3.1 Controllare nei log che a funzione spenta un assistente collegato riceva 403 e non chieda token nuovi
