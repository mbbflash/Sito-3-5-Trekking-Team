## 1. Codice

- [x] 1.1 Copie WebP di home, associazione e ultima in `public/img/`
- [x] 1.2 `FOTO_WEBP` e `versioneLeggera` in `img.ts`, usate da `img()` e `immagine()`; inquadratura valida anche per il WebP
- [x] 1.3 Caricamento foto in WebP con ripiego sul JPEG in `editor-util.ts`
- [x] 1.4 `cache-control: public, max-age=300` su `GET /api/archivio`

## 2. Verifica

- [x] 2.1 Test: `tests/unit/img.test.ts`, intestazione dell'archivio in `tests/api/pubbliche.test.ts`
- [x] 2.2 `npm run check` e `npm run test:e2e`
- [x] 2.3 Revisione Impeccable su home, associazione e pagine con le foto (390 e 1440 px, chiaro e scuro)
