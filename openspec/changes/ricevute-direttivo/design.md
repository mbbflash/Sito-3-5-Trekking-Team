# Design

## Context

Vedi proposal.md per il perché. Lo studio del vecchio foglio "4 - Template Ricevute aps" e la verifica delle diciture
sono nel documento condiviso con Matteo (20 dicembre 2026); le anteprime scelte (stile con foto, titolo su bianco,
firma stampata) sono in project-files `anteprime/ricevute/`.

Stato del codice che conta qui:
- il pannello del direttivo è in `src/app/pagine/area/` con il menu a gruppi `DIRETTIVO` in `Area.tsx`;
- le funzioni accendibili sono in `src/shared/funzioni.ts` (`useFunzione` nel frontend, valore in `impostazioni`);
- il Worker legge già il Libro Soci con l'account di servizio Google (`configSoci`, `tokenGoogle` in
  `src/worker/soci-foglio.ts` e `src/worker/foglio.ts`); il database non conserva codice fiscale e indirizzo dei soci
  (le richieste approvate li perdono dopo 12 mesi);
- i file privati del direttivo stanno nel bucket R2 `FOTO` sotto prefissi mai pubblici (`ricevute/` per le ricevute
  caricate dai soci);
- il controllo del codice fiscale esiste già in `src/worker/iscrizione.ts`;
- non c'è nessuna libreria PDF e le dipendenze nuove richiedono una change: questa non ne aggiunge.

## Goals / Non-Goals

**Goals:**
- PDF identico ogni volta che si riscarica, generato dai dati salvati.
- Numerazione senza buchi né doppioni anche con due persone che emettono insieme.
- Nessun dato personale in più nel database oltre a quello stampato sulle ricevute.
- Firma del presidente fuori dalla repo pubblica.

**Non-Goals:**
- Un generatore PDF generale: solo ciò che serve a queste due ricevute (testo, rettangoli, linee, immagini JPEG).
- Firma digitale qualificata (PAdES): la firma è un'immagine, come una firma stampata.

## Decisions

### 1. PDF costruito dal Worker con un generatore minimo
`src/worker/pdf/` scrive un PDF 1.4 a mano: pagine A4, testo con caratteri TrueType incorporati (font semplici con
codifica WinAnsi, che copre lettere accentate italiane, €, ’, –, ·), rettangoli con angoli arrotondati, linee, immagini
JPEG (`DCTDecode`, nessuna decodifica). L'impaginazione delle due ricevute è codice TypeScript (`impagina.ts`) che misura
le parole con le larghezze dei caratteri e va a capo.

Alternative scartate:
- *Stampa del browser* ("Salva come PDF"): risultato diverso per ogni browser, scomodo da telefono, nessun file uguale
  da riscaricare.
- *Libreria (pdf-lib, jsPDF)*: dipendenza nuova da approvare, pdf-lib non è più aggiornata dal 2021, peso nel Worker.
- *Cloudflare Browser Rendering*: binding nuovo in `wrangler.jsonc`, limiti giornalieri del piano gratuito, più parti
  che si possono rompere.

### 2. Caratteri e immagini come file della repo
Barlow 400 e 600 e Barlow Semi Condensed 600 e 700 in TTF (licenza SIL OFL 1.1, file `OFL.txt` accanto), presi da
google/fonts e ridotti con fonttools ai caratteri latini di WinAnsi: circa 25 KB l'uno. Le larghezze dei glifi per i
codici 32-255 si calcolano una volta con uno script (`scripts/caratteri-pdf.mjs`) e si salvano in un file TypeScript,
così il Worker non analizza i TTF a ogni richiesta. La fascia è un unico JPEG già composto (foto del crinale, velatura
scura a sinistra, logo bianco), 2480×472 px circa, sotto 150 KB. I file originali stanno in `src/worker/pdf/risorse/`; lo stesso script li trasforma in un modulo TypeScript
generato (`risorse.ts`, base64 decodificato una volta per istanza del Worker), così non serve toccare `wrangler.jsonc`
né `vite.config.ts`. Il test controlla che il modulo generato corrisponda ai file.

