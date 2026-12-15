## Why

Tre lavori di manutenzione che non si vedono ma rendono il sito più leggero e il lavoro in parallelo più sicuro
(proposta 22 del documento delle proposte, scelta dal direttivo):

- il server finto dell'anteprima va aggiornato a mano a ogni API nuova e ce ne si accorge solo quando una schermata
  dell'anteprima si rompe;
- le foto caricate nelle pagine e poi tolte restano per sempre su R2 (punti aperti);
- ogni foto passa dal Worker e da R2 a ogni visita, anche se non cambia mai.

## What Changes

- **Test** che confronta le API del Worker con quelle del server finto dell'anteprima e fallisce, con l'elenco, se
  una manca (il quiz della serata è escluso: ha pagine sue).
- **Foto non usate**: nella scheda "Pagine del sito" del direttivo un riquadro con le foto caricate da più di 7 giorni
  che nessuna pagina, uscita, versione salvata o impostazione usa più, con anteprima, peso e data, e "Elimina" (una o
  tutte) dopo una conferma. Nessuna pulizia automatica. Ogni eliminazione lascia una voce nel registro.
- **Cache delle foto**: `GET /foto/<nome>` risponde dalla cache di Cloudflare del Worker quando può, e mette la foto in
  cache alla prima lettura; eliminando una foto la si toglie anche dalla cache.
- Interruttore "Foto non usate" nelle funzioni del sito (acceso di partenza).

La divisione dei file più grandi (`Direttivo.tsx`, `NuovaUscita.tsx`, `EditorBlocchi.tsx`) è rimandata a quando i
lavori in parallelo sull'area del direttivo saranno uniti, per non creare conflitti.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `anteprima`: server finto allineato alle API del Worker, controllato da un test.
- `pagine-uscite`: foto servite dalla cache; elenco ed eliminazione delle foto non usate.

## Impact

- Test: `tests/unit/anteprima-rotte.test.ts`; `rispondi` esportata da `src/app/anteprima/server.ts`.
- Worker: `src/worker/foto.ts` (foto usate, elenco, eliminazione, cache), rotte `GET /api/admin/foto-non-usate` e
  `DELETE /api/admin/foto/:nome`, `GET /foto/:nome` con la Cache API; azione `foto` del registro.
- Frontend: riquadro in Pagine del sito; server finto; etichetta del registro.
- Nessun cambio a schema del database, login, permessi, workflow o configurazione Cloudflare. Piano gratuito: la
  cache riduce le letture R2; l'elenco usa poche operazioni di classe A (list) solo quando il direttivo apre il
  riquadro.
