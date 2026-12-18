# Design

- `--bordo-campo` #9c8a90 sul bianco 3,3:1, sul pietra 2,9:1 non serve (i campi hanno sempre fondo bianco o
  `--superficie`); nel tema scuro #7d6a70 su `--superficie` #271d20 3,3:1.
- Le regole generali usano `:where()` per restare alla specificità di un semplice `input`: vincono le regole dei
  componenti che nascondono o ridisegnano le caselle (voti del gradimento, interruttori sì/no).
- Il pulsante piccolo diventa `inline-flex` per centrare testo e icona quando cresce a 44 px; col mouse resta 36 px
  per non gonfiare tabelle e barre del direttivo.
- La freccina delle righe che si aprono è la stessa delle Impostazioni (bordi di un quadrato ruotato), così non serve
  un'icona nuova; con "riduci movimento" non anima.
