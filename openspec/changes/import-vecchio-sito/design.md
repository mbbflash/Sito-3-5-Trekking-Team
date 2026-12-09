## Context

Il vecchio sito è su Google Sites. Il 9 dicembre 2026 è stato scaricato con un workflow GitHub Actions temporaneo (il container di sviluppo non raggiunge i server Google): 101 foto in `import/vecchio-sito/foto/` e `import/vecchio-sito/indice.json` sul branch `claude/foto-vecchio-sito`. L'archivio escursioni ha 69 voci (titolo con data in testa, per esempio "14/12/24 Cena di Natale") e 70 immagini: la prima è l'intestazione della pagina, poi una foto per voce nello stesso ordine. È verificato a campione che il file `archivio-escursioni-(n+1)` è la foto della voce n (file 32 è la cena di Natale, file 50 il pranzo del compleanno).

Il nuovo sito ha già tutto quello che serve per mostrarle: `eventi` con `pagina` a blocchi e `pagina_pubblicata`, foto servite da R2 su `/foto/<nome>`, archivio pubblico su `GET /api/archivio`.

## Goals / Non-Goals

**Goals:**
- Portare nel nuovo sito archivio, foto e soci con una procedura che chiunque del direttivo con accesso Cloudflare possa rilanciare.
- Nessun duplicato e nessun dato personale in git.

