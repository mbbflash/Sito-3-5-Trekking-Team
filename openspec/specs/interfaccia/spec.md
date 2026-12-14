# interfaccia Specification

## Purpose

Regole comuni dei controlli dell'interfaccia React (caselle, interruttori) che valgono in tutte le schermate del sito.

## Requirements

### Requirement: Interruttori per le impostazioni sì/no
Le scelte che accendono o spengono un'impostazione o un filtro SHALL apparire come interruttori: caselle native con
`role="switch"`, disegnate come toggle nei colori del tema. Consensi e dichiarazioni, elenchi a scelta multipla,
spunte di lavoro fatto e opzioni dei moduli da confermare MUST restare caselle di spunta.

#### Scenario: Impostazione della pagina uscita
- **WHEN** il direttivo apre l'editor di una pagina uscita
- **THEN** "Visibile sul sito" è un interruttore che un lettore di schermo annuncia come tale, con lo stato acceso o spento

#### Scenario: Ruoli di una persona
- **WHEN** il direttivo guarda l'elenco persone
- **THEN** i ruoli Socio, Direttivo e Volontario sono interruttori e il ruolo che arriva dal foglio soci è un interruttore disattivato

#### Scenario: Consenso privacy
- **WHEN** un visitatore compila l'iscrizione a un'uscita o la domanda di adesione
- **THEN** i consensi e le dichiarazioni restano caselle di spunta obbligatorie

### Requirement: Tabelle a schede da telefono
Le tabelle dell'area soci e del pannello direttivo con più di tre colonne SHALL diventare, su schermi stretti, una
scheda per riga con il nome della colonna davanti a ogni valore, senza scorrere di lato. Le celle vuote MUST NOT
comparire nella scheda.

#### Scenario: Richiesta di iscrizione da telefono
- **WHEN** un membro del direttivo apre le richieste di iscrizione da telefono
- **THEN** ogni richiesta è un riquadro con "Data", "Nome", "Contatti", "Stato" davanti ai valori e i pulsanti "Approva" e "Rifiuta" leggibili su una riga

### Requirement: Passi delle procedure su una riga
Nelle procedure a passi (come "Nuova uscita") il nome del passo in corso SHALL restare su una riga anche da telefono;
gli altri passi MAY mostrare solo il numero.

#### Scenario: Nuova uscita da telefono
- **WHEN** un membro del direttivo apre "Nuova uscita" da telefono
- **THEN** vede "Da dove parti" su una riga accanto al numero 1, e i passi 2, 3 e 4 come numeri

### Requirement: Schede dell'area in una fila
Le schede di navigazione dell'area soci e del pannello direttivo SHALL stare su una sola riga: da telefono la fila
SHALL scorrere di lato e la scheda attiva SHALL essere visibile all'apertura della pagina.

#### Scenario: Direttivo da telefono
- **WHEN** un membro del direttivo apre "Consumi" da telefono
- **THEN** le schede occupano una riga sola e "Consumi", attiva, si vede intera senza scorrere a mano

### Requirement: Azioni distruttive discrete
Nei pulsanti di una riga o di una scheda l'azione che elimina SHALL essere meno in vista delle altre (testo rosso, non
pulsante pieno) e SHALL chiedere conferma.

#### Scenario: Elimina un'uscita
- **WHEN** il direttivo guarda l'elenco delle uscite
- **THEN** "Elimina" è un testo rosso sottolineato in fondo alla riga dei pulsanti e, se premuto, chiede conferma

### Requirement: Titolo principale dell'area
Ogni pagina dell'area soci e del pannello direttivo SHALL avere un solo titolo di primo livello, il saluto al socio.

#### Scenario: Lettore di schermo
- **WHEN** un socio entra nell'area con un lettore di schermo
- **THEN** il titolo di primo livello della pagina è "Ciao" seguito dal suo nome
