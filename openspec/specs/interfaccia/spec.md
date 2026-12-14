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

### Requirement: Pulsanti a pillola
I pulsanti con la classe `btn`, sia `button` sia link, SHALL avere la forma a pillola descritta in `DESIGN.md`, in tutte
le pagine del sito. Il pulsante che invia un modulo dell'area soci SHALL essere alto almeno 44 px.

#### Scenario: Home
- **WHEN** un visitatore apre la home
- **THEN** "Diventa socio" e "Tutte le uscite" hanno gli angoli del tutto arrotondati, come i pulsanti piccoli

### Requirement: Finestre accessibili
Ogni finestra sopra la pagina SHALL avere come nome accessibile il suo titolo, SHALL portare il focus al suo interno
all'apertura e SHALL rimetterlo sull'elemento che l'aveva aperta alla chiusura.

#### Scenario: Editor dell'avatar
- **WHEN** un socio preme "Cambia avatar" con la tastiera
- **THEN** il lettore di schermo annuncia la finestra "Il tuo escursionista", il focus è dentro la finestra e, chiusa la
  finestra, torna su "Cambia avatar"

### Requirement: Profilo leggibile da computer
Il profilo del socio SHALL usare due colonne sugli schermi larghi almeno 900 px e una colonna sugli schermi più
stretti.

#### Scenario: Computer
- **WHEN** un socio apre il profilo da un computer a 1440 px
- **THEN** le schede stanno su due colonne affiancate

### Requirement: Storico delle versioni senza equivoci
Nello storico delle versioni la versione uguale a quella online SHALL NOT essere ripristinabile e SHALL dirlo sul
pulsante; il confronto SHALL chiamare le due righe di un testo cambiato "In questa versione" e "Online ora" (oppure
"Nella bozza" se la pagina non è mai stata pubblicata).

#### Scenario: Versione già online
- **WHEN** il direttivo apre lo storico di una pagina pubblicata e guarda l'ultima versione
- **THEN** il pulsante dice "È la versione online" ed è spento