**Non-Goals:**
- Una schermata di import nel pannello del direttivo (serve una volta sola, non vale il codice e la superficie d'attacco).
- Ricostruire descrizioni o dati tecnici delle uscite passate.

## Decisions

### Elenco dell'archivio in un file versionato
Lo script non riparsa l'HTML di Google Sites: legge `import/vecchio-sito/archivio.json`, un elenco di 69 oggetti `{ data, titolo, foto }` già controllato a mano (date normalizzate, abbinamento foto per ordine). Il file contiene solo dati pubblici e va in `main`; le foto invece no.
Alternativa scartata: parsing al volo dell'HTML; fragile (il parser del workflow ha abbinato solo 40 didascalie su 69) e non ripetibile se Google cambia la pagina.

### Lancio in produzione da un workflow manuale (aggiornato il 9 dicembre 2026)
Matteo non usa il terminale: in produzione lo script lo esegue il workflow **Importa vecchio sito**
(`.github/workflows/importa-vecchio-sito.yml`, solo `workflow_dispatch` con conferma `IMPORTA`), che prende le foto dal
branch `claude/foto-vecchio-sito` e usa i secret Cloudflare già presenti. Il token deve avere anche
**Account > Workers R2 Storage > Edit**. Come per la pubblicazione, un assistente AI lo lancia solo su richiesta
esplicita di una persona. Lo script è `scripts/importa-archivio.ts` (Node 24 esegue TypeScript senza build), con le
funzioni pure in `src/shared/archivio.ts` coperte da test. Le foto vengono riscritte a ogni lancio con lo stesso nome
(stesso risultato, niente controllo di esistenza); le uscite si saltano se esiste già stessa data e titolo.
L'elenco ha 70 voci: le 69 dell'archivio più "Il Monte Fiocca" del 21/11/2026, l'ultima escursione della home del
vecchio sito, con la sua foto (`home-page-04`). Anche le altre immagini delle pagine (home, associazione, direttivo,
convenzioni, contatti, cena di fine anno) vanno in R2 come `vs-pagina-<nome>`, senza doppioni (impronta SHA-256), così
il direttivo può usarle nell'editor. Le pagine importate hanno solo foto e riquadro: il titolo è già in testa.

### Script Node senza dipendenze, che parlano con Cloudflare tramite wrangler
`scripts/importa-archivio.mjs` genera un file SQL con istruzioni `INSERT ... SELECT ... WHERE NOT EXISTS (SELECT 1 FROM eventi WHERE data = ? AND titolo = ?)` e lo esegue con `wrangler d1 execute tre-quinti-db --remote --file`. Le foto vanno su R2 con `wrangler r2 object put tre-quinti-foto/foto/<nome> --file <percorso> --remote`, dopo aver controllato con `wrangler r2 object get` se esistono già. Con `--local` al posto di `--remote` si prova tutto sul database locale prima.
Alternativa scartata: rotta temporanea `/api/admin/importa`; richiederebbe deploy, autenticazione e poi rimozione.

### Pagina di ogni uscita importata
Blocchi: `titolo` con il titolo dell'escursione, `foto` con la foto e didascalia "Dal nostro archivio", `riquadro` informativo "Escursione del <data> riportata dal vecchio sito". Tipo `escursione` per tutte, tranne "Cena di Natale" e "Buon compleanno Tre Quinti!" che diventano `evento`.

### Nomi delle foto
`vs-<data>-<titolo>` con il titolo ridotto a minuscole senza accenti, ogni altro carattere sostituito da un trattino, massimo 60 caratteri. L'estensione resta quella originale (jpg o png); le png più pesanti (fino a 3,5 MB) restano sotto il limite di 5 MB di R2 usato dal sito. Conversione in WebP rimandata.

### Foto del sito
Scelte guardandole: `home.jpg` è la foto grande della home del vecchio sito e `associazione.jpg` quella delle intestazioni delle altre pagine (sono immagini di sfondo, scaricate a parte in `import/vecchio-sito/sfondi/` del branch delle foto, perché i file `*-01.png` sono il logo); `ultima.jpg` da `archivio-escursioni-02` (Moriglion della Penna, ultima del vecchio archivio). Vanno in `public/img/` ridimensionate a 1600 px di lato, sotto 400 KB.

### Import soci
`scripts/importa-soci.mjs import/privato/soci.xlsx` legge il foglio soci di Google Drive scaricato come `.xlsx` (decisione di Matteo, 9 dicembre 2026: niente CSV). Usa `read-excel-file` (dipendenza di sviluppo, MIT, nessuna dipendenza nativa) e riconosce le colonne dal titolo, senza badare a maiuscole e accenti: obbligatorie nome, cognome, email; facoltative telefono, tessera, quota o anno. Le colonne in più (codice fiscale, indirizzo, data di nascita) vengono ignorate e non entrano nel database. Password temporanea di 14 caratteri da `crypto.getRandomValues` con alfabeto senza caratteri ambigui; hash PBKDF2 100k con sale casuale, identico a quello del Worker, calcolato nello script con `crypto.subtle`. Le credenziali finiscono in `import/privato/credenziali-<data>.csv`. `import/privato/` va in `.gitignore`. Se la change `accesso-google` arriva prima dell'import, chi ha Google può entrare senza usare la password temporanea.

## Risks / Trade-offs

- [Foto non pubblicabili] Qualche foto potrebbe ritrarre persone che non vogliono comparire sul nuovo sito → sono già pubbliche sul vecchio sito e il modulo di tesseramento raccoglie l'autorizzazione alla pubblicazione delle immagini; Matteo ha deciso di importarle tutte. Chi chiede di toglierne una viene accontentato cancellando la foto da R2 e il blocco dalla pagina.
- [Abbinamento sbagliato] Una foto potrebbe finire sotto l'escursione sbagliata → l'abbinamento è verificato a campione; l'elenco JSON è leggibile e correggibile prima del lancio.
- [Numeri della comunità] Il conteggio "uscite" passa da 0 a circa 69 di colpo → è il dato vero; "presenze" resta basso perché il vecchio sito non registrava gli iscritti.
- [Credenziali in chiaro su disco] Il file delle credenziali è in chiaro → resta sul computer di chi lancia l'import, fuori da git, e la procedura dice di cancellarlo dopo la consegna.
- [Voce mancante] La home del vecchio sito cita come ultima escursione "21/11/2026 Monte Fiocca", che non è nell'archivio → si aggiunge a mano all'elenco JSON se il direttivo lo conferma.

## Migration Plan

1. Import in locale (`--local`), controllo dell'archivio su `npm run dev`.
2. Dopo il primo deploy (task 1.5 di `migrazione-stack`), import in produzione con `--remote`.
3. Rollback: `DELETE FROM eventi WHERE pagina LIKE '%/foto/vs-%'` e cancellazione dei file `foto/vs-*` da R2; per i soci, cancellazione per email dal pannello.

## Open Questions

- Quali sono i titoli esatti delle colonne del foglio soci? Si verificano sul file quando si implementa.
- Le foto da usare per home e associazione vanno bene quelle proposte?
