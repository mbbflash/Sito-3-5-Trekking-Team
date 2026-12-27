# Proposal

## Why

Le ricevute di donazione e di quota associativa oggi si preparano a mano con un foglio Google a formule e si salvano
in Drive: il numero si scrive ogni volta (possibili doppioni), la data cambia da sola riaprendo il foglio, il donatore
deve essere nel Libro Soci e il testo ha diciture mancanti o superate (nessun numero RUNTS, niente "senza
controprestazione", richiamo all'art. 148 TUIR che dal 1° gennaio 2026 non vale più per gli enti del Terzo settore,
agevolazioni scritte anche sulle donazioni in contanti). Il direttivo vuole generarle dal sito, a mano e su richiesta:
quelle di donazione conformi all'art. 83 del D.Lgs. 117/2017, quelle della quota più semplici.

## What Changes

- Nuova voce **Ricevute** nel gruppo Soci del pannello del direttivo, visibile solo con l'interruttore "Ricevute"
  di Funzioni del sito acceso (spento di partenza).
- Due tipi di ricevuta: **erogazione liberale** (serie `NN/AA-D`) e **quota associativa** (serie `NN/AA-A`), con
  numerazione progressiva per anno assegnata dal sito al momento dell'emissione.
- Modulo manuale: tipo, persona (un socio cercato per nome, con codice fiscale e indirizzo letti in quel momento dal
  Libro Soci e correggibili, oppure una persona scritta a mano), importo, data del versamento, mezzo di pagamento;
  per la quota anche anno sociale, tipo di tessera e altri soci della stessa quota. Anteprima del PDF, poi "Emetti".
- PDF A4 generato dal Worker, senza librerie nuove e senza servizi esterni: fascia con la foto del crinale e il logo,
  titolo e numero su bianco (leggibili anche in bianco e nero), testi con le diciture verificate, firma del
  presidente già stampata, esenzione dal bollo.
- Con mezzo **contanti** la ricevuta di donazione dice che non dà diritto alle agevolazioni dell'art. 83 e non le
  spiega.
- Registro delle ricevute: elenco per anno, nuovo download identico al primo, **annullamento** con motivo (la ricevuta
  non si cancella e il numero resta usato). Emissioni e annullamenti finiscono nel Registro del direttivo.
- Firma del presidente e suo nome si impostano dalla pagina Ricevute: la firma è un'immagine privata, mai nella repo
  pubblica né nell'anteprima con dati finti.
- Scorciatoia "Prepara ricevuta" nei rinnovi registrati, che apre il modulo già compilato.
- Connettore per assistenti AI: elenco delle ricevute in sola lettura senza codici fiscali; emissione, annullamento,
  PDF e firma esclusi.

Restano fuori: invio della ricevuta per email, emissione automatica (all'approvazione di un'adesione o di un rinnovo),
ricevute per donazioni in natura, pagamenti online, comunicazione annuale all'Agenzia delle Entrate (il registro
potrà dare i dati in un secondo momento), importazione delle vecchie ricevute di Drive.

**Dati personali (GDPR)**: la ricevuta contiene nome, codice fiscale e, se scritto, indirizzo di chi paga. Si
salvano nel database solo i dati stampati sulla ricevuta, visibili al solo direttivo, per rifare lo stesso PDF e per
gli obblighi contabili; si cancellano 10 anni dopo l'emissione (art. 2220 c.c.). Il PDF non si salva. Il registro del
direttivo riporta numero e tipo, mai il codice fiscale. L'informativa privacy dice cosa si conserva e per quanto.
**Sicurezza**: rotte solo per il direttivo, input limitati, codice fiscale controllato, la firma sta in R2 privato e
si legge solo dalle rotte del direttivo.

## Capabilities

### New Capabilities
- `ricevute`: emissione manuale, numerazione, contenuto e aspetto delle ricevute di donazione e di quota, registro,
  annullamento, firma del presidente, conservazione.

### Modified Capabilities
- `menu-direttivo`: il gruppo Soci prende la voce Ricevute quando l'interruttore è acceso.
- `privacy`: l'informativa dice quali dati delle ricevute si conservano e per quanto.

## Impact

- Database: tabella nuova `ricevute` (migrazione `0032_ricevute.sql` e `schema.sql`).
- Worker: rotte `/api/admin/ricevute*`, generatore di PDF in `src/worker/pdf/`, lettura di una riga del Libro Soci,
  pulizia notturna, catalogo del connettore `src/worker/mcp/catalogo.ts`.
- Frontend: pagina `src/app/pagine/area/RicevuteDirettivo.tsx` caricata a parte (non pesa sulla home), voce del
  menu, pulsante nei rinnovi, server finto dell'anteprima, elenco del test di impaginazione.
- File nuovi: caratteri Barlow e Barlow Semi Condensed in TTF (licenza OFL) ridotti all'alfabeto latino, foto della
  fascia in JPEG. Nessuna dipendenza npm nuova.
- Piano gratuito di Cloudflare: nessun servizio in più; un PDF è una richiesta del Worker.
