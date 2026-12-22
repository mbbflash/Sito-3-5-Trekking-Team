## MODIFIED Requirements

### Requirement: File delle tracce
`POST /api/admin/tracce` SHALL accettare dal direttivo solo file fino a 5 MB che contengono `<gpx` nei primi 4 KB e hanno solo punti, quote e un nome generico, e salvarli con un nome casuale; `GET /tracce/<nome>.gpx` SHALL servirli come `application/gpx+xml` con `content-disposition: attachment`. L'editor SHALL preparare il file da caricare dai soli punti del GPX scelto, senza date, dispositivo, autore, note o altri dati.

#### Scenario: File che non è un GPX
- **WHEN** il direttivo carica un file che non è un GPX
- **THEN** riceve l'errore "Il file non è un GPX valido." e nulla viene salvato

#### Scenario: GPX registrato da un orologio
- **WHEN** il direttivo sceglie un GPX con orari, battito e nome dell'autore
- **THEN** il file scaricato dalla pagina ha solo il percorso con le quote

#### Scenario: Caricamento con dati in più
- **WHEN** arriva al server un GPX con altri elementi
- **THEN** il server lo rifiuta e nulla viene salvato
