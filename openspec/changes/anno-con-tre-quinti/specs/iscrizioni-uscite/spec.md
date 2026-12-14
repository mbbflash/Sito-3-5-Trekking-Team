## ADDED Requirements

### Requirement: Il tuo anno con 3/5
In "I miei eventi" il sito SHALL mostrare, dal 1° dicembre al 31 gennaio (ora italiana), una scheda "Il tuo anno con
3/5": a dicembre per l'anno in corso, a gennaio per l'anno precedente. La scheda SHALL comparire solo se il socio ha
almeno un evento fatto in quell'anno, contato con la stessa regola delle uscite fatte, e solo se la funzione "Il tuo
anno con 3/5" è accesa nelle funzioni del sito del direttivo (accesa di partenza).

#### Scenario: Dicembre
- **WHEN** a dicembre un socio con eventi fatti nell'anno apre "I miei eventi"
- **THEN** vede la scheda dell'anno in corso con i suoi numeri

#### Scenario: Funzione spenta
- **WHEN** il direttivo spegne "Il tuo anno con 3/5" nelle funzioni del sito
- **THEN** a dicembre la scheda non compare a nessun socio

#### Scenario: Gennaio
- **WHEN** a gennaio lo stesso socio apre "I miei eventi"
- **THEN** vede la scheda dell'anno appena chiuso

#### Scenario: Resto dell'anno
- **WHEN** un socio apre "I miei eventi" tra febbraio e novembre
- **THEN** la scheda dell'anno non compare

#### Scenario: Nessun evento nell'anno
- **WHEN** a dicembre un socio senza eventi fatti nell'anno apre "I miei eventi"
- **THEN** la scheda dell'anno non compare

### Requirement: Contenuto del proprio anno
La scheda dell'anno SHALL mostrare eventi fatti, km a piedi e metri di salita delle escursioni dell'anno,
l'escursione con più metri di salita, il mese con più eventi fatti (solo se quel mese ne ha almeno due), i traguardi
raggiunti in quell'anno e i compagni di viaggio più frequenti dell'anno. La scheda SHALL NOT confrontare il socio con
altri soci.

#### Scenario: Numeri dell'anno
- **WHEN** il socio ha fatto tre escursioni nell'anno e due l'anno prima
- **THEN** la scheda conta solo le tre dell'anno, con i loro km e metri di salita

#### Scenario: Traguardo raggiunto nell'anno
- **WHEN** il socio ha superato i 100 km totali con le escursioni dell'anno
- **THEN** il traguardo "100 km" compare tra quelli dell'anno, mentre un traguardo raggiunto in un anno precedente no

### Requirement: Compagni di viaggio di un anno
`GET /api/mie/compagni` SHALL accettare il parametro facoltativo `anno` (quattro cifre) e, se presente, SHALL contare
solo le uscite di quell'anno, con le stesse regole di riservatezza dei compagni di viaggio.

#### Scenario: Compagni dell'anno
- **WHEN** un socio ha viaggiato con un compagno sia l'anno scorso sia quest'anno e chiede i compagni di quest'anno
- **THEN** il compagno è contato solo per le uscite di quest'anno

### Requirement: Immagine del proprio anno
Dalla scheda "Il tuo anno con 3/5" il socio SHALL poter preparare un'immagine verticale 1080 × 1920, disegnata nel
browser con caratteri e logo del sito, da scaricare o condividere. L'immagine SHALL contenere solo il nome del socio,
l'anno e i suoi numeri, e SHALL NOT contenere nomi di altri soci.

#### Scenario: Scarica l'immagine
- **WHEN** il socio preme "Crea l'immagine" nella scheda dell'anno
- **THEN** vede l'anteprima dell'immagine e può scaricarla, senza che nulla venga inviato al sito
