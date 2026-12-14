## ADDED Requirements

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
