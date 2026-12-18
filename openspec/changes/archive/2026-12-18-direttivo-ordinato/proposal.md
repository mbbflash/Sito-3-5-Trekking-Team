# Proposal

## Why

Il terzo check grafico con Impeccable (17 e 18 dicembre 2026) ha trovato nell'area direttivo: i ruoli Socio,
Direttivo e Volontario attaccati uno all'altro e salvati al primo tocco, anche quando danno o tolgono l'accesso al
direttivo (P1); le funzioni del sito sono trenta interruttori in fila (P1); il titolo dei soci dice "6 attivi" e il
contatore sotto "7 Soci attivi"; 14 esiti ed errori arrivano con `alert()` del browser; l'icona del direttivo sembra un
sole; i gruppi del direttivo da computer sono una barra larga quanto la pagina, spinta a destra, e il contenuto tocca
le schede; "Possibili doppioni" è una scheda con l'ombra dentro un'altra scheda; avvisi e documenti si eliminano con
una ✕ sola; i campi Tessera e Quota dell'elenco soci non hanno etichetta visibile; il comando "Diventata un evento"
è scritto come lo stato. Matteo ha chiesto di applicare tutte le correzioni del check (pacchetto E di sette).

## What Changes

- **Ruoli**: uno per riga e distanziati; dare o togliere il ruolo Direttivo e togliere Socio chiedono conferma con la
  finestra del sito, che dice cosa cambia per la persona. Volontario resta immediato. Solo interfaccia: permessi e API
  non cambiano.
- **Funzioni del sito** in cinque gruppi che si aprono (Pagine pubbliche ed eventi, Area soci, Quote e pagamenti,
  Email ai soci, Strumenti del direttivo), ognuno con quante funzioni sono accese; il gruppo di ogni funzione sta in
  `src/shared/funzioni.ts` e il controllo dei tipi obbliga a darlo alle funzioni nuove.
- **Avvisi nella pagina**: `avvisa()` prende il posto di tutti gli `alert()`; l'avviso resta in basso finché non si
  chiude.
- **Numeri**: il primo contatore dei soci diventa "Tutti" e conta le righe che mostra, così non contraddice il titolo.
- **Navigazione**: icona del direttivo a ruota dentata; gruppi del direttivo da computer in una barra di 36rem a
  sinistra; 24 px fra schede e contenuto.
- **Pulizie**: "Possibili doppioni" come riquadro con la freccina; "Elimina" scritto sui pulsanti di avvisi e
  documenti; etichette visibili sopra Tessera e Quota (anno); il comando delle idee diventa "Segna come realizzata".
- `DESIGN.md`: avvisi e regole del direttivo.

## Impact

- Codice: nuovo `componenti/Avvisi.tsx` montato in `main.tsx`; `Direttivo.tsx`, `SociDirettivo.tsx`,
  `FunzioniSito.tsx`, `shared/funzioni.ts`, `componenti/icone-svg.ts`, gli otto file con `alert()`.
- CSS: `stili.css`. Test e2e aggiornati dove leggevano l'`alert()` o aprivano le funzioni.
- Nessuna API, dato o permesso cambia.