### 3. Firma in R2 privato, ricordata per ricevuta
Il direttivo carica la firma dalla pagina Ricevute: il browser la disegna su una tela bianca, la ritaglia ai bordi
dell'inchiostro e la manda come JPEG (così il PDF non deve gestire la trasparenza: la firma sta su fondo bianco e la
riga si disegna sopra). Il Worker controlla i primi byte, la salva in `FOTO` come `firme/<sha256>.jpg` e scrive in
`impostazioni` la chiave `ricevute_firma` (nome del file) e `ricevute_presidente` (nome). Ogni ricevuta salva
`presidente` e `firma` del momento. La pulizia cancella le firme che nessuna ricevuta usa e che non sono quella
attuale. La firma vera non entra mai nella repo pubblica; l'anteprima con dati finti usa una firma disegnata finta.

### 4. Tabella `ricevute` e numerazione atomica
```sql
CREATE TABLE IF NOT EXISTS ricevute (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT NOT NULL,                 -- 'donazione' | 'quota'
  anno INTEGER NOT NULL,              -- anno della data di emissione (Roma)
  numero INTEGER NOT NULL,            -- progressivo nella serie tipo+anno
  emessa TEXT NOT NULL,               -- AAAA-MM-GG, data di emissione (Roma)
  versamento TEXT NOT NULL,           -- AAAA-MM-GG
  importo_cent INTEGER NOT NULL,
  mezzo TEXT NOT NULL,                -- 'bonifico' | 'carta' | 'assegno' | 'contanti'
  nome TEXT NOT NULL,
  cognome TEXT NOT NULL,
  codice_fiscale TEXT,
  indirizzo TEXT,
  utente_id INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  numero_tessera TEXT,
  tessera TEXT,                       -- quota: 'partecipante' | 'sostenitore'
  anno_sociale TEXT,                  -- quota: '2026/27'
  altri_soci TEXT,                    -- quota: JSON [{nome, tessera}] per le quote multiple
  delibera TEXT,                      -- quota: data della delibera delle quote stampata (AAAA-MM-GG)
  presidente TEXT NOT NULL,
  firma TEXT,                         -- chiave R2 della firma in uso all'emissione
  emessa_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  annullata TEXT,
  annullata_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  motivo TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS ricevute_numero ON ricevute (tipo, anno, numero);
CREATE INDEX IF NOT EXISTS ricevute_utente ON ricevute (utente_id);
```
Migrazione `migrations/0032_ricevute.sql` con lo stesso SQL, per i database esistenti (anteprima al merge, produzione
alla pubblicazione); `schema.sql` aggiornato insieme, controllato da `tests/unit/migrazioni.test.ts`.

Il numero si assegna in un solo `INSERT ... SELECT COALESCE(MAX(numero), 0) + 1 FROM ricevute WHERE tipo = ? AND
anno = ?`: in D1 una singola istruzione è atomica e l'indice unico blocca comunque un doppione; in caso di conflitto
si riprova una volta. Il nome stampato `NN/AA-X` si calcola, non si salva.

### 5. Dati del socio letti dal Libro Soci al momento
`GET /api/admin/ricevute/socio/:id` legge nel Libro Soci (stesso file e scheda della sincronizzazione) la riga con il
numero di tessera del socio e ne prende codice fiscale e indirizzo (colonne trovate dal titolo: "codice fiscale",
"indirizzo"/"residenza", "cap", "comune", "provincia"). Nessuna scrittura nel foglio. Se manca qualcosa il modulo lo
dice e si scrive a mano. Così il database non tiene una copia dei codici fiscali di tutti i soci, solo di chi riceve
una ricevuta.

### 6. Rotte
Tutte sotto `requireDirettivo` e dietro l'interruttore `ricevute` (404 se spento):
- `GET /api/admin/ricevute?anno=` elenco (anche gli anni con ricevute, per il selettore);
- `GET /api/admin/ricevute/socio/:id` precompilazione dal Libro Soci;
- `POST /api/admin/ricevute/anteprima` PDF con scritta "ANTEPRIMA" e numero "--", nulla salvato;
- `POST /api/admin/ricevute` emissione, risponde con la ricevuta e il suo numero;
- `GET /api/admin/ricevute/:id/pdf` PDF (`Content-Disposition: attachment; filename="Ricevuta 01-27-D.pdf"`,
  `Cache-Control: no-store`);
