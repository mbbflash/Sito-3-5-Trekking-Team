# Design

**Messaggio.** Si mostra il testo degli errori scritti da noi (`ErroreApi` e `Error`); quelli del browser hanno un altro nome, per esempio `TypeError`, e diventano il testo di riserva. Dove la schermata ne aveva uno suo resta, passato come secondo argomento.

**CSS.** Una proprietà si toglie solo se ogni suo selettore la ripete identica più sotto, nello stesso contesto e in un'altra regola. Controllo fatto confrontando gli stili calcolati di 13 pagine, a 390 e 1440 px, in chiaro e scuro; nessuna differenza.

Guide web moderne: `js`, `css`.
