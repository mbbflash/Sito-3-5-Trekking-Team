## Why

Il gruppo non organizza solo escursioni: ci sono anche cene e altri momenti insieme. La voce "Uscite" del menu fa
pensare solo al trekking; "Eventi" è più generica e va bene per tutto quello che si mette in calendario.

## What Changes

- Nel sito pubblico la voce di menu, la pagina del calendario, la home e la pagina di ogni evento dicono "Eventi"
  invece di "Uscite" (per esempio "I nostri eventi", "Prossimi eventi", "Tutti gli eventi").
- Il calendario passa all'indirizzo `/eventi` e la pagina di un evento a `/eventi/<id>`. I vecchi indirizzi
  `/uscite`, `/uscite/<id>` (con le loro viste `?vista=`) rimandano con un 301 ai nuovi, così i link già girati su
  Telegram, social e Google Sites continuano a funzionare.
- Nell'area soci le schede "Uscite" e "Le mie uscite" diventano "Eventi" e "I miei eventi". Gli indirizzi dell'area
  (`/area/uscite`, `/area/mie`) restano uguali, perché sono già nei link delle email.
- `eventi` diventa un indirizzo riservato: le pagine nuove dell'editor non possono usarlo.
- I testi predefiniti delle pagine modificabili (home, FAQ) puntano a `/eventi`; le pagine già salvate dal
  direttivo restano come sono e i loro link a `/uscite` funzionano grazie al rimando.
- Restano "uscite": il pannello del direttivo (Gestione uscite, Nuova uscita), il codice, le API e il database.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `sito-pubblico`: indirizzi `/eventi`, rimando da `/uscite`, nomi nel menu e nella pagina del calendario.
- `area-soci`: nomi delle schede Eventi e I miei eventi.
- `iscrizioni-uscite`: il riepilogo del socio si chiama "I miei eventi".

## Impact

- Frontend: `src/app/main.tsx`, `componenti/Layout.tsx`, `pagine/Uscite.tsx`, `pagine/Uscita.tsx`,
  `componenti/Uscite.tsx`, `componenti/BlocchiSito.tsx`, `componenti/CopertineSocial.tsx`, `pagine/area/Area.tsx`,
  `pagine/area/Schede.tsx`, anteprima dell'editor, testi della privacy che citano "Le mie uscite".
- Worker: rimando 301 da `/uscite` a `/eventi` in `src/worker/index.ts`; i rimandi dei vecchi indirizzi di Google
  Sites (change dominio-principale) puntano direttamente a `/eventi`.
- `src/shared/pagine-predefinite.ts`: testi predefiniti e indirizzo riservato `eventi`.
- Test API ed e2e che aprono `/uscite`. Nessun cambio a schema, login, permessi, workflow o configurazione Cloudflare.
