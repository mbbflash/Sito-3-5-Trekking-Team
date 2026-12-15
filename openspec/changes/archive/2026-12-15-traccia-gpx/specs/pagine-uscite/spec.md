## ADDED Requirements

### Requirement: Blocco Traccia GPX
Le pagine delle uscite SHALL ammettere il blocco `traccia` con il file GPX caricato dal direttivo (`/tracce/<nome>.gpx`), distanza, salita, discesa, quota massima e minima e un profilo di al massimo 300 punti calcolati dall'editor al caricamento. Con la funzione `traccia_gpx` accesa, la pagina SHALL mostrare i numeri, il profilo altimetrico e "Scarica la traccia GPX"; con la funzione spenta il blocco SHALL NOT comparire.

#### Scenario: Il direttivo carica un GPX
- **WHEN** il direttivo sceglie un file GPX con quote nel blocco Traccia GPX
- **THEN** il blocco mostra distanza, salita e profilo, e il file si scarica da `/tracce/<nome>.gpx`

#### Scenario: GPX senza quote
- **WHEN** il file non ha le quote dei punti
- **THEN** il blocco mostra la distanza e il file, e al posto del profilo una frase che lo spiega

#### Scenario: Blocco senza file
- **WHEN** il direttivo prova a pubblicare una pagina con un blocco Traccia GPX senza file
- **THEN** la pubblicazione si ferma con l'errore "Traccia GPX senza file"

### Requirement: File delle tracce
`POST /api/admin/tracce` SHALL accettare dal direttivo solo file fino a 5 MB che contengono `<gpx` nei primi 4 KB e salvarli con un nome casuale; `GET /tracce/<nome>.gpx` SHALL servirli come `application/gpx+xml` con `content-disposition: attachment`.

#### Scenario: File che non è un GPX
- **WHEN** il direttivo carica un file che non è un GPX
- **THEN** riceve l'errore "Il file non è un GPX valido." e nulla viene salvato
