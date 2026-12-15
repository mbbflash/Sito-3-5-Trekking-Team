## ADDED Requirements

### Requirement: Testi da completare scrivibili nella nuova uscita
Al quarto passo della nuova uscita ogni testo di esempio ancora da completare (un testo o riquadro con "…") SHALL
avere un campo con il nome del blocco, già riempito con il testo del modello, che modifica la pagina e la sua
anteprima mentre si scrive. Nell'anteprima i blocchi da completare SHALL avere l'etichetta "Da completare".
La pubblicazione SHALL restare possibile con testi da completare.

#### Scenario: Descrizione scritta nel passo 4
- **WHEN** al quarto passo il direttivo scrive la descrizione del percorso nel campo "Descrizione del percorso"
  togliendo i puntini
- **THEN** l'anteprima mostra il nuovo testo, la voce risulta fatta e il conteggio dei testi da completare scende

#### Scenario: Anteprima evidenziata
- **WHEN** la pagina ha il blocco "Auto e punti di ritrovo" con "…"
- **THEN** nell'anteprima quel blocco ha l'etichetta "Da completare"

### Requirement: Testi da completare segnati nell'editor
Per un'uscita già salvata ogni voce dell'avviso dei testi da completare SHALL aprire l'editor della pagina con quel
blocco scelto. Nell'editor i blocchi da completare SHALL essere segnati "Da completare" e il messaggio iniziale SHALL
dire quanti sono.

#### Scenario: Voce che apre l'editor
- **WHEN** si modifica un'uscita salvata la cui pagina ha "Descrizione del percorso" da completare
- **THEN** la voce "Descrizione del percorso" è un link all'editor della pagina con quel blocco scelto

#### Scenario: Editor che segna i blocchi
- **WHEN** si apre l'editor di una pagina con due testi da completare
- **THEN** i due blocchi sono segnati "Da completare" e il messaggio iniziale dice che sono 2
