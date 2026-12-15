## Context

Il calendario pubblico è su `/uscite` e `/uscite/<id>`, servito dal frontend React; il Worker restituisce
`index.html` per ogni percorso del frontend. La change dominio-principale aggiunge rimandi dei vecchi indirizzi di
Google Sites verso `/uscite`. Nel codice e nel database l'oggetto si chiama già `eventi` (tabella, API
`/api/eventi`), mentre l'interfaccia dice "uscite".

## Goals / Non-Goals

**Goals:** nome "Eventi" in tutto ciò che vede un visitatore o un socio; indirizzo `/eventi`; nessun link vecchio
rotto.

**Non-Goals:** rinominare il pannello del direttivo, le API, i file o le tabelle; cambiare gli indirizzi dell'area
soci; riscrivere i testi delle pagine già salvate nell'editor (le cambia il direttivo, se vuole).

## Decisions

- **Rimando lato server con 301.** Il Worker risponde a `GET`/`HEAD` su `/uscite` e `/uscite/...` con un 301 verso
  lo stesso percorso con `/eventi` al posto di `/uscite`, query compresa. Un rimando nel solo frontend non
  servirebbe ai motori di ricerca e alle anteprime dei link. Il frontend tiene comunque le rotte `/uscite` come
  `Navigate` verso `/eventi`, per i link interni salvati nell'app installata e nell'anteprima con dati finti, che
  non passa dal Worker.
- **Area soci: solo i nomi.** `/area/uscite?iscrivi=ID` è nelle email e nelle copertine; cambiarlo non porta niente
  a chi legge e richiederebbe altri rimandi.
- **Pannello del direttivo invariato.** Lì "uscita" è il termine di lavoro (Nuova uscita, iscritti, auto) e cambiarlo
  toccherebbe molte schermate e test senza beneficio per il pubblico.
- **Singolare.** Dove il testo parla di un solo evento in una frase rivolta al pubblico (pulsanti, messaggi della
  pagina) si usa "evento"; le parti tecniche delle escursioni (percorso, ritrovo, difficoltà) restano come sono.

## Risks / Trade-offs

- Una pagina dell'editor già salvata con indirizzo `eventi` verrebbe coperta dal calendario → rischio basso: il
  nome diventa riservato e l'editor non ne permette di nuove.
- I testi delle pagine modificabili già salvate (home, FAQ) possono dire ancora "uscite" → si avvisa il direttivo,
  che li cambia dall'editor.
