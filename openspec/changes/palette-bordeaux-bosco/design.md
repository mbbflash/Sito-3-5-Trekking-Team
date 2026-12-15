## Context

Dalla mappa dei colori attuali (vedi proposal.md) e da tre proposte confrontate è stata scelta la strada
“bordeaux e verde bosco”. Oggi le variabili stanno in `stili-storici.css` (`:root`), sono
ripetute come `@theme` in `stili.css`, il tema scuro le ridefinisce in `tema-scuro.css`; il quiz ha un `@theme` suo;
email, pagina beta e canvas hanno colori scritti a mano in TypeScript.

## Goals / Non-Goals

**Goals:** una fonte per ogni colore; ruoli invece di valori; temi chiaro e scuro definiti insieme; un controllo
che impedisce di tornare indietro.

**Non-Goals:** ridisegnare componenti o pagine; cambiare il logo; cambiare il rosa del tema scuro (per ora resta
#E889A6).

## Decisions

### Valori della palette

| Ruolo | Variabile | Chiaro | Scuro |
|---|---|---|---|
| Marchio pieno | `--marchio` | #730b2d | #7d1535 |
| Marchio come testo/bordo | `--primario` | #730b2d | #e889a6 |
| Hover, link | `--primario2` | #8f1a3f | #f0a3ba |
| Tenue | `--tenue` | #f8edf1 | #3b2229 |
| Tenue forte (bordi rosati) | `--tenue-forte` | #f1dce4 | #4a2a33 |
| Profondo (ombre, velature) | `--profondo` | #3d0618 | #000000 |
| Testo su bordeaux | `--su-marchio` | #f3dde4 | #f3dde4 |
| Bosco | `--bosco` | #2f6b45 | #8fc4a0 |
| Bosco tenue | `--bosco-tenue` | #e6f0e9 | #1c2e22 |
| Sfondo | `--sfondo` | #ffffff | #1b1416 |
| Superficie | `--superficie` | #ffffff | #271d20 |
| Pietra | `--pietra` | #f3efed | #2c2225 |
| Bordo | `--bordo` | #e3dcdc | #463539 |
| Segnaposto | `--segnaposto` | #a99ca1 | #7d6d72 |
| Testo secondario | `--grigio` | #6b5f63 | #bfb0b5 |
| Testo | `--testo` | #33292c | #f1e7ea |
| Inchiostro (piè di pagina) | `--inchiostro` | #2b1d22 | #120d0f |
| Conferma | `--ok` / `--ok-bg` | #2f6b45 / #e6f0e9 | #8fc4a0 / #1c2e22 |
| Attenzione e sfide | `--attenzione` / `--attenzione-bg` | #8a5a00 / #fbf0d9 | #e8b86a / #3a2c14 |
| Errore | `--errore` / `--errore-bg` | #b42318 / #fdeceb | #ff8a80 / #3d1c1a |
| Info | `--info` / `--info-bg` | #1f5f7a / #e4f0f5 | #8cc3e0 / #16303c |
| Decorazioni | `--sole`, `--rosa-festa` | #f2b632, #f6a9c0 | uguali |
| Illustrazioni e avatar | `--ill-1`…`--ill-8` | bordeaux #730b2d, bosco #2f6b45, lago #1f5f7a, ocra #c98a1b, ruggine #b5472a, genziana #6e5a8a, pietra scura #4a4245, neve #e9e4e2 | uguali |
| Cielo del quiz | `--cielo`, `--cielo-chiaro` | #9fd0ee, #e8f4fb | uguali |

I vecchi nomi `--accento`, `--accento-bg`, `--lichene`, `--rosso` restano per un passaggio come alias dei nuovi
(`--attenzione`, `--ok`, `--errore`) e si tolgono alla fine della change, quando nessun file li usa più. `--bordo`
resta #e3dcdc e `DESIGN.md` viene corretto (oggi dice #e6dcdf). Ogni testo è stato verificato sopra 4,5:1.

### Una fonte, due forme
- `src/app/colori.css`: tutte le variabili, `:root` per il chiaro e `:root[data-tema='scuro']` per lo scuro. Lo
  importano sito, anteprima e quiz. `tema-scuro.css` tiene solo le regole, non più i valori.
- `src/shared/colori.ts`: gli stessi valori come costanti, per email, pagina beta, canvas (copertine, scudo, gioco),
  segnalibro AICS e avatar.
- Un test (`tests/unit/colori.test.ts`) legge i due file e controlla che coincidano, come fa già quello delle
  migrazioni; lo stesso test scorre `src/`, `index.html`, `quiz.html`, `anteprima.html` e il manifest e fallisce su
  ogni esadecimale o `rgb()` fuori dai due file e dalle eccezioni (`LogoGoogle.tsx`, pelli e capelli in
  `avatar.ts`). Le trasparenze si scrivono con `color-mix()` o `rgb(from var(--x) r g b / a)`.
- Alternativa scartata: generare il CSS dal TypeScript al build. Richiede un passo in più in Vite (zona sensibile)
  per un vantaggio che il test già dà.

### Tailwind
`@theme inline { --color-primario: var(--primario); ... }` nel sito e nel quiz, così le classi seguono il tema
scuro. Il quiz sostituisce `stone-*`, `slate-*`, `red-*` con le classi della palette (`bg-pietra`, `text-grigio`,
`text-errore`...).

### Avatar
Gli array di `avatar.ts` mantengono la stessa lunghezza e lo stesso ordine di significato, quindi gli indici salvati
restano validi; cambiano solo i valori, presi da `--ill-*`. Pelli e capelli restano come sono, con i grigi freddi dei
capelli (#94a3b8, #e2e8f0) portati a grigi caldi.

## Risks / Trade-offs

- [Cambio visivo su molte schermate in una volta] → si lavora per gruppi (base, stato, editor, quiz, email,
  canvas) con test end-to-end e anteprima a ogni gruppo; revisione Impeccable sulle schermate principali.
- [Conferme verdi vicino a “posti liberi” verdi] → è voluto: stesso significato, “va bene”.
- [Email in client che non leggono le variabili] → le email usano le costanti TypeScript, non le variabili CSS.
- Piano gratuito Cloudflare: nessun effetto.

## Migration Plan

Una PR per la change e una per il codice, o più PR per gruppi. Niente database. Ritorno indietro: revert della PR.
