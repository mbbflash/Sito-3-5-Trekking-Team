## ADDED Requirements

### Requirement: Avvio senza lampo bianco
Le pagine d'ingresso SHALL dichiarare `color-scheme` chiaro e scuro e, finché lo script non ha scelto il tema, il sito
SHALL avere il fondo scuro se il dispositivo è in modalità scura, senza script in linea.

#### Scenario: Telefono scuro
- **WHEN** un visitatore con il telefono in modalità scura apre il sito e il JavaScript non è ancora partito
- **THEN** il fondo della pagina è già scuro

### Requirement: Caratteri di riserva della stessa larghezza
Mentre scaricano i caratteri Barlow, il testo SHALL usare un carattere di riserva ridotto con `size-adjust` alla stessa
larghezza di Barlow, così le righe vanno a capo negli stessi punti. Barlow normale e Barlow Semi Condensed grassetto
SHALL essere precaricati.

#### Scenario: Barlow non ancora arrivato
- **WHEN** Barlow non è ancora disponibile su un dispositivo con Arial
- **THEN** i paragrafi hanno le stesse righe che avranno con Barlow
