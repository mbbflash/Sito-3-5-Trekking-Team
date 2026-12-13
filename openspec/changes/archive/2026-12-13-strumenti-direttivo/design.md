# Design

## Punto di partenza

La vecchia app direttivo teneva i dati condivisi (spunte, note, conferme, solleciti, log) in un foglio Google
"database" e li sincronizzava dal browser. Nel sito questi dati vanno in **D1**, accanto a soci e iscrizioni: niente
coda sul dispositivo. Il foglio database resta come **copia** da consultare (sezione *Copia sui Fogli Google*), mai
come fonte. I Fogli Google restano la fonte solo dove lo sono già per il direttivo: Libro Soci (già sincronizzato),
foglio Wrapped delle presenze e foglio delle schede tecniche.

## Scadenza e stato della tessera

- `utenti.numero_tessera TEXT` dalla colonna che inizia con "Tessera n" (la stessa che `soci-foglio.ts` usa già per
  le modifiche da approvare); serve a messaggi di sollecito, ricerca, avvisi e CSV.
- `utenti.scadenza TEXT` (AAAA-MM-GG). La sincronizzazione (`src/worker/soci-foglio.ts`) aggiunge il campo
  `scadenza` con gli alias `data scadenza`, `scadenza`, `scadenza tessera`; accetta `gg/mm/aaaa` e date seriali dei
  Fogli. Il foglio comanda anche su questo campo; il sito non lo scrive mai nel foglio.
- Funzione pura `statoTessera(socio, oggi)` in `src/shared/tessera.ts`:
  - scadenza = `utenti.scadenza`, altrimenti `quota_anno + '-12-31'` segnata come **provvisoria**, altrimenti
    nessuna (stato *Scaduta*);
  - giorni = differenza in giorni di calendario a Roma (`oggiRoma()`);
  - `scaduta` se giorni < 0, `in_scadenza` se 0–30, `attiva` altrimenti.
- `daSollecitare(socio, ultimoSollecito, oggi)`: stato `in_scadenza` o `scaduta` e nessun sollecito negli ultimi 14 giorni.
- La scadenza nel Libro Soci non dovrebbe mai mancare (Matteo, 13 dicembre 2026): quando manca, il riepilogo della
  sincronizzazione e l'elenco soci mostrano un avviso con i numeri di tessera da sistemare nel foglio, e la riga mostra
  il 31 dicembre con l'etichetta "provvisoria". Se manca proprio la colonna, il riepilogo lo dice.
- Le stesse funzioni servono al cruscotto, ai filtri, agli avvisi dell'uscita e ai test.

## Dati del direttivo sul socio

- Tabella `schede_soci` (una riga per socio, creata al primo salvataggio con `INSERT … ON CONFLICT DO UPDATE`):
  tessera preparata / consegnata, nota, chi e quando. "Consegnata" implica "Preparata" (lo impone la rotta);
  togliere "Preparata" toglie anche "Consegnata".
- Tabella `solleciti`: una riga per sollecito (`whatsapp`, `telegram`, `email`, `voce`, `email_gruppo`).
- `utenti.ritrovo_abituale` (testo breve, `testo()` a 80 caratteri) e `utenti.passaggio_abituale` (id del socio con
  cui viaggia di solito).
