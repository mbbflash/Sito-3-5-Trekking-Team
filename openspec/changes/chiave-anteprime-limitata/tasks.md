# Tasks

## 1. Workflow

- [x] 1.1 In `anteprima.yml` job `database` (solo fuori dalle PR, ambiente `anteprima`, chiave `CLOUDFLARE_API_TOKEN_D1`) e
      job `anteprima` che lo aspetta; niente cache. Verifica: test unitario che nessun job delle PR legge la chiave D1 e
      `aggiorna-skill-controlli.test.ts` verde
- [x] 1.2 `docs/contributi-e-segreti.md` con permessi, ordine dei passi, ambiente nuovo e chiavi da cambiare quando qualcuno
      lascia; README riletto. Verifica: nessun riferimento rimasto a una chiave delle anteprime con permesso D1
- [x] 1.3 `npm run check` verde

## 2. Chiavi nuove

- [x] 2.1 (persona) Due chiavi e ambiente `anteprima` creati, `CLOUDFLARE_API_TOKEN_ANTEPRIMA` sostituita
- [ ] 2.2 Anteprima di questa PR pubblicata con la chiave nuova, indirizzo che risponde
- [ ] 2.3 Dopo il merge: job `database` e pubblicazione di `main` verdi, anteprima della PR cancellata
- [ ] 2.4 (persona) Chiave vecchia revocata
