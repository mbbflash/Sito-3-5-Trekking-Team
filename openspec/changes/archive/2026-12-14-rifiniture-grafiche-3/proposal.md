# Proposal

## Why

Il secondo audit grafico con Impeccable (14 dicembre 2026, voto 14/20) ha guardato le parti rimaste fuori dal primo:
area personale del socio, editor delle pagine e storico delle versioni. Matteo ha chiesto di applicare tutte le
proposte (5 P1, 6 P2, 2 P3). Sono rifiniture dentro le regole di `DESIGN.md`, senza cambi di comportamento del sito.

## What Changes

P1
- **1. Pulsanti a pillola ovunque.** La vecchia regola `button.btn, a.btn` di `stili-storici.css` (raggio 8 px) era più
  specifica di `.btn` a pillola e vinceva: ora ha anch'essa il raggio a pillola. Si vede in tutto il sito, anche nella
  home ("Diventa socio", "Tutte le uscite") e in "Entra". Nei moduli del profilo i pulsanti di invio diventano normali
  (44 px) invece che piccoli.
- **2. Finestre accessibili.** Il componente comune `Modale` prende il nome dal suo primo titolo, anche quando il
  contenuto arriva dopo (editor dell'avatar), porta il focus dentro la finestra e alla chiusura lo rimette sul pulsante
  che l'ha aperta.
- **3. Editor dell'avatar.** Le sezioni (Viso, Capelli...) sono una fila di schede sottolineate, diverse dalle scelte
  a pillola; Salva e Annulla stanno in una barra sempre visibile in fondo alla finestra.
- **4. Storico delle versioni.** Sulla versione già online il pulsante è spento e dice "È la versione online";
  l'etichetta della prima versione è "Online ora"; nel confronto le righe si chiamano "In questa versione" e
  "Online ora" (o "Nella bozza" per una pagina mai pubblicata), con la frase che spiega cosa succede ripristinando. Nel
  riepilogo prima di pubblicare le righe sono "Online ora" e "Dopo la pubblicazione".
- **5. Profilo su due colonne da computer** (da 900 px): a sinistra dati, avatar, uscite ed emergenza; a destra
  accesso, password e dati personali. Da telefono resta una colonna.

P2
- **6. Titoli coerenti.** "Cambia password" nel profilo ha la stessa misura delle altre schede; profilo e Le mie uscite
  hanno un titolo di secondo livello per i lettori di schermo, così i livelli non saltano.
- **7. Le mie uscite.** La tabella ha il titolo "Tutte le tue iscrizioni"; i numeri hanno sempre il punto delle
  migliaia ("3.500", come "1.000 m" dei traguardi).
- **8. Storico vuoto** con il messaggio al centro del pannello grande e due righe su come funziona.
- **9. Barra dell'editor da telefono** su due righe: lo stato del salvataggio sta sotto il titolo, lo Storico passa nel
  menu Altro; gli avvisi dicono "Scegli un blocco" invece di "Clicca".
- **10. Miniature in Pagine del sito**: la foto riempie tutto il riquadro.
- **11. Pannelli dell'editor con un nome**: "Aggiungi un blocco" e "Impostazioni del blocco".

P3
- **12.** Nell'editor dell'avatar la barba è "Corta", non "Corti".
- **13.** L'avviso dell'anteprima con dati finti resta leggibile nel tema scuro.

Nessun cambio a database, API, dipendenze o testi dell'associazione.

## Capabilities

### Modified Capabilities

- `interfaccia`: pulsanti a pillola, finestre con nome e focus, profilo a due colonne, storico senza equivoci.

Impatto: `src/app/stili-storici.css`, `src/app/stili.css`, `src/app/stili-editor.css`, `src/app/componenti/Pagina.tsx`,
`src/app/componenti/EditorAvatar.tsx`, `src/app/pagine/area/Area.tsx`, `Schede.tsx`, `Storico.tsx`, `Editor.tsx`,
`EditorPagina.tsx`, `src/app/pagine/area/editor/EditorBlocchi.tsx`, `storico.tsx`, `inline.tsx`, `src/shared/traguardi.ts`,
`tests/e2e/editor.spec.ts`.
