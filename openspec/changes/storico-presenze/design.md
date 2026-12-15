## Context

Il foglio di calcolo del direttivo ha una scheda per anno ("DatiEscursioni2025", "DatiEscursioni2026") con una riga
per presenza: Socio (nome e cognome, senza email), Data, NomeEscursione, Ore, Km, Dislivello. Per il 2025 e il 2026 sono
34 escursioni e circa 480 presenze. L'archivio del vecchio sito (70 uscite dal 2023) contiene già 29 di quelle date;
le altre 5 sono soprattutto secondi giorni di uscite di due giorni.
Una delle 29 ha nell'archivio un titolo senza parole in comune con quello del foglio.

## Decisions

- **Dove**: scheda Foglio soci del direttivo, perché lì ci sono già gli altri import da fogli Google (vecchia app).
- **Lettura**: Sheets API con l'account di servizio dei fogli (`tokenGoogle`), link incollato dal direttivo da cui si
  ricava l'id; si leggono tutte le schede la cui intestazione ha Socio, Data e NomeEscursione. Date come gg/mm/aaaa, data
  del foglio o aaaa-mm-gg (`dataFoglio`).
- **Uscite di più giorni** (scelta del direttivo): giorni consecutivi con lo stesso titolo senza il giorno ("(Day 2)",
  "2° giorno") o con una parola significativa in comune diventano un'escursione sola: data del primo giorno, km e
  dislivello sommati, ogni socio contato una volta.
- **Eventi**: abbinamento con un evento passato in uno dei giorni dell'escursione che abbia almeno una parola
  significativa del titolo in comune (si ignorano parole generiche come monte, giro, anello, sentiero); a parità prima
  le escursioni. Nel foglio reale una data dell'archivio ha un titolo del tutto diverso: abbinare solo per data
  avrebbe messo le presenze sull'uscita sbagliata. Senza abbinamento si crea un evento passato pubblicato
  (`bozza = 0`, `pagina_pubblicata = 0`, tipo escursione) con titolo, km e dislivello del foglio, e l'anteprima mostra
  il titolo dell'evento dello stesso giorno, se c'è, così il direttivo può correggere l'archivio.
- **Soci**: confronto su nome e cognome normalizzati (minuscole, senza accenti, apostrofi e spazi doppi), nei due
  ordini; si cercano tutti gli utenti con `socio = 1`, attivi e non. Un nome con zero o più soci possibili va scelto a
  mano. Le scelte valgono per quell'import (inviate con "Importa"), non si salvano.
- **Km e dislivello degli eventi abbinati**: gli eventi dell'archivio del vecchio sito non hanno km né dislivello.
  L'import li completa con i valori del foglio (somma dei giorni per le uscite di più giorni) solo dove mancano, nello
  stesso batch delle presenze; senza, le presenze importate conterebbero 0 km in "I miei eventi" e nei traguardi.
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
