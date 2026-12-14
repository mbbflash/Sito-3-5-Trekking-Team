## Context

Il foglio di calcolo del direttivo ha una scheda per anno ("DatiEscursioni2025", "DatiEscursioni2026") con una riga
per presenza: Socio (nome e cognome, senza email), Data, NomeEscursione, Ore, Km, Dislivello. Per il 2025 e il 2026 sono
34 escursioni e circa 480 presenze. L'archivio del vecchio sito (70 uscite dal 2023) contiene già 29 di quelle date;
le altre 5 sono soprattutto secondi giorni di uscite di due giorni.

## Decisions

- **Dove**: scheda Foglio soci del direttivo, perché lì ci sono già gli altri import da fogli Google (vecchia app).
- **Lettura**: Sheets API con l'account di servizio dei fogli (`tokenGoogle`), link incollato dal direttivo da cui si
  ricava l'id; si leggono tutte le schede la cui intestazione ha Socio, Data e NomeEscursione. Date come gg/mm/aaaa, data
  del foglio o aaaa-mm-gg (`dataFoglio`).
- **Eventi**: abbinamento per data, prima tra gli eventi di tipo escursione e poi tra tutti; con più eventi nella stessa
  data vince quello con il titolo più simile. Senza abbinamento si crea un evento passato pubblicato (`bozza = 0`,
  `pagina_pubblicata = 0`, tipo escursione) con titolo, km e dislivello del foglio. Ogni giorno di un'uscita di più
  giorni resta un evento a sé, come nel foglio: così i conti tornano con quelli che il direttivo già conosce.
- **Soci**: confronto su nome e cognome normalizzati (minuscole, senza accenti, apostrofi e spazi doppi), nei due
  ordini; si cercano tutti gli utenti con `socio = 1`, attivi e non. Un nome con zero o più soci possibili va scelto a
  mano. Le scelte valgono per quell'import (inviate con "Importa"), non si salvano.
- **Presenze**: `INSERT OR IGNORE` in `iscrizioni` con `confermato = 1`, `creato` = data dell'escursione, niente auto.
  L'unicità (evento, socio) evita i doppioni. Gli eventi creati dall'import hanno `auto_salvate` già impostato, così la
  pulizia notturna non ci lavora.
- **Anteprima e importa sono due chiamate**: l'anteprima non scrive nulla; "Importa" rilegge il foglio e applica le
  stesse regole più le scelte del direttivo, così quello che si salva è quello che si è visto.
- **Registro**: una voce `storico_presenze` con numeri di presenze ed eventi creati; nessun nome.

## Risks / Trade-offs

- Omonimi: due soci con lo stesso nome e cognome finiscono tra i nomi da scegliere, mai abbinati a caso.
- Soprannomi o nomi scritti diversi dal Libro Soci restano da scegliere a mano: l'anteprima li mostra tutti insieme.
- Un errore di abbinamento si corregge dal pannello iscritti dell'evento (disdetta o rimozione), come per le altre
  iscrizioni.
