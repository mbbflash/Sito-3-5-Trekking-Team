# Design

## Famiglie

| Famiglia | Classe | Colori |
|---|---|---|
| Dato | `tag dato` (alias `grigio`) | trasparente, filo interno 1 px `--bordo`, testo `--grigio`, peso 500 |
| Informazione | `tag` | `--tenue` / `--primario` (come oggi) |
| Attenzione | `tag attenzione` (alias `terra`, `giallo`, `stato-in_scadenza`) | `--accento-bg` / `--accento` |
| Positivo | `tag ok` (alias `verde`, `stato-attiva`) | `--lichene-bg` / `--lichene` |
| Errore | `tag errore` (alias `rosso`, `stato-scaduta`, `stato-uscita`) | `--rosso-bg` / `--rosso` |

Il filo della famiglia dato è un `box-shadow` interno, così l'etichetta resta alta come le altre.
Le definizioni stanno tutte in `stili-storici.css`; quelle sparse in `stili.css` e `stili-editor.css` si tolgono.
`stili-editor.css` si carica solo nell'area, quindi le etichette verde, giallo e grigio dell'area restano uguali.

## Contrasti (testo su fondo)

- Chiaro: lichene #5e6b4f su #e8eee3 4,8:1; rosso #b3261e su #fbe9e7 5,6:1; ocra 6,1:1; grigio su bianco 5,7:1.
- Scuro: lichene #a9b896 su #26301f 6,9:1; rosso #ff8a80 su #3d1c1a 6,6:1.

## Scelte

- "Bozza" del direttivo passa da ocra a grigio come nell'editor delle pagine: non è un avviso.
- "disdetto" e "assente" nella finestra Iscritti e "disdetta" nello storico sono dati, non errori; "il direttivo ha
  segnato la tua iscrizione come disdetta" è errore perché il socio deve accorgersene.
- "offerta" delle convenzioni ed "evento" non sono avvisi: informazione.
- I colori Tailwind in `@theme` non generano classi usate da nessun componente (verificato con grep su `text-`,
  `bg-`, `border-` e simili): si tolgono e restano caratteri e raggi.
