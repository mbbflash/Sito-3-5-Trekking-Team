## MODIFIED Requirements

### Requirement: Immagine del proprio anno
Dalla scheda "Il tuo anno con 3/5" il socio SHALL poter aprire una storia animata a schermo intero del suo anno e
SHALL poter salvare un video verticale 1080 × 1920 e un'immagine verticale 1080 × 1920, disegnati nel browser con
caratteri e colori del sito, da scaricare o condividere. Video e immagine SHALL contenere solo il nome del socio,
l'anno, i suoi numeri e i totali del gruppo, e SHALL NOT contenere nomi di altri soci. Nulla SHALL essere inviato al
sito durante la preparazione.

#### Scenario: Scarica l'immagine
- **WHEN** il socio preme "Salva l'immagine" alla fine della storia
- **THEN** vede l'anteprima dell'immagine e può scaricarla, senza che nulla venga inviato al sito

#### Scenario: Salva il video
- **WHEN** il socio preme "Salva il video per le storie" in un browser che sa registrare video
- **THEN** il sito registra un video di circa 15 secondi con le schermate dell'anno e gli permette di scaricarlo o
  condividerlo

#### Scenario: Browser senza registrazione video
- **WHEN** il browser non sa registrare un video da un canvas
- **THEN** il pulsante del video non compare e resta "Salva l'immagine"

#### Scenario: Compagni solo nella storia
- **WHEN** il socio ha compagni di viaggio nell'anno
- **THEN** li vede in una schermata della storia, ma il video e l'immagine non contengono i loro nomi

## ADDED Requirements

### Requirement: Storia animata del proprio anno
La storia SHALL mostrare in ordine, saltando quelle senza dati: copertina con anno e nome, eventi fatti, km e metri
di salita, paragone dei metri di salita con l'Everest (solo da 1.000 m), la salita più grande, il mese per mese con il
passaporto dei timbri (solo con almeno due mesi con eventi fatti), traguardi e livello, compagni di viaggio, totali
del gruppo nell'anno e una schermata finale con i pulsanti per salvare.

#### Scenario: Salita sotto i 1.000 metri
- **WHEN** il socio ha fatto meno di 1.000 metri di salita nell'anno
- **THEN** la schermata del paragone con l'Everest non compare

### Requirement: Comandi della storia
Ogni schermata della storia SHALL durare circa 5 secondi; il socio SHALL poter andare avanti, tornare indietro,
mettere in pausa e chiudere con tocco, mouse e tastiera. I testi di ogni schermata SHALL essere letti dai lettori di
schermo.

#### Scenario: Avanti e indietro
- **WHEN** il socio tocca la parte destra della storia
- **THEN** passa alla schermata successiva; toccando la parte sinistra torna a quella precedente

### Requirement: Storia con movimento ridotto
Con la preferenza "riduci movimento" del dispositivo la storia SHALL NOT avanzare da sola e i numeri SHALL comparire
già completi.

#### Scenario: Movimento ridotto
- **WHEN** il dispositivo chiede di ridurre il movimento
- **THEN** la storia resta ferma su ogni schermata finché il socio non va avanti e i numeri sono già completi

### Requirement: Totali del gruppo di un anno
`GET /api/mie/anno-gruppo?anno=AAAA` SHALL rispondere solo a chi ha fatto l'accesso con i totali dell'anno sulle
uscite fatte: escursioni, presenze, persone diverse, km e metri di salita sommati per presenza. La risposta SHALL NOT
contenere dati di singole persone. Un anno mancante, prima del 2020 o successivo a quello in corso SHALL avere
risposta 400.

#### Scenario: Totali dell'anno
- **WHEN** un socio chiede i totali del 2026
- **THEN** riceve solo i numeri sommati delle uscite fatte nel 2026

#### Scenario: Senza accesso
- **WHEN** chi non ha fatto l'accesso chiede i totali
- **THEN** riceve 401
