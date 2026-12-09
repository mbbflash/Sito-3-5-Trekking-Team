## Context

Le foto grandi del vecchio Google Sites sono immagini di sfondo delle sezioni, non tag `<img>`: il primo download le
aveva perse. Sono state scaricate a parte (branch `claude/foto-vecchio-sito`, `import/vecchio-sito/sfondi/`):
cinque foto diverse a 2400 px. `home-page-01` e `associazione-01` sono già usate come `home.jpg` e
`associazione.jpg` (task 4.1 di `import-vecchio-sito`). Restano `home-page-02` (valle verde), `home-page-03`
(gruppo sul pianoro) e `home-page-04` (crinale con la parete di roccia).

DESIGN.md chiede foto reali del gruppo, orizzontali, e una sola velatura scura per leggere il testo.

## Goals / Non-Goals

**Goals:** stesso colpo d'occhio del vecchio sito, pagine che restano veloci da telefono, nessun errore se una foto manca.

**Non-Goals:** foto modificabili dal pannello del direttivo (si cambiano con una PR, come oggi); effetti parallasse o
caroselli; foto nell'area soci.

## Decisions

- **File statici in `public/img/`**, non R2: sono poche, cambiano di rado e così passano dalla cache del service
  worker già esistente (`copiaPoiAggiorna` su `/img/`).
- **Nomi**: `fascia-valle.jpg`, `fascia-pianoro.jpg`, `fascia-crinale.jpg` e versioni `-800.jpg`; le intestazioni
  delle pagine riusano queste e `associazione.jpg` (Uscite il crinale, Convenzioni il pianoro, FAQ la valle,
  Contatti `associazione.jpg`), così il peso totale resta basso.
- **Fascia** (`<Fascia foto="..." />` in React, funzione `fascia()` nel sito storico): `<img>` con `srcset`,
  `sizes="100vw"`, `object-fit: cover`, altezza `clamp(220px, 45vh, 480px)`, `alt=""` perché decorativa,
  `loading="lazy"` e `decoding="async"`. Senza testo sopra, quindi niente velatura.
- **Intestazione delle altre pagine**: il componente `Hero` già esistente con la classe `hero-corto` e la prop `foto`;
  la grafica di riserva e la velatura sono già gestite lì.
- **Posizione in home**: una fascia dopo i tre punti di presentazione, una prima di "Ultima escursione".

## Risks / Trade-offs

- [Peso della pagina su rete lenta] → versioni a 800 px per i telefoni e caricamento differito delle fasce.
- [Due frontend da tenere allineati] → la stessa modifica va in `src/pagina.html`, `anteprima/index.html` e React;
  i test e2e controllano che le fasce ci siano in entrambi.
- [Foto con persone riconoscibili] → sono quelle già pubblicate dall'associazione; se qualcuno chiede di toglierne
  una basta sostituire il file.
