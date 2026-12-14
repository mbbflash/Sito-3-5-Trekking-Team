# Tasks

## 1. Codice

- [x] 1.1 `src/worker/lib/dominio.ts`: rimando di `www.` e `beta.` al dominio principale (301/308, cache un giorno), service worker di chiusura su `beta.`/sw.js, rimandi dei vecchi indirizzi di Google Sites
- [x] 1.2 `src/worker/index.ts`: middleware del dominio prima di quiz e avviso
- [x] 1.3 `src/shared/pagine-predefinite.ts`: vecchi indirizzi di Google Sites riservati
- [x] 1.4 `public/robots.txt`
- [x] 1.5 `wrangler.jsonc`: custom domain `trequintitrekking.it` e `www.trequintitrekking.it`

## 2. Test

- [x] 2.1 `tests/api/dominio.test.ts` dagli scenari delle spec (rimandi, metodi, host esclusi, sw.js, vecchi indirizzi, robots.txt)
- [x] 2.2 `tests/api/pagine-sito.test.ts`: indirizzo `home-page` rifiutato

## 3. Documentazione

- [x] 3.1 `LEGGIMI.md`: sezione "Dominio trequintitrekking.it" con i passi a mano nell'ordine giusto e il ritorno indietro
- [x] 3.2 `README.md`, `docs/contributi-e-segreti.md`, `docs/punti-aperti.md`
- [x] 3.3 Testi di `.github/workflows/produzione.yml` e `importa-vecchio-sito.yml` (solo descrizioni)

## 4. Passaggio (dopo il merge, con Matteo)

- [x] 4.1 Matteo: CNAME `old`, dominio personalizzato `old.` in Google Sites, URI OAuth del dominio principale
- [x] 4.2 Matteo: avviso OFF nel foglio soci, cancella CNAME `*` e `ftp`, CNAME www e A della radice, poi "pubblica"
- [x] 4.3 Matteo: toglie `www.` dai domini del Google Sites; prove su dominio, www, beta, login Google, old
- [x] 4.4 Archiviare la change
