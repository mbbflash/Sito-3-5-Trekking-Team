# Design

## Rete assente

`ERRORI_IGNORATI` in `src/shared/errori.ts` elenca già i messaggi di rete del browser. Si aggiunge il testo esatto di
`SERVE_RETE` (`src/app/api.ts`). L'elenco vale nel browser e nel Worker, quindi copre anche chi ha ancora in cache una
versione vecchia del sito. Un test confronta l'elenco con `SERVE_RETE`, così i due testi non si separano.

Il confronto è sul messaggio intero: un errore che contiene quella frase insieme ad altro si registra ancora.

Prove senza rete, con rete lenta e con rete che cade (da visitatore e da socio entrato) non hanno riprodotto la promessa
rifiutata senza gestione che ha mandato la segnalazione. Il filtro vale qualunque sia la chiamata di partenza.

## Spiegazione nelle email

`spiegaErrore` confronta il messaggio con un elenco di forme note dei motori dei browser e restituisce una frase scritta da
noi. Il testo ricevuto serve solo per la scelta e non viene mai copiato nell'email, nemmeno in parte.

Alternative scartate:
- **testo ripulito nell'email**: togliere link e numeri non basta, resta una frase qualunque scritta da un estraneo in
  un'email che il direttivo considera del sito;
- **pagina del pannello con il testo**: utile, ma è una funzione nuova; il testo completo si legge già in `errori_sito`.

## Guide

Skill Cloudflare `workers-best-practices` (elenco Anti-Patterns). Guide web moderne: nessuna pertinente, cambia solo un
elenco di testi condiviso con il browser.
