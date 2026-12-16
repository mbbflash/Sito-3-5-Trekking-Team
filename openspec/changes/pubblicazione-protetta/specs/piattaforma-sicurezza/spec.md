## MODIFIED Requirements

### Requirement: Controlli prima della pubblicazione
Prima di toccare database e Worker di produzione, il workflow **Pubblica in produzione** SHALL eseguire
`npm run check`, salvo quando il commit da pubblicare arriva da una PR unita il cui ultimo commit ha "Esito CI" e
"Test API" verdi e gli stessi identici file del commit da pubblicare: solo in quel caso SHALL saltarlo e scriverlo nel
riepilogo della run.

#### Scenario: Commit da una PR verde
- **WHEN** si pubblica un commit di `main` prodotto da una PR con "Esito CI" e "Test API" verdi e con gli stessi file
- **THEN** il workflow non rilancia `npm run check` e passa a migrazioni e pubblicazione

#### Scenario: Commit senza PR verde
- **WHEN** il commit di `main` non arriva da una PR, oppure la sua CI non è verde o non si trova
- **THEN** il workflow esegue `npm run check` e si ferma se fallisce

#### Scenario: Main con codice di altre PR
- **WHEN** la PR era verde ma `main` contiene anche file che il suo ultimo commit non aveva
- **THEN** il workflow esegue `npm run check`

#### Scenario: PR di soli documenti
- **WHEN** il commit arriva da una PR di soli documenti, con i test saltati
- **THEN** il workflow esegue `npm run check`

## ADDED Requirements

### Requirement: Pubblicazione solo da main
I workflow che usano i dati di produzione e si lanciano a mano MUST fermarsi prima di ogni altro passo se non partono
dal branch `main`.

#### Scenario: Branch sbagliato
- **WHEN** qualcuno lancia "Pubblica in produzione" scegliendo un altro branch in *Use workflow from*
- **THEN** il workflow si ferma con un errore e non tocca né database né Worker

### Requirement: Segreti di produzione separati dalle anteprime
I job che usano i dati di produzione SHALL usare l'ambiente GitHub `produzione`. Le anteprime delle PR SHALL usare un
token Cloudflare loro, quando è configurato, e MUST NOT ricevere i secret dell'ambiente `produzione`. Il permesso di
scrivere nella repo SHALL valere solo per il job che crea la release.

#### Scenario: Anteprima di una PR
- **WHEN** il workflow dell'anteprima gira su una PR e l'ambiente `produzione` ha la regola "solo main"
- **THEN** la run non vede il token della produzione

### Requirement: Anteprima mai sui dati di produzione
La CI SHALL fallire se nella configurazione del Worker l'anteprima, o le anteprime delle PR, usano un database o un
bucket della produzione, oppure se l'anteprima prende un dominio.

#### Scenario: Id del database copiato
- **WHEN** una PR mette nell'anteprima l'id del database di produzione
- **THEN** i test falliscono e la PR non si può unire
