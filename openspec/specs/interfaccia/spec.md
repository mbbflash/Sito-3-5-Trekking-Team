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
