## ADDED Requirements

### Requirement: Copia settimanale del database
Ogni settimana il sistema SHALL esportare il database di produzione con l'export di D1 in un file SQL compresso,
salvato nel bucket R2 privato sotto `copie-database/` con la data nel nome. Il contenuto della copia MUST NOT comparire
nei log di GitHub Actions né diventare un artifact, e MUST NOT essere raggiungibile dal sito. La pulizia notturna
SHALL tenere in R2 le 8 copie più recenti e cancellare le altre.

#### Scenario: Domenica notte
- **WHEN** parte il workflow Copia del database
- **THEN** in R2 compare `copie-database/tre-quinti-db-AAAA-MM-GG.sql.gz` e il log del workflow mostra solo il peso del file

#### Scenario: Nona copia
- **WHEN** in R2 ci sono 9 copie e gira la pulizia notturna
- **THEN** la copia più vecchia viene cancellata e restano le 8 più recenti

#### Scenario: Indirizzo della copia
- **WHEN** qualcuno chiede `/foto/../copie-database/...` o un altro indirizzo del sito
- **THEN** la copia non viene mai restituita

### Requirement: Copia del database nel Drive condiviso
Se è impostato `BACKUP_CARTELLA`, la pulizia notturna SHALL caricare l'ultima copia di R2 nella sottocartella
`Copie database` di quella cartella del Drive condiviso, creandola se manca, quando la copia non c'è già e SHALL spostare nel cestino le copie oltre le 8 più recenti. Senza il segreto
il sistema MUST NOT chiamare Google Drive.

#### Scenario: Copia su Drive
- **WHEN** `BACKUP_CARTELLA` è impostato e l'ultima copia di R2 non è nella sottocartella `Copie database`
- **THEN** la pulizia notturna la carica nella cartella con lo stesso nome, e le copie oltre le 8 più recenti finiscono nel cestino del Drive

#### Scenario: Drive non risponde
- **WHEN** Google Drive restituisce un errore
- **THEN** la copia su R2 resta, l'errore viene salvato come esito e la notte dopo il sistema riprova