- `POST /api/admin/ricevute/:id/annulla` con `motivo`;
- `GET` e `PUT /api/admin/ricevute/impostazioni` nome del presidente e data della delibera delle quote;
- `PUT /api/admin/ricevute/firma` immagine JPEG fino a 1 MB.

Input con `testo()` e limiti: nome e cognome 60, indirizzo 150, motivo 200, importo da 0,01 a 100.000 €, date valide
non nel futuro, mezzo e tipo da elenco. Catalogo del connettore: l'elenco va in `letture.ts` con i campi ammessi
senza `codice_fiscale` e `indirizzo`; le altre rotte in `ESCLUSE` con il motivo.

### 7. Frontend
Pagina `RicevuteDirettivo.tsx` caricata con `lazy` (fuori dal primo caricamento). Elenco con selettore dell'anno,
pulsante "Nuova ricevuta" che apre il modulo nella finestra comune (`Modale`, basata su `<dialog>`), passi in una sola
schermata: tipo (due scelte radio), persona (ricerca tra i soci già caricati dal pannello o "Non è socio"), pagamento,
poi "Anteprima" (apre il PDF in una scheda nuova da `URL.createObjectURL`) ed "Emetti" con conferma
(`useConferma`). Download con `fetch` e link temporaneo `download`. Riquadro "Firma e presidente" in fondo alla
pagina. Pulsante "Prepara ricevuta" in `RinnoviDirettivo.tsx` che naviga a `/area/direttivo/ricevute?rinnovo=<id>`.

Guide web moderne usate: `forms` (etichette, `autocomplete="off"` per dati di terzi, `inputmode="decimal"` per
l'importo, `type="date"`), `required-field-feedback` e `validate-input-after-interaction` (errori solo dopo
l'interazione, `:user-invalid`), `accessible-error-announcement` (`aria-invalid` allineato e messaggi annunciati),
`html` (finestre con `<dialog>` e gestione del focus già nella `Modale`), `accessibility` (radio raggruppati in
`fieldset` con `legend`, stato dell'invio in `role="status"`). Le date restano stringhe `AAAA-MM-GG` dei campi data:
nessuna guida su Temporal è necessaria perché il sito non fa calcoli di fuso nel browser.

### 8. Importo in lettere
Funzione `importoInLettere` in `src/shared/` (italiano, euro e centesimi "cinquanta/00 euro"), con test sui casi
difficili (uno, ventuno, cento, mille, milleuno, duemila, centesimi).

## Risks / Trade-offs

- [Il generatore PDF scritto a mano può produrre file che qualche lettore non apre] → test che controllano la
  struttura (xref, trailer, oggetti), prova di apertura con `pdftotext` e `pdfinfo` in locale, controllo a mano su
  Acrobat, Anteprima di macOS e un telefono prima del merge.
- [Tempo di CPU del piano gratuito, 10 ms per richiesta] → nessuna decodifica di immagini né analisi dei TTF a ogni
  richiesta: si copiano byte e si scrive testo. Si misura in locale; se serve, i caratteri si riducono ancora.
- [Peso del Worker] → circa 250 KB in più tra caratteri e fascia, lontano dal limite di 3 MB del piano gratuito; il
  peso della home non cambia.
- [Il Libro Soci cambia i titoli delle colonne] → colonne cercate per titolo con alias; se non si trovano, campi
  vuoti e avviso, mai un errore che blocca.
- [La firma stampata si può copiare dal PDF] → è lo stesso rischio di una firma su carta scansionata; l'immagine non
  è pubblica e il PDF va solo a chi l'ha chiesto.
- [Testo fiscale che cambia per legge] → i testi stanno in un solo file (`src/shared/ricevute-testi.ts`) con il
  riferimento normativo accanto; un cambio di legge è una PR piccola.

## Migration Plan

1. Merge: la migrazione 0032 si applica all'anteprima; l'interruttore resta spento.
2. Pubblicazione (solo quando Matteo scrive "pubblica"): migrazione in produzione.
3. Il direttivo imposta nome del presidente e firma dalla pagina Ricevute, accende l'interruttore e prova una ricevuta
   (poi la annulla se era di prova).
Ritorno indietro: si spegne l'interruttore; la tabella resta e non dà fastidio.
