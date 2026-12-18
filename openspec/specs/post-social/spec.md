# post-social Specification

## Purpose

Generatore di post per i social nel pannello del direttivo: annunci, caroselli, curiosità e consigli nello stile delle copertine delle uscite, in formato post e storia.

## Requirements

### Requirement: Firma della guida a scelta
Il generatore di post SHALL offrire su curiosità, caroselli e consigli la casella "Inserisci la firma della guida", spuntata di partenza solo sulle curiosità; con la spunta SHALL disegnare firma modificabile e logo della guida su cerchio bianco e SHALL menzionare la guida in didascalia. Gli annunci MUST NOT richiamare la guida.

#### Scenario: Curiosità
- **WHEN** chi è del direttivo apre il generatore sul tipo "Curiosità"
- **THEN** la casella è spuntata, le schede mostrano firma e logo della guida e la didascalia la menziona

#### Scenario: Carosello o consiglio
- **WHEN** il tipo è "Carosello" o "Consiglio"
- **THEN** la casella compare non spuntata e le schede non hanno la firma
- **AND** spuntandola, firma e logo compaiono su tutte le schede tranne la finale "Cammina con noi" e la riga della guida entra in didascalia

#### Scenario: Casella tolta
- **WHEN** si toglie la spunta
- **THEN** firma, logo e riga della didascalia spariscono

#### Scenario: Annunci
- **WHEN** il tipo è "Annuncio"
- **THEN** la casella non compare e niente richiama la guida
