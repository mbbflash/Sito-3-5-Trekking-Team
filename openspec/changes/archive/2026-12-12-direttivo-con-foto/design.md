# Design

- `DIRETTIVO` diventa un array di oggetti `{ nome, ruolo, foto? }`, dove `foto` è un percorso sotto `/img/direttivo/`.
  È più leggibile della tupla quando i campi sono tre.
- Foto: JPG 240×240 (circa 10 KB ciascuna), mostrate a 64 px in un cerchio, `loading="lazy"`, `alt` col nome.
- Riserva: se `foto` manca, o l'immagine dà errore (`onError`), si mostrano le iniziali come oggi. Così un cambio
  futuro del direttivo funziona anche prima di avere la foto.
- Le foto restano file statici serviti dagli asset del Worker: niente R2, niente gestione dal pannello. Per cambiare
  il direttivo si aggiorna `dati.ts`, si aggiunge il file e si ripubblica, come già previsto dalla spec.
