## ADDED Requirements

### Requirement: Importazione dello storico prudente
L'importazione dello storico delle presenze SHALL leggere "12.5" come 12,5 e "1.200" come 1200. Le assenze SHALL essere segnate solo ai soci iscritti sul sito e solo negli eventi in cui tutti i nomi del foglio sono abbinati a un socio; gli ospiti MUST NOT essere toccati e gli altri eventi SHALL restare da controllare, con il loro numero nell'esito. Due giorni consecutivi SHALL essere uniti solo con lo stesso titolo o con più di metà delle parole significative in comune.

#### Scenario: Nome non abbinato
- **WHEN** nel foglio di un'escursione c'è un nome saltato e un socio iscritto sul sito non compare
- **THEN** il socio non risulta assente e l'evento resta da controllare nel registro presenze

#### Scenario: Ospite iscritto
- **WHEN** un evento importato ha un ospite iscritto dal sito
- **THEN** la sua presenza resta com'era

#### Scenario: Una parola in comune
- **WHEN** il foglio ha "Pania della Croce" un sabato e "Pania Secca" la domenica
- **THEN** sono due escursioni distinte
