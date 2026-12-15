## 1. Codice

- [x] 1.1 `shared/nota-evento.ts` con `notaEvento`, ri-esportata da `gioco.ts`; `Uscita.tsx` la importa da lì
- [x] 1.2 Blocco Traccia GPX con `lazy` e `Suspense` in `Blocchi.tsx`
- [x] 1.3 Escursionista con `lazy` in `AvatarSocio.tsx`, iniziali nell'attesa
- [x] 1.4 `stili-editor.css` importato da `Area.tsx` e tolto da `stili.css`
- [x] 1.5 Privacy e Statuto in `pagine/Legali.tsx`, rotte con `lazy`
- [x] 1.6 Limite di `scripts/peso-bundle.mjs` a 170 KB

## 2. Verifica

- [x] 2.1 `npm run build` e `npm run bundle:check` sotto 165 KB
- [x] 2.2 `npm run check` e `npm run test:e2e`
- [x] 2.3 Revisione Impeccable su home, pagina evento, area soci con avatar, editor, privacy (390 e 1440 px, chiaro e scuro)
- [x] 2.4 README e `docs/` aggiornati se citano il limite di 200 KB
