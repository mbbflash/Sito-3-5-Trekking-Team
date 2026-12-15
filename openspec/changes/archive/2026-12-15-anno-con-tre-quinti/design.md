## Context

`/api/mie` restituisce già tutte le iscrizioni del socio con `fatta` (regola delle uscite fatte del direttivo),
`km`, `dislivello`, `tipo`, `difficolta` e `titolo`; `calcolaStorico` (`src/shared/traguardi.ts`) calcola totali e
traguardi nel browser, anche dalla copia offline. I compagni di viaggio arrivano da `/api/mie/compagni`
(`compagniDi`, tabella `viaggi_auto`). Le copertine social (`src/app/componenti/copertine.ts`) disegnano su canvas
con caratteri e logo del sito.

## Decisions

1. **Periodo visibile**: dicembre mostra l'anno in corso, gennaio l'anno precedente; negli altri mesi la scheda non
   c'è. Così il riepilogo arriva quando ha senso e non occupa spazio il resto dell'anno. Funzione pura
   `annoDaMostrare(oggi)`.
2. **Calcolo nel browser** con `riepilogoAnno(iscrizioni, anno)` in `src/shared/anno.ts`, dalla stessa risposta di
   `/api/mie`: nessuna rotta nuova, funziona offline. Riusa `calcolaStorico` per i numeri.
3. **Traguardi dell'anno** = traguardi raggiunti con le uscite fatte fino al 31 dicembre di quell'anno e non ancora
   raggiunti con quelle fino al 31 dicembre dell'anno prima.
4. **"La vetta"**: il sito non conosce la quota delle cime, quindi si mostra l'escursione con più metri di salita
   (titolo, data e dislivello). A parità vince la più recente.
5. **Mese più attivo** = il mese con più eventi fatti; a parità il più recente. Si mostra solo se quel mese ha almeno
   2 eventi, altrimenti non dice nulla.
6. **Compagni dell'anno** dal server: `compagniDi(db, io, anno?)` filtra `e.data` sull'anno. Stesse regole di
   riservatezza (nome assente per chi non vuole comparire o non è attivo).
7. **Immagine**: storia 1080 × 1920, sfondo di montagne del sito (nessuna foto da scegliere, per non appesantire),
   nome del socio, anno, numeri principali, escursione con più salita e traguardi dell'anno. Niente compagni di
   viaggio: l'immagine è pensata per essere pubblicata e i nomi degli altri non devono finirci senza il loro consenso.

## Risks / Trade-offs

- Chi ha poche uscite vede una scheda piccola: va bene, si mostra solo con almeno un evento fatto.
- Il disegno dipende dal caricamento dei caratteri: come le copertine, si aspetta al massimo 3 secondi e poi si
  disegna con i caratteri di ripiego.