- `GET /api/admin/soci` aggiunge `scadenza`, i campi di `schede_soci`, ultimo sollecito (data, canale, autore) con
  una sola query (`LEFT JOIN` e sottoquery sull'ultimo sollecito): nessuna chiamata per socio.

## Rotte nuove (tutte sotto `/api/admin/`, quindi solo direttivo)

| Rotta | Cosa fa |
|---|---|
| `POST /api/admin/soci/:id/scheda` | spunte tessera, nota, ritrovo e passaggio abituali |
| `GET /api/admin/soci/:id/curriculum` | uscite fatte sul sito + presenze del foglio Wrapped (se configurato) |
| `POST /api/admin/soci/:id/solleciti` | registra un sollecito `{ canale }` |
| `POST /api/admin/solleciti/gruppo` | registra un sollecito `email_gruppo` per una lista di id (max 500) |
| `POST /api/admin/iscrizioni/:id/direttivo` | conferma, nota del direttivo, disdetto, partenza, passaggio |
| `POST /api/admin/eventi/:id/stato` | `''`, `rimandata`, `annullata` |
| `GET /api/admin/eventi/:id/avvisi` | avvisi calcolati sull'uscita |
| `GET /api/admin/statistiche?anno=` | dati del foglio Wrapped (cache 15 minuti) |
| `GET /api/admin/statistiche/mancanti` | uscite passate del sito non presenti nel foglio |
| `POST /api/admin/statistiche/aggiungi` | scrive nel foglio le righe confermate dal direttivo |
| `GET /api/admin/assistente?…filtri` | percorsi con punteggio e motivazioni (schede in cache 15 minuti) |
| `GET /api/admin/registro?prima=` | registro delle modifiche, 100 righe per pagina |
| `GET /api/admin/novita?dal=` | conteggi e titoli delle novità dopo un istante (per la campanella) |

Tutti i testi in ingresso passano da `testo()`, tutte le query da `prepare().bind()`. Ogni rotta che modifica scrive
una riga nel registro nella stessa `batch` della modifica.

`GET /api/admin/eventi/:id/iscritti` aggiunge `confermato`, `nota_direttivo`, `disdetto`, `partenza`, `passaggio_id`,
`uscite_fatte` e, per i soci, stato tessera e tessera cartacea. Il socio che legge le proprie iscrizioni non riceve mai
`nota_direttivo`.

## Uscite rimandate o annullate

`eventi.stato` (`''` | `rimandata` | `annullata`). Un'uscita con stato non vuoto: etichetta in tutte le liste,
iscrizioni chiuse, esclusa da `uscite_fatte`, curriculum, statistiche e "uscite mancanti"; per l'assistente conta come
"da recuperare". Il cartello pubblico mostra lo stato.

## Uscite fatte e curriculum

Chi è segnato come disdetto non occupa più un posto: i conteggi dei posti (sito, lista d'attesa, pannello) escludono i
disdetti e il suo posto passa subito al primo in coda, come quando si toglie l'iscrizione. Annullare la disdetta lo
riporta tra gli iscritti anche se nel frattempo l'uscita si è riempita.

Un'iscrizione conta come uscita fatta se: uscita passata, `eventi.stato = ''`, `in_attesa = 0`, `disdetto IS NULL` e,
quando il direttivo ha confermato almeno un iscritto di quell'uscita, solo se `confermato = 1` (le uscite vecchie,
senza conferme, contano tutti gli iscritti). Per gli ospiti il conteggio si fa per email sulle iscrizioni ancora
conservate (12 mesi), ed è scritto così nella colonna.

## Avvisi dell'uscita

Calcolati al volo sugli iscritti attivi (non in coda, non disdetti):
- socio con tessera *Scaduta* o con scadenza prima della data dell'uscita;
- ospite la cui email è di un socio (attivo: "è socio, iscritto come ospite"; disattivato: "ex socio");
- iscritto senza email (solo ospiti; i soci l'email ce l'hanno);
- socio con tessera cartacea non ancora consegnata.

## Comunicazioni

- **CCN**: email uniche degli iscritti attivi; "Copia" negli appunti; "Apri in posta" con `mailto:?bcc=…&subject=&body=`.
  Oltre circa 1500 caratteri gli indirizzi vengono copiati e la posta si apre senza destinatari, con l'invito a
  incollarli in CCN (stesso limite della vecchia app).
- **Telegram**: `https://t.me/share/url?url=<pagina uscita>&text=<testo>`.
- **Modelli**: annullamento e informazioni utili, con titolo, data, ora e ritrovo dell'uscita; modificabili prima di copiare.
- **WhatsApp e telefono**: numero normalizzato da `normalizzaTelefono()` in `src/shared/`: tolti spazi e simboli, `00`
  diventa `+`, un cellulare italiano di 10 cifre che inizia con 3 prende `39`; sotto le 8 cifre niente WhatsApp e Telegram.
  Link `https://wa.me/<numero>?text=` e `https://t.me/+<numero>`.

## Equipaggi delle auto

Funzione pura `formaEquipaggi(iscritti)` in `src/shared/auto.ts`:
1. chi ha `partenza = 1` va nel gruppo "Direttamente alla partenza" (se guida, la sua auto parte da lì);
2. ogni iscritto con `auto = 1` è un autista con `posti_auto` posti (massimo 4 passeggeri: auto da 5);
3. prima si rispettano `passaggio_id` dell'uscita e poi `passaggio_abituale` del socio, se l'autista c'è e ha posto;
4. gli altri si distribuiscono riempiendo per primo l'autista con meno passeggeri (auto equilibrate), a parità
   l'ordine di iscrizione;
5. chi resta senza posto finisce in "Senza passaggio" e il riepilogo lo segnala.
Il risultato non si salva: si ricalcola a ogni apertura, così segue iscrizioni e disdette. "Copia per il gruppo" produce
un testo semplice (ritrovo, ora, auto con autista e passeggeri) senza telefoni.

## Statistiche (foglio Wrapped)

- Lettura con l'account di servizio esistente (`GOOGLE_SA_EMAIL`, `GOOGLE_SA_KEY`) e `FOGLIO_STATISTICHE_ID`; schede
  il cui nome inizia con `DatiEscursioni` seguito da un anno. Righe `Socio | =UPPER(A) | Data | NomeEscursione | Ore | Km | Dislivello`.
  Numeri con la virgola accettati; righe con "rimandata" o "annullata" nel nome escluse.
- Risultato in `caches.default` per 15 minuti (come `consumi.ts`); "Aggiorna" lo rilegge.
- **Uscite mancanti**: uscite del sito passate, `stato = ''`, tipo `escursione`, senza una riga del foglio con la stessa
  data e un nome simile (confronto normalizzato). **Aggiungi al foglio**: anteprima con i confermati (o tutti gli iscritti
  se nessuno è confermato), campi per aggiungere presenti senza iscrizione, ore, km e dislivello precompilati
  dall'uscita; i nomi già presenti nel foglio si riusano con la loro grafia (confronto senza maiuscole e accenti); la
  scrittura (`values:append` nella scheda dell'anno) parte solo dopo conferma. Se la scheda dell'anno non esiste, il
  sito lo dice e non la crea.
- Grafico delle presenze per uscita: SVG a barre fatto a mano, colori da `DESIGN.md`.

## Assistente prossima uscita

- `FOGLIO_SCHEDE_ID`, sola lettura, cache 15 minuti. Colonne riconosciute per titolo (nome, difficoltà, dislivello,
  durata con minuti, quota massima, ritrovo, descrizione), stesso percorso su più anni unito per nome.
- Punteggio in `src/shared/assistente.ts`, funzione pura con le stesse regole della vecchia app (stagione e quota, tempo
  dall'ultima volta, partecipazione media, varietà di difficoltà, +20 da recuperare), limitato a 0–100, con l'elenco
  delle motivazioni. Le uscite passate e future vengono dal sito (eventi) e dal foglio Wrapped se c'è.
- Alias dei punti di ritrovo in una costante del file, come `ritrovoAlias` della vecchia app.

## Registro e notifiche

- `registro_direttivo`: `azione` (per esempio `tessera`, `nota`, `sollecito`, `conferma`, `disdetto`, `stato_uscita`,
  `foglio_statistiche`), `oggetto` leggibile ("Mario Rossi", "Uscita 12/01 Pania"), `dettaglio` breve. Nessun contenuto
  delle note nel registro: solo "nota modificata".
- La pulizia giornaliera cancella solleciti e righe del registro più vecchi di 24 mesi.
- **Campanella**: nel pannello direttivo, permesso delle notifiche chiesto al clic. Ogni 3 minuti (solo con la pagina
  aperta) `GET /api/admin/novita?dal=<ultimo controllo>`; per ogni novità `registration.showNotification()` dal service
  worker con un testo senza dati personali oltre al nome ("Nuova iscrizione a Pania: Mario R., 12 iscritti").
  Sul dispositivo resta solo l'istante dell'ultimo controllo in `localStorage`, che il logout cancella: niente dati del
  pannello in cache, come chiede la spec `pwa`.

## Copia sui Fogli Google

Matteo (13 dicembre 2026) vuole D1 come base e una copia leggibile sui Fogli, restando vicini alla vecchia app.

- **Dove**: il file della vecchia app (*NON TOCCARE - DATABASE APP DI GESTIONE*), secret `FOGLIO_DIRETTIVO_ID`,
  condiviso in modifica con l'account di servizio esistente. Il sito scrive solo in schede sue, con le **stesse
  colonne** della vecchia app e il prefisso `Sito_`: `Sito_Tessere`, `Sito_Note`, `Sito_Solleciti`,
  `Sito_Conferme_Escursioni` (più `partenza` e `passaggio`) e `Sito_Log`, più `Sito_Info` con l'ora dell'ultima copia
  e la scritta "copia automatica dal sito, le modifiche fatte qui vengono sovrascritte". Le schede della vecchia app
  non si toccano: finché la vecchia app è accesa ci scrive lei, e scrivere tutti e due nelle stesse righe le
  rovinerebbe. Spenta la vecchia app, restano come archivio.
- **Come**: copia **completa** delle schede (`values:batchClear` e `values:batchUpdate`, 3 richieste con il token),
  non righe aggiunte una alla volta: se una copia salta, la successiva rimette tutto a posto da sola, senza doppioni
  né buchi. Il registro copiato è quello dei 24 mesi già conservati in D1.
- **Quando**: dopo ogni salvataggio del direttivo, con `waitUntil` (la risposta non aspetta Google); se l'ultima copia
  è di meno di 60 secondi fa si segna solo che ne serve un'altra. La pulizia oraria già esistente fa la copia se è
  rimasta in sospeso o se l'ultima è fallita.
- **Se Google non risponde**: il dato è già salvato in D1, il direttivo non perde nulla. Esito e ora dell'ultima copia
  riuscita in `impostazioni` (`copia_fogli_esito`); la scheda Foglio soci mostra "Ultima copia sui Fogli: ..." e un
  avviso se l'ultima riuscita è di più di un giorno fa. Pulsante *Copia ora*.
- **Mai riletto**: il sito non legge la copia. Chi corregge a mano una riga la vede sparire alla copia successiva:
  le correzioni si fanno dal pannello.
- **Senza `FOGLIO_DIRETTIVO_ID`** la copia è spenta e la scheda lo dice.

## Passaggio dalla vecchia app

- `POST /api/admin/vecchia-app/anteprima` legge `Tessere`, `Note` e `Solleciti` della vecchia app e abbina le righe ai
  soci per numero di tessera (`utenti.numero_tessera`, gruppo 1), poi per cognome e nome. Restituisce cosa verrebbe
  importato e le righe senza abbinamento.
- `POST /api/admin/vecchia-app/importa` salva solo dove il sito non ha già un dato (spunte e nota della scheda vuote,
  solleciti con la stessa data e canale non ripetuti) e lascia una voce nel registro.
- Conferme, note degli iscritti e impostazioni delle auto riguardano uscite nate nei Google Form, che nel sito non
  esistono: restano consultabili nel foglio e non si importano.
- Uso previsto: il giorno in cui il direttivo passa al sito si importa, poi la vecchia app si spegne, così non ci sono
  due versioni dei dati che divergono.

## Tema e scorciatoie

- Variabili CSS per i colori già usate in `stili.css`: si aggiunge un insieme scuro sotto `[data-tema="scuro"]` e
  `@media (prefers-color-scheme: dark)` per *automatico*. Pulsante nel menu, scelta in `localStorage`. Il bordeaux
  resta il colore del marchio (schiarito dove serve per il contrasto).
- `/` mette il cursore nella ricerca della scheda aperta, `Esc` chiude le finestre modali.

## Anteprima e test

- Server finto `src/app/anteprima/server.ts`: soci con tutti gli stati, solleciti, note, conferme, disdette, uscite
  rimandate, statistiche e schede tecniche di esempio (dati inventati).
- `tests/api/` per ogni rotta nuova (403 ai soci compreso); test unitari per `statoTessera`, `daSollecitare`,
  `normalizzaTelefono`, `formaEquipaggi`, punteggio dell'assistente, lettura del foglio Wrapped; e2e per cruscotto e
  filtri, scheda socio, sollecito, conferma e disdetta.

## Alternative scartate

- **Foglio "database" come fonte, come nella vecchia app**: doppia fonte di verità e scritture dal browser; D1 è già
  la base del sito e il foglio ne riceve solo una copia.
- **Copia riga per riga nelle schede della vecchia app**: più vicina al vecchio funzionamento, ma con la vecchia app
  ancora accesa le due scritture si sovrapporrebbero, e un errore di rete lascerebbe buchi da ricucire a mano.
- **Statistiche calcolate solo dal sito**: il foglio Wrapped ha anni di presenze che il sito non ha e Matteo lo vuole
  continuare a modificare a mano.
- **Web Push**: richiede chiavi VAPID e cifratura dei messaggi; si valuterà in una change a parte.
