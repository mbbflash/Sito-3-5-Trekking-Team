# Ricevute di donazione e di quota

Il direttivo prepara a mano, dal pannello, le ricevute per chi le chiede: quelle per le **erogazioni liberali**
(donazioni, serie D) e quelle per le **quote associative** (serie A). Niente parte da solo: una ricevuta nasce solo
quando qualcuno del direttivo la emette. Change `ricevute-direttivo`, spec `ricevute`.

## Accendere la funzione

1. Gestione > Impostazioni, riquadro "Funzioni del sito": accendere **Ricevute di donazione e di quota** (di partenza è spenta).
2. Soci > Ricevute, riquadro **Firma e presidente**: scrivere il nome del presidente e legale rappresentante e, se
   si vuole, la data della delibera che ha fissato le quote.
3. Nello stesso riquadro, **Carica la firma**: una foto o una scansione della firma su carta bianca (PNG o JPG, fino
   a 1 MB). Il sito la ritaglia, la mette su fondo bianco e la salva in uno spazio privato su Cloudflare (R2,
   cartella `firme/`) che vede solo il direttivo. La firma non va mai messa nella repo, che è pubblica.

Senza firma le ricevute escono con la riga vuota, da firmare a mano.

## Emettere una ricevuta

Soci > Ricevute > **Nuova ricevuta**:

- si sceglie il tipo, poi si cerca il socio: nome, numero di tessera, codice fiscale e indirizzo arrivano dal Libro
  Soci in quel momento (il sito non li copia altrove e non scrive nel foglio). Chi non è socio, per una donazione, si
  scrive a mano;
- per la quota si sceglie la tessera (partecipante o sostenitore) e si possono aggiungere altri soci pagati con lo
  stesso versamento;
- data, importo e mezzo del pagamento; **Anteprima** fa vedere il PDF con la scritta ANTEPRIMA senza consumare numeri;
- **Emetti la ricevuta** assegna il numero successivo della serie, per esempio `01/27-D`. I numeri ripartono da 01
  ogni anno.

Dai rinnovi registrati (Soci > Richieste) il link **Prepara ricevuta** apre il modulo della quota già compilato.

Una ricevuta emessa non si modifica. Se c'è un errore si **annulla** scrivendo il motivo: resta nell'elenco, il PDF
riscaricato porta la scritta ANNULLATA e il numero non si riusa. Poi se ne emette una nuova.

## Cosa c'è scritto e perché

- **Donazione**: dati dell'ente con codice fiscale e iscrizione al RUNTS (sezione APS), chi dona con codice fiscale,
  importo in cifre e in lettere, data e mezzo del pagamento, la dichiarazione che la somma è un'erogazione liberale
  senza controprestazione e che serve alle attività statutarie (art. 8 D.Lgs. 117/2017), e le agevolazioni dell'art.
  83 (detrazione del 30% fino a 30.000 euro all'anno oppure deduzione nel limite del 10% del reddito).
- **Donazione in contanti**: la ricevuta si può fare, ma dice che il versamento non dà diritto alle agevolazioni,
  perché servono pagamenti tracciabili (bonifico, carta, assegno).
- **Quota**: socio, tessera, anno sociale, delibera se impostata, e che la quota non è un corrispettivo (art. 79 c. 6
  D.Lgs. 117/2017). Il vecchio richiamo all'art. 148 TUIR non vale più per gli enti del Terzo settore dal 2026.
- **Bollo**: le ricevute degli ETS sono esenti dall'imposta di bollo (art. 82 c. 5 D.Lgs. 117/2017) e lo dicono.

Prima di usarle la prima volta conviene far vedere un esempio al commercialista, soprattutto le diciture fiscali.

## Per il commercialista

Dall'elenco si scarica il PDF di ogni ricevuta, uguale ogni volta che lo si scarica (stessi dati, stessa firma e
stesso presidente del giorno dell'emissione). La pagina è pensata anche per la stampa in bianco e nero: sulla foto
c'è solo il logo, tutto il testo è su fondo bianco.

## Dati e conservazione

- La tabella `ricevute` tiene i dati stampati (non il PDF, che si rigenera): restano **10 anni** dall'emissione,
  poi la pulizia notturna li cancella. Le firme non più usate da nessuna ricevuta vengono cancellate.
- Le vede solo il direttivo; nel registro del direttivo resta chi ha emesso o annullato e quale numero, senza codice
  fiscale né importo.
- Il connettore per assistenti AI legge solo l'elenco (numero, nome, importo, stato), mai codice fiscale e indirizzo.
- Il socio trova le sue ricevute in "Scarica i miei dati". L'informativa privacy lo spiega.

## Codice

- `src/shared/ricevute-doc.ts`, `src/shared/ricevute-testi.ts`: numeri, importi in lettere, controlli del modulo e
  testi delle ricevute.
- `src/worker/pdf/`: generatore PDF scritto a mano (nessuna libreria), con caratteri Barlow ridotti (licenza OFL
  accanto ai file) e la fascia JPEG; `scripts/caratteri-pdf.mjs` rigenera `risorse.ts` se cambiano.
- `src/worker/rotte/ricevute.ts`: rotte `/api/admin/ricevute*`; `src/app/pagine/area/RicevuteDirettivo.tsx`: pagina.
