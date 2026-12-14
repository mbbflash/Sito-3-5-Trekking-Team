## 1. Worker

- [x] 1.1 `src/worker/meta-pagine.ts`: metadati per indirizzo (titolo, descrizione, foto, canonico, noindex, stato) e riscrittura di `index.html` con HTMLRewriter
- [x] 1.2 Dati strutturati `Event` per le pagine degli eventi e `SportsOrganization` per la home
- [x] 1.3 `paginaApp` usa i metadati, risponde 404 agli indirizzi che non esistono e torna alla pagina semplice se il database non risponde
- [x] 1.4 `/sitemap.xml` (`src/worker/sitemap.ts`) e riga `Sitemap:` in `public/robots.txt`

## 2. Frontend

- [x] 2.1 Hook `useTitolo` e titolo della scheda in tutte le pagine pubbliche, area soci e primo accesso
- [x] 2.2 Link "Vai al contenuto" e focus sul contenuto dopo un cambio di pagina

## 3. Test e documentazione

- [x] 3.1 `tests/api/meta-pagine.test.ts` dagli scenari delle spec
- [x] 3.2 e2e per titolo della scheda e salto al contenuto
- [x] 3.3 Revisione di design con Impeccable (390 e 1440 px, chiaro e scuro)
- [x] 3.4 README e LEGGIMI (Google Search Console)
