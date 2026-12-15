## Context

Misura con sourcemap del build di main 712c285: nel chunk iniziale c'erano `shared/gioco.ts` (10,6 KB non compressi),
`Traccia.tsx` e `shared/traccia.ts` (4,5 KB), `quiz/Escursionista.tsx`, `quiz/Testa.tsx` e `shared/quiz/avatar.ts`
(13 KB, portati da `MenuUtente` tramite `AvatarSocio`), `dati.ts` (13 KB, solo per Privacy e Statuto) e
`stili-editor.css` (circa 4 KB gzip) dentro `stili.css`.

## Goals / Non-Goals

**Goals:** primo caricamento sotto 165 KB gzip e limite del controllo a 170 KB.

**Non-Goals:** dividere `Schede.tsx` o i file grandi del direttivo (proposta a parte, da fare quando non ci sono PR
aperte); toccare `vite.config.ts` o la divisione automatica dei chunk.

## Decisions

- **`notaEvento` in un file a parte**, ri-esportata da `gioco.ts` così test e area soci non cambiano.
- **`React.lazy` per Traccia ed Escursionista**, con `Suspense`: per la traccia niente segnaposto (è in fondo alla
  pagina), per l'avatar le iniziali, che sono già il disegno usato da chi non ha avatar.
- **`stili-editor.css` importato da `Area.tsx`**: tutte le pagine che usano quei selettori (editor, Pagine del sito,
  Funzioni del sito, foto non usate, interruttore quiz, `.tag.verde/giallo/grigio/rosso`) stanno sotto `/area`, il
  cui layout è già scaricato a parte. Il foglio viene ancora dopo `stili-storici.css` e `tema-scuro.css`, quindi
  l'ordine delle regole non cambia.
- **Privacy e Statuto in `pagine/Legali.tsx`** con `lazy` nelle rotte, come Disdici e Primo accesso.

## Risks / Trade-offs

- Avatar: alla prima apertura del menu utente si vedono per un attimo le iniziali → accettato, è lo stesso aspetto
  di chi non ha avatar e succede una volta sola (poi il file è nella cache).
- Un selettore di `stili-editor.css` usato fuori dall'area sparirebbe dalle pagine pubbliche → controllato a mano
  (sono tutti con prefisso `ed-`, `ve-`, `mini-`, `guida-`, `pagine-`, `funzioni-`, `foto-non-usate` o regole `.tag`
  usate solo nell'area) e con i test e2e.
