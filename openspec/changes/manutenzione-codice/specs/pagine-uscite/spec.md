## ADDED Requirements

### Requirement: Foto dalla cache
`GET /foto/<nome>` SHALL rispondere dalla cache di Cloudflare quando la foto c'è, e alla prima lettura SHALL copiarla
in cache, così le visite successive non leggono R2.

#### Scenario: Seconda lettura
- **WHEN** la stessa foto viene chiesta due volte
- **THEN** la seconda risposta arriva dalla cache con lo stesso contenuto

### Requirement: Foto non usate
Il direttivo SHALL vedere, nella scheda "Pagine del sito", le foto in R2 caricate da più di 7 giorni che nessuna
pagina del sito, pagina o descrizione di un'uscita, versione salvata, avviso o impostazione usa, con anteprima, peso
e data. Il sito SHALL NOT cancellare foto da solo. Con la funzione "Foto non usate" spenta il riquadro SHALL NOT
comparire.

#### Scenario: Foto tolta da una pagina
- **WHEN** una foto caricata 10 giorni fa non è più in nessuna pagina né versione salvata
- **THEN** compare tra le foto non usate e il direttivo la può eliminare

#### Scenario: Foto in una versione salvata
- **WHEN** una foto non è più nella pagina ma c'è in una versione salvata dello storico
- **THEN** non compare tra le foto non usate

### Requirement: Eliminazione delle foto non usate
Il direttivo SHALL poter eliminare le foto non usate una per una o tutte insieme dopo una conferma. Prima di
eliminare il sito SHALL controllare di nuovo che la foto non sia usata né recente, SHALL toglierla anche dalla cache
e SHALL lasciare una voce nel registro.

#### Scenario: Eliminazione
- **WHEN** il direttivo conferma l'eliminazione di una foto non usata
- **THEN** la foto sparisce da R2 e dall'elenco e nel registro compare la voce con il nome del file

#### Scenario: Foto recente
- **WHEN** una foto non usata è stata caricata ieri
- **THEN** non compare e il sito rifiuta di eliminarla

#### Scenario: Foto tornata in uso
- **WHEN** il direttivo prova a eliminare una foto che nel frattempo è stata rimessa in una pagina
- **THEN** il sito rifiuta e la foto resta
