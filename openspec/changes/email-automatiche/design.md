# Design

- `NOME_MITTENTE` diventa `3/5 Trekking Team` ed è usato anche nei testi e nella firma delle email. Nell'intestazione
  `From` il nome resta senza codifica: `/` è un carattere ammesso in un nome visibile (atext di RFC 5322).
- `conNotaAutomatica` aggiunge la nota a ogni messaggio in `inviaEmail`: nel testo dopo una riga `--`, nell'HTML come
  ultimo paragrafo del riquadro, piccolo e grigio con un filo sopra, come le altre note a piè di email.
- Reply-To invariato (vedi proposta). Si potrà togliere in futuro con una change, se l'associazione preferisce che le
  risposte vadano perse.
