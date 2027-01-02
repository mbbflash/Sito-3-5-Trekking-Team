# Changelog

Tutte le versioni del sito andate online, dalla più recente, con chi ha creato ogni modifica (nome GitHub).

Come si leggono i numeri, per esempio 1.18.3:

- il **primo** cambia per le trasformazioni grosse; la 1.0.0 è il passaggio su trequintitrekking.it;
- il **secondo** cambia quando arriva almeno una novità;
- il **terzo** cambia quando ci sono solo correzioni e miglioramenti.

Il quiz della serata si pubblica insieme al sito ma ha un numero suo, con le stesse regole, che sale solo quando cambia il
quiz. Le sue voci iniziano con "Quiz:" e la versione che le contiene dice quale quiz è uscito. La 0.1.0 è quella nata su
quiz.trequintitrekking.it; la 1.0.0 arriverà con la prima serata giocata.

Fino alla 1.18.3 il sito mostrava data e codice, per esempio `2026.12.26-da8be6c`: qui sotto ogni versione riporta il nome
di allora. Le prime, 0.x, sono quelle di prova su beta.trequintitrekking.it. Le date sono in ora italiana.

Questo file si aggiorna con `npm run versione` quando si prepara una pubblicazione, non nelle altre PR. L'elenco di ogni
singola PR, con le righe cambiate, è in [REGISTRO.md](https://github.com/mbbflash/Sito-3-5-Trekking-Team/blob/registro/REGISTRO.md).

## 1.23.0 (2 gennaio 2027)

Le uscite pubblicate possono finire nel Google Calendar del direttivo, il limite delle email si cambia dal pannello e gli avvisi di errore si capiscono meglio.

### Novità

- Calendario del direttivo: ogni uscita pubblicata diventa un evento in Google Calendar con l'invito agli indirizzi scritti in Impostazioni, e si aggiorna da sola. Parte solo dopo aver indicato il calendario nel pannello ([#356](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/356)) · [mbbflash]
- Limite delle email: il direttivo vede quante ne sono partite nelle ultime 24 ore e cambia il limite da Impostazioni, tra 200 e 450; di partenza resta 400 ([#353](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/353), [#354](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/354), [#355](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/355)) · [mbbflash]

### Correzioni e miglioramenti

- Avvisi di errore del sito: non arrivano più quando a un visitatore manca solo la connessione, e gli errori del browser più comuni hanno una breve spiegazione. Nelle Statistiche, da telefono, la data del gradimento resta su una riga ([#360](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/360)) · [mbbflash]

## 1.22.1 (27 dicembre 2026)

In Avvisi tecnici nomi e spiegazioni delle chiavi stanno tutti nel database.

### Correzioni e miglioramenti

- Avvisi tecnici: nomi e spiegazioni si leggono solo dal database. I testi di oggi ci passano da soli e quello che il direttivo ha già scritto resta; non ci sono più i pulsanti per tornare al testo di partenza e per rimettere le voci tolte ([#351](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/351)) · [mbbflash]

## 1.22.0 (27 dicembre 2026)

In Avvisi tecnici il direttivo legge e modifica a cosa serve ogni chiave del sito.

### Novità

- Avvisi tecnici: per ogni chiave e impostazione riservata del sito si legge a cosa serve, dove è salvata e come si rinnova; il direttivo può cambiare le spiegazioni e aggiungere o togliere voci, senza mai scrivere i valori ([#348](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/348), [#349](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/349)) · [mbbflash]

## 1.21.0 (27 dicembre 2026)

Il sito avvisa per email prima che scadano le sue chiavi di servizio.

### Novità

- Avvisi tecnici: il direttivo riceve un'email circa un mese e una settimana prima che scada una chiave del sito, e sceglie dalle Impostazioni a chi arrivano questi avvisi, quelli sugli errori e il riepilogo del lunedì ([#344](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/344)) · [mbbflash]

### Dietro le quinte

- Le anteprime delle modifiche usano una chiave propria, con meno permessi ([#339](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/339)) · [mbbflash]
- Aggiornate le istruzioni per gli assistenti AI che lavorano al codice, OpenSpec e Impeccable ([#342](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/342), [#343](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/343)) · [mbbflash]

## 1.20.2 (27 dicembre 2026)

Gli assistenti AI con il collegamento scaduto o tolto chiedono di ricollegarsi.

### Correzioni e miglioramenti

- Un assistente AI con il collegamento scaduto o tolto, o di chi non è più nel direttivo, riceve il motivo e chiede di ricollegarsi, invece di riprovare a vuoto ([#336](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/336)) · [mbbflash]

## 1.20.1 (27 dicembre 2026)

Risposta chiara agli assistenti AI quando il connettore è spento.

### Correzioni e miglioramenti

- Connettore per assistenti AI: da spento lo dice chiaramente e gli assistenti già collegati non riprovano più di continuo ([#331](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/331)) · [mbbflash]

## 1.20.0 (27 dicembre 2026)

Revisione completa del sito: dati, email ed editor più affidabili.

Con il quiz 0.2.0.

### Novità

- Quiz: numero di versione suo in fondo alle pagine del quiz ([#304](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/304)) · [mbbflash]

### Correzioni e miglioramenti

- Email in attesa conservate se Gmail è fermo o ha superato il limite di invii; ripartono da sole ([#307](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/307), [#321](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/321)) · [mbbflash]
- Dati dei soci coerenti anche quando un salvataggio si ferma a metà ([#308](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/308)) · [mbbflash]
- Unendo due righe della stessa persona restano le sue scelte; nel pannello del direttivo gli errori si vedono come errori ([#324](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/324)) · [mbbflash]
- Pagina dell'uscita sempre aggiornata su ritrovo e orario, e senza il pulsante Iscriviti a iscrizioni chiuse ([#309](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/309)) · [mbbflash]
- Chi modifica un'uscita non cancella più il lavoro salvato intanto da un'altra persona ([#314](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/314), [#320](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/320)) · [mbbflash]
- Editor delle pagine: bozze degli altri conservate, link che tengono le loro parole, tema scuro leggibile ([#315](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/315), [#322](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/322)) · [mbbflash]
- Con poco segnale o con la memoria del telefono piena il sito continua a mostrare eventi e pagine ([#311](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/311), [#323](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/323)) · [mbbflash]
- Messaggi di errore più chiari in ricevute, modulo di adesione, post social e calendario del mese ([#313](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/313), [#316](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/316), [#326](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/326)) · [mbbflash]
- Quiz: le domande caricate dal foglio compaiono subito, anche nella partita già aperta ([#312](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/312), [#327](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/327)) · [mbbflash]
- Quiz: avviso prima di lasciare domande non salvate, e foglio delle domande che non resta mai vuoto ([#325](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/325)) · [mbbflash]
- Il vecchio cookie di accesso non vale più; chi non apre il sito dal 22 dicembre deve rifare il login ([#328](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/328)) · [mbbflash]
- Testi allineati su chi può partecipare e sull'email che arriva dopo l'adesione ([#329](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/329)) · [mbbflash]

### Dietro le quinte

- Via le importazioni ormai finite e il collegamento all'archivio dei file precedente ([#310](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/310), [#319](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/319)) · [mbbflash]
- Guida Ponytail per gli assistenti AI, e tolta quella chiamata Humanizer ([#305](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/305), [#306](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/306)) · [mbbflash]

## 1.19.0 (26 dicembre 2026)

Versioni leggibili e changelog con gli autori.

### Novità

- Numero di versione leggibile in fondo al sito e changelog con chi ha creato ogni modifica ([#301](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/301)) · [mbbflash]

## 1.18.3 (26 dicembre 2026)

Calendario sempre aggiornato e componenti alle ultime versioni.

Pubblicata come [v2026.12.26-da8be6c](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.26-da8be6c), commit `da8be6c`.

### Correzioni e miglioramenti

- Le modifiche alle uscite tornano a comparire nel calendario entro pochi minuti ([#293](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/293)) · [mbbflash]

### Dietro le quinte

- Elenco dei componenti software allegato a ogni release ([#294](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/294)) · [mbbflash]
- Aggiornati librerie, strumenti di prova e automazioni ([#295](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/295), [#296](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/296), [#297](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/297), [#298](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/298), [#299](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/299)) · [mbbflash]

## 1.18.2 (24 dicembre 2026)

Sito e quiz più veloci.

Con il quiz 0.1.8.

Pubblicata come [v2026.12.24-edf1e1e](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.24-edf1e1e), commit `edf1e1e`.

### Correzioni e miglioramenti

- Pagine e area soci più rapide ([#289](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/289)) · [mbbflash]
- Quiz: più leggero con la sala piena ([#290](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/290)) · [mbbflash]
- Foto, stili e caratteri serviti più in fretta ([#287](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/287)) · [mbbflash]
- Lavori automatici e calendario più leggeri ([#288](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/288), [#291](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/291)) · [mbbflash]
- Nome aggiornato del cookie di accesso nell'informativa ([#283](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/283)) · [mbbflash]

### Dietro le quinte

- Archivio dei file nell'Unione Europea, come il database ([#286](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/286)) · [mbbflash]
- Guide Cloudflare obbligatorie per chi lavora sul server ([#285](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/285)) · [mbbflash]

## 1.18.1 (22 dicembre 2026)

Quiz più robusto.

Con il quiz 0.1.7.

Pubblicata come [v2026.12.22-15ca10c](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.22-15ca10c), commit `15ca10c`.

### Correzioni e miglioramenti

- Quiz: regge meglio errori, rientri e cambi di codice ([#281](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/281)) · [mbbflash]

## 1.18.0 (22 dicembre 2026)

Conferma del posto per gli ospiti e accessi più protetti.

Con il quiz 0.1.6.

Pubblicata come [v2026.12.22-272acb7](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.22-272acb7), commit `272acb7`.

### Novità

- L'ospite conferma il posto dall'email entro 48 ore ([#275](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/275)) · [mbbflash]

### Correzioni e miglioramenti

- Iscrizioni e presenze ferme dopo la partenza ([#279](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/279)) · [mbbflash]
- Chi viene disattivato resta disattivato e l'unione di due schede è più chiara ([#270](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/270)) · [mbbflash]
- Email tolte dal pannello che non tornano dal foglio soci ([#277](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/277)) · [mbbflash]
- Quota dei soci nuovi sull'anno giusto anche a Capodanno ([#267](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/267)) · [mbbflash]
- "Esci" toglie i dati della persona dal dispositivo ([#280](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/280)) · [mbbflash]
- Quiz: "Esci" toglie i dati dal dispositivo anche a chi conduce ([#280](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/280)) · [mbbflash]
- Accessi e moduli pubblici più protetti ([#269](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/269), [#273](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/273), [#274](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/274), [#276](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/276)) · [mbbflash]
- Più conferme e più riservatezza con gli assistenti AI ([#271](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/271), [#278](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/278)) · [mbbflash]

### Dietro le quinte

- Guide per gli assistenti AI su testi e sicurezza ([#263](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/263), [#264](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/264), [#266](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/266), [#268](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/268)) · [mbbflash]
- Strumenti di sviluppo aggiornati e automazioni più protette ([#265](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/265), [#272](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/272)) · [mbbflash]

## 1.17.1 (21 dicembre 2026)

Causale delle donazioni corretta.

Pubblicata come [v2026.12.21-f959533](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.21-f959533), commit `f959533`.

### Correzioni e miglioramenti

- Causale "Donazione liberale - CF - Nome Cognome" nella pagina Sostienici ([#262](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/262)) · [mbbflash]

## 1.17.0 (21 dicembre 2026)

Ricevute dal pannello del direttivo.

Pubblicata come [v2026.12.21-8169966](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.21-8169966), commit `8169966`.

### Novità

- Ricevute in PDF per donazioni e quote, numerate ogni anno ([#261](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/261)) · [mbbflash]

## 1.16.0 (20 dicembre 2026)

Pagina Sostienici e sito leggibile dagli assistenti AI.

Pubblicata come [v2026.12.20-74b694b](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.20-74b694b), commit `74b694b`.

### Novità

- Pagina "Sostienici" per le donazioni, da accendere dal pannello ([#258](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/258)) · [mbbflash]
- Pagine pubbliche leggibili da motori di ricerca e assistenti AI ([#259](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/259)) · [mbbflash]

## 1.15.1 (20 dicembre 2026)

Numeri della home più chiari.

Pubblicata come [v2026.12.20-ed63a37](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.20-ed63a37), commit `ed63a37`.

### Correzioni e miglioramenti

- Anno da cui contano escursioni e presenze ([#256](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/256)) · [mbbflash]

## 1.15.0 (20 dicembre 2026)

Nuovo menu da telefono.

Pubblicata come [v2026.12.20-e011d9a](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.20-e011d9a), commit `e011d9a`.

### Novità

- Barra in basso con Home, Eventi, Area soci, Associazione e Altro ([#255](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/255)) · [mbbflash]

## 1.14.0 (20 dicembre 2026)

Finestre e menu più accessibili, apertura più rapida.

Pubblicata come [v2026.12.20-3d92625](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.20-3d92625), commit `3d92625`.

### Novità

- Dissolvenza tra le pagine nell'app installata ([#254](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/254)) · [mbbflash]

### Correzioni e miglioramenti

- Finestre e menu nativi del browser, più facili da usare con la tastiera ([#248](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/248), [#250](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/250)) · [mbbflash]
- Foto in alto più veloce e niente lampo bianco con il tema scuro ([#249](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/249), [#251](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/251)) · [mbbflash]
- Interruttori più accessibili e titoli con gli a capo equilibrati ([#253](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/253)) · [mbbflash]

### Dietro le quinte

- Controllo in osservazione sul codice delle pagine ([#252](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/252)) · [mbbflash]
- Guide per gli assistenti AI sul codice delle pagine, aggiornate ogni mese ([#244](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/244), [#245](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/245), [#246](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/246), [#247](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/247)) · [mbbflash]

## 1.13.0 (18 dicembre 2026)

Uscite annullate e rimandate riconoscibili ovunque.

Pubblicata come [v2026.12.18-1acf33c](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.18-1acf33c), commit `1acf33c`.

### Novità

- Stato annullata o rimandata in home, schede, pagina dell'evento, area soci e calendario ([#243](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/243)) · [mbbflash]

## 1.12.1 (18 dicembre 2026)

Annullamenti più coerenti e permessi più solidi.

Pubblicata come [v2026.12.18-db5b5ac](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.18-db5b5ac), commit `db5b5ac`.

### Correzioni e miglioramenti

- Annullando o rinviando con una comunicazione cambia anche lo stato dell'uscita ([#236](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/236)) · [mbbflash]
- Controlli più stretti su permessi, link firmati e assistenti AI ([#234](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/234), [#235](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/235), [#237](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/237)) · [mbbflash]
- Fogli degli iscritti aggiornati solo quando serve ([#239](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/239)) · [mbbflash]

### Dietro le quinte

- Codice dell'interfaccia e stili riordinati, senza cambiamenti visibili ([#240](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/240), [#241](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/241)) · [mbbflash]

## 1.12.0 (18 dicembre 2026)

Gli assistenti AI del direttivo possono anche fare modifiche.

Pubblicata come [v2026.12.18-4f4678a](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.18-4f4678a), commit `4f4678a`.

### Novità

- Modifiche dagli assistenti AI, con annullamento e anteprima ([#232](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/232)) · [mbbflash]
- Azioni che non si annullano solo dopo la conferma di una persona nel sito ([#233](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/233)) · [mbbflash]

## 1.11.0 (18 dicembre 2026)

Storia animata dell'anno, primo collegamento con gli assistenti AI e grafica rifinita.

Pubblicata come [v2026.12.18-4567ab1](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.18-4567ab1), commit `4567ab1`.

### Novità

- "Il tuo anno con 3/5" come storia animata, con video da condividere ([#220](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/220)) · [mbbflash]
- Pannello del direttivo consultabile da Claude, ChatGPT e altri assistenti AI ([#224](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/224)) · [mbbflash]

### Correzioni e miglioramenti

- Tema scuro sistemato e un colore per ogni tipo di etichetta ([#225](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/225), [#226](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/226)) · [mbbflash]
- Campi e pulsanti più comodi, testi e numeri più leggibili ([#227](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/227), [#228](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/228)) · [mbbflash]
- Conferma per dare o togliere l'accesso al direttivo e funzioni divise in gruppi ([#229](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/229)) · [mbbflash]
- Rifiniture dell'area soci e delle pagine pubbliche ([#230](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/230), [#231](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/231)) · [mbbflash]

### Dietro le quinte

- Impaginazione controllata in automatico su tutte le schermate ([#223](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/223)) · [mbbflash]

## 1.10.0 (18 dicembre 2026)

Il sito funziona in montagna senza segnale.

Pubblicata come [v2026.12.18-a371f4e](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.18-a371f4e), commit `a371f4e`.

### Novità

- Pagina e traccia dell'uscita senza rete, con "Dove sono?" sul percorso ([#221](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/221)) · [mbbflash]
- Presenze in diretta al ritrovo tra i telefoni del direttivo ([#222](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/222)) · [mbbflash]

## 1.9.1 (17 dicembre 2026)

Corretto l'elenco delle pagine nel pannello del direttivo.

Pubblicata come [v2026.12.17-0399667](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.17-0399667), commit `0399667`.

### Correzioni e miglioramenti

- Elenco delle pagine del sito di nuovo largo ([#219](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/219)) · [mbbflash]

## 1.9.0 (17 dicembre 2026)

Area soci compatta e curiosità firmate dalla guida.

Pubblicata come [v2026.12.17-5df0073](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.17-5df0073), commit `5df0073`.

### Novità

- Area soci più corta, con la nuova pagina Traguardi ([#218](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/218)) · [mattia307]
- Firma della guida, con il suo logo, su curiosità, caroselli e consigli ([#216](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/216), [#217](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/217)) · [mattia307]

## 1.8.0 (17 dicembre 2026)

Generatore di post per i social.

Pubblicata come [v2026.12.17-799cc51](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.17-799cc51), commit `799cc51`.

### Novità

- Annunci, caroselli, curiosità e consigli pronti da pubblicare ([#215](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/215)) · [mattia307]

### Correzioni e miglioramenti

- Uscite senza doppioni ed elenchi corti nel pannello del direttivo ([#214](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/214)) · [mattia307]

## 1.7.0 (17 dicembre 2026)

Pannello del direttivo più snello.

Pubblicata come [v2026.12.17-3942992](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.17-3942992), commit `3942992`.

### Novità

- Pannello del direttivo in quattro gruppi, con la prossima uscita in evidenza ([#198](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/198)) · [mattia307]

## 1.6.1 (17 dicembre 2026)

Correzioni dalla revisione completa del codice.

Con il quiz 0.1.5.

Pubblicata come [v2026.12.17-5c24b06](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.17-5c24b06), commit `5c24b06`.

### Correzioni e miglioramenti

- L'ultimo posto va a una persona sola anche se ci si iscrive insieme ([#197](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/197)) · [mbbflash]
- Quello che si scrive nei moduli non si perde più ([#201](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/201)) · [mbbflash]
- Quiz: più difficile da imbrogliare ([#202](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/202)) · [mbbflash]
- Date e ore giuste nel calendario e con il fuso di Roma ([#203](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/203)) · [mbbflash]
- Import dello storico delle presenze più preciso ([#205](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/205)) · [mbbflash]
- Ricerche del database più veloci ([#204](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/204)) · [mbbflash]
- Rifiniture su foto caricate, link, errori ed email ([#210](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/210)) · [mbbflash]

### Dietro le quinte

- Test più severi e commenti del codice corretti ([#206](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/206), [#207](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/207)) · [mbbflash]

## 1.6.0 (16 dicembre 2026)

Calendario del mese per i social e uscite più rapide da creare.

Pubblicata come [v2026.12.16-313ed54](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.16-313ed54), commit `313ed54`.

### Novità

- Calendario del mese per Instagram e Telegram ([#200](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/200)) · [mattia307]
- Nuova uscita compilata tutta dalle caselle, pagina compresa ([#199](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/199)) · [mattia307]

### Correzioni e miglioramenti

- Pulsante "Importa in Google, Apple, Outlook" nella pagina Eventi ([#188](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/188)) · [petrux8]
- Testi più chiari per alcuni pulsanti ([#191](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/191), [#193](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/193)) · [mbbflash]
- Accessi e pagine pubbliche più protetti ([#189](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/189), [#190](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/190)) · [mbbflash]
- Nessuna disattivazione di massa se il foglio soci è letto male ([#192](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/192)) · [mbbflash]
- Scritture nei fogli Google e invio delle email più affidabili ([#194](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/194), [#196](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/196)) · [mbbflash]

### Dietro le quinte

- Pubblicazione più protetta ([#195](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/195)) · [mbbflash]

## 1.5.0 (15 dicembre 2026)

Giorno dell'uscita, avvisi di apertura iscrizioni e idee da votare.

Pubblicata come [v2026.12.15-0221e91](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.15-0221e91), commit `0221e91`.

### Novità

- Scheda "Il giorno dell'uscita" con la lista dello zaino ([#181](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/181)) · [mbbflash]
- Data di apertura delle iscrizioni e "Avvisami per email" ([#185](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/185)) · [mbbflash]
- Filtri nella pagina Eventi ([#186](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/186)) · [mbbflash]
- Idee dei soci da votare, scelta delle email, diario e "Porta un amico" ([#183](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/183)) · [mbbflash]
- Decorazioni di stagione e aspetto del sito a scelta ([#180](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/180)) · [mbbflash]
- Presenze scritte dal sito nel foglio Wrapped ([#175](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/175)) · [mbbflash]

### Correzioni e miglioramenti

- Presenze da segnare già la mattina dell'uscita ([#178](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/178)) · [mbbflash]
- Prima pagina e foto più leggere ([#179](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/179), [#182](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/182)) · [mbbflash]

### Dietro le quinte

- Peso del sito sorvegliato ([#184](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/184)) · [mbbflash]

## 1.4.0 (15 dicembre 2026)

Livelli, badge e sfide per i soci.

Con il quiz 0.1.4.

Pubblicata come [v2026.12.15-c05f63a](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.15-c05f63a), commit `c05f63a`.

### Novità

- Livelli, badge, sfide dell'anno e obiettivo di gruppo ([#169](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/169)) · [mbbflash]
- Comunicazioni ai partecipanti inviate dal sito, con storico ([#176](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/176)) · [mbbflash]

### Correzioni e miglioramenti

- Registro delle presenze più chiaro, con promemoria al direttivo ([#166](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/166)) · [mbbflash]
- Conferma del sito prima di ogni azione che non si annulla ([#168](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/168)) · [mbbflash]
- Quiz: conferma prima delle azioni che non si annullano ([#168](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/168)) · [mbbflash]
- Email degli avvisi più rapide ([#174](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/174)) · [mbbflash]

## 1.3.0 (15 dicembre 2026)

Email di conferma, pagina dell'evento più completa e riepilogo dell'anno.

Pubblicata come [v2026.12.15-d48b169](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.15-d48b169), commit `d48b169`.

### Novità

- Email di conferma per iscrizioni e adesioni, con promemoria la sera prima ([#161](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/161)) · [mbbflash]
- Calendario, mappa del ritrovo e condivisione nella pagina dell'evento ([#155](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/155)) · [mbbflash]
- Traccia GPX con profilo altimetrico ([#167](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/167)) · [mbbflash]
- Calendario personale del socio ([#158](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/158)) · [mbbflash]
- Guida "La tua prima uscita", con versioni per stagione ([#159](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/159)) · [mbbflash]
- "Il tuo anno con 3/5", con immagine da condividere ([#157](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/157)) · [mbbflash]
- Voto anonimo dopo le uscite ([#163](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/163)) · [mbbflash]
- Rinnovo della tessera con la ricevuta e pagamento PayPal da accendere ([#153](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/153)) · [mbbflash]
- Foto non usate da trovare ed eliminare ([#170](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/170)) · [mbbflash]
- Registro degli errori del sito e riepilogo settimanale per il direttivo ([#173](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/173)) · [mbbflash]

### Correzioni e miglioramenti

- Moduli pubblici protetti dagli invii automatici ([#156](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/156)) · [mbbflash]
- Sessioni con scadenza ed elenco dei dispositivi collegati ([#171](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/171)) · [mbbflash]
- "Sei iscritto" nel riquadro del prossimo evento ([#165](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/165)) · [mbbflash]
- Motivo preciso quando Google rifiuta un foglio o una copia di sicurezza ([#160](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/160), [#164](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/164)) · [mbbflash]
- Km e dislivello dello storico anche negli eventi d'archivio ([#172](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/172)) · [mbbflash]

### Dietro le quinte

- Pulizia della repo ([#162](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/162)) · [mbbflash]

## 1.2.0 (15 dicembre 2026)

Email agli iscritti, nuovi soci nel Libro Soci e anteprime dei link.

Pubblicata come [v2026.12.15-b213c41](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.15-b213c41), commit `b213c41`.

### Novità

- Email a chi subentra dalla lista d'attesa e agli iscritti se un'uscita cambia ([#151](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/151)) · [mbbflash]
- Nuovi soci scritti nel Libro Soci con il numero di tessera ([#141](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/141)) · [mbbflash]
- Import dello storico delle presenze da un foglio Google ([#145](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/145)) · [mbbflash]
- Titolo e anteprima di ogni pagina quando si condivide un link, dati per Google ([#144](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/144)) · [mbbflash]
- Foglio degli iscritti da creare o aprire dalla finestra degli iscritti ([#147](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/147)) · [mbbflash]

### Correzioni e miglioramenti

- Titolo e descrizione della home riscritti ([#146](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/146)) · [mbbflash]
- La pagina resta ferma quando si apre una finestra ([#148](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/148)) · [mbbflash]
- "Compila con Google" torna a funzionare ([#150](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/150)) · [mbbflash]

### Dietro le quinte

- Statistiche di visita anonime e informativa aggiornata ([#149](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/149)) · [mbbflash]

## 1.1.0 (14 dicembre 2026)

Copia di sicurezza settimanale e pagine più veloci.

Pubblicata come [v2026.12.14-f8056ed](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.14-f8056ed), commit `f8056ed`.

### Novità

- Copia completa del database ogni settimana, anche nel Drive dell'associazione ([#139](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/139)) · [mbbflash]

### Correzioni e miglioramenti

- Socio in regola secondo la scadenza della tessera ([#142](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/142)) · [mbbflash]
- Fogli degli iscritti simili a quelli dei vecchi moduli ([#143](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/143)) · [mbbflash]
- Home e pagine pubbliche più veloci da aprire ([#137](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/137)) · [mbbflash]
- Traguardi del socio chiamati eventi ([#138](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/138)) · [mbbflash]

## 1.0.0 (14 dicembre 2026)

Il sito nuovo arriva su trequintitrekking.it.

Pubblicata come [v2026.12.14-9146c19](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.14-9146c19), commit `9146c19`.

### Novità

- Sito nuovo su trequintitrekking.it, con il vecchio consultabile su old.trequintitrekking.it ([#134](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/134)) · [mbbflash]
- Uscite diventa Eventi, con i vecchi link ancora validi ([#135](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/135)) · [mbbflash]

## 0.19.0 (14 dicembre 2026)

Testi delle uscite più facili da completare.

Pubblicata come [v2026.12.14-5b10788](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.14-5b10788), commit `5b10788`.

### Novità

- Testi mancanti della nuova uscita da scrivere nell'ultimo passo e segnati nell'editor ([#133](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/133)) · [mbbflash]

## 0.18.1 (14 dicembre 2026)

Email più chiare.

Pubblicata come [v2026.12.14-f05dc8f](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.14-f05dc8f), commit `f05dc8f`.

### Correzioni e miglioramenti

- Mittente "3/5 Trekking Team" e nota che l'email è automatica ([#132](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/132)) · [mbbflash]
- Errore più preciso quando la chiave delle email non è valida ([#131](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/131)) · [mbbflash]

## 0.18.0 (14 dicembre 2026)

Fogli Google degli iscritti e iscrizione più diretta.

Pubblicata come [v2026.12.14-c845f38](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.14-c845f38), commit `c845f38`.

### Novità

- Un foglio Google degli iscritti per ogni uscita, aggiornato da solo ([#119](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/119)) · [mbbflash]
- Email inviate da Gmail dell'associazione ([#122](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/122)) · [mbbflash]
- Email di prova dal pannello del direttivo ([#129](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/129)) · [mbbflash]

### Correzioni e miglioramenti

- "Iscriviti" apre subito il modulo dell'uscita ([#120](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/120)) · [mbbflash]
- Disdette visibili e nessuno bloccato in coda se si spegne la lista d'attesa ([#124](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/124)) · [mbbflash]
- Interruttore del pulsante Quiz che resta spento, spostato in Pagine del sito ([#127](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/127), [#128](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/128)) · [mbbflash]
- Copertine social con la foto più libera ([#130](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/130)) · [mattia307]

### Dietro le quinte

- Ogni proposta parte da una fase di ragionamento ([#125](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/125)) · [mbbflash]

## 0.17.0 (14 dicembre 2026)

Testo per Telegram insieme alla copertina.

Pubblicata come [v2026.12.14-a6df3c9](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.14-a6df3c9), commit `a6df3c9`.

### Novità

- Testo pronto per Telegram, breve, e scelta della foto dal telefono ([#121](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/121), [#123](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/123)) · [mattia307]

## 0.16.0 (14 dicembre 2026)

Copertine per i social.

Pubblicata come [v2026.12.14-d682d2e](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.14-d682d2e), commit `d682d2e`.

### Novità

- Copertine delle uscite per post e storie Instagram ([#118](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/118)) · [mattia307]

## 0.15.0 (14 dicembre 2026)

Editor di tutte le pagine del sito, uscite guidate e area del socio più ricca.

Pubblicata come [v2026.12.14-31b780e](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.14-31b780e), commit `31b780e`.

### Novità

- Pagine del sito modificabili dal direttivo con un editor visuale ([#101](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/101), [#107](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/107)) · [mbbflash]
- Storico delle versioni delle pagine, con confronto e ripristino ([#111](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/111)) · [mbbflash]
- Nuova uscita guidata in quattro passi ([#103](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/103)) · [mbbflash]
- "Compila AICS" per inserire i nuovi soci sul portale dell'assicurazione ([#104](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/104)) · [mbbflash]
- Storico del socio con km, dislivello, traguardi e compagni di viaggio ([#108](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/108), [#109](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/109)) · [mbbflash]
- Avatar da escursionista ([#112](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/112)) · [mbbflash]
- Preferenze per le auto e contatto di emergenza ([#114](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/114)) · [mbbflash]
- Scarico dei propri dati e richieste sui dati personali ([#116](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/116)) · [mbbflash]

### Correzioni e miglioramenti

- Registro della vecchia app con i nomi di soci e autori delle modifiche ([#99](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/99)) · [mbbflash]
- Elenco soci più leggibile ([#102](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/102)) · [mbbflash]
- Rifiniture grafiche in tutto il sito, anche nel tema scuro ([#110](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/110), [#115](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/115), [#117](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/117)) · [mbbflash]

### Dietro le quinte

- Guida di design Impeccable, obbligatoria per le modifiche alla grafica ([#106](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/106), [#113](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/113)) · [mbbflash]

## 0.14.0 (14 dicembre 2026)

Storico della vecchia app nel Registro del direttivo.

Pubblicata come [v2026.12.14-41e028f](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.14-41e028f), commit `41e028f`.

### Novità

- Import nel Registro delle modifiche fatte con la vecchia app ([#96](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/96)) · [mbbflash]

### Dietro le quinte

- Repo pubblica con licenza MIT e istruzioni per segnalare problemi di sicurezza ([#97](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/97), [#98](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/98)) · [mbbflash]

## 0.13.0 (14 dicembre 2026)

Doppioni dell'elenco soci più facili da gestire.

Pubblicata come [v2026.12.14-a77d801](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.14-a77d801), commit `a77d801`.

### Novità

- Motivo dei possibili doppioni e pulsante "Non è un doppione" ([#93](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/93)) · [mbbflash]
- Consumi di GitHub nella scheda Consumi ([#91](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/91)) · [mbbflash]

### Dietro le quinte

- Pubblicazione più veloce ([#95](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/95)) · [mbbflash]

## 0.12.1 (13 dicembre 2026)

Interruttori al posto delle caselle.

Pubblicata come [v2026.12.13-9368dc9](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.13-9368dc9), commit `9368dc9`.

### Correzioni e miglioramenti

- Interruttori per le impostazioni sì/no del direttivo ([#90](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/90)) · [mbbflash]

### Dietro le quinte

- Controlli automatici più leggeri e anteprime delle PR di nuovo visibili ([#83](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/83), [#89](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/89)) · [mbbflash]

## 0.12.0 (13 dicembre 2026)

Una sola scheda per persona e strumenti della vecchia app del direttivo.

Pubblicata come [v2026.12.13-5a482bf](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.13-5a482bf), commit `5a482bf`.

### Novità

- Una persona con più email e più ruoli (Socio, Direttivo, Volontario) in una sola riga ([#81](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/81)) · [mbbflash]
- Strumenti del direttivo: tessere, scheda del socio, solleciti, statistiche, registro e copia nei fogli ([#78](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/78)) · [mbbflash]

### Dietro le quinte

- Aggiornamenti del database applicati dalla pubblicazione, senza passi a mano ([#82](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/82)) · [mbbflash]

## 0.11.1 (13 dicembre 2026)

Area soci più facile da trovare.

Pubblicata come [v2026.12.13-47a1b5e](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.13-47a1b5e), commit `47a1b5e`.

### Correzioni e miglioramenti

- Area soci e pulsante del profilo in alto a destra ([#76](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/76)) · [mbbflash]

## 0.11.0 (13 dicembre 2026)

Email di primo accesso ai soci.

Con il quiz 0.1.3.

Pubblicata come [v2026.12.13-f030987](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.13-f030987), commit `f030987`.

### Novità

- Email con un link personale per il primo accesso, con Google o con una password ([#73](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/73)) · [mbbflash]

### Correzioni e miglioramenti

- Foto solo dal sito ([#74](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/74)) · [mbbflash]
- Quiz: informativa privacy sua ([#74](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/74)) · [mbbflash]
- Sito in prova: basta premere OK, senza parola segreta ([#75](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/75)) · [mbbflash]

## 0.10.1 (12 dicembre 2026)

Parola segreta subito visibile.

Pubblicata come [v2026.12.12-033bac7](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.12-033bac7), commit `033bac7`.

### Correzioni e miglioramenti

- Vetta in costruzione: campo della parola nella prima schermata ([#72](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/72)) · [mbbflash]

## 0.10.0 (12 dicembre 2026)

Pagina "Vetta in costruzione" per il sito in prova.

Con il quiz 0.1.2.

Pubblicata come [v2026.12.12-3d61134](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.12-3d61134), commit `3d61134`.

### Novità

- Pagina "Vetta in costruzione" con parola segreta al posto di nome utente e password ([#69](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/69)) · [mbbflash]

### Correzioni e miglioramenti

- Quiz: podio con la cima del primo più alta ([#71](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/71)) · [mbbflash]

### Dietro le quinte

- Dati di prova con date sempre valide e pulizia della repo ([#68](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/68), [#70](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/70)) · [mbbflash]

## 0.9.1 (12 dicembre 2026)

Direttivo aggiornato con le foto e quiz più curato.

Con il quiz 0.1.1.

Pubblicata come [v2026.12.12-479ef96](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.12-479ef96), commit `479ef96`.

### Correzioni e miglioramenti

- Comitato direttivo aggiornato con le foto ([#65](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/65)) · [mbbflash]
- Quiz: escursionista a figura intera e accesso con Google per chi conduce ([#67](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/67)) · [mbbflash]
- Quiz: avvisi sempre nella parte di schermo che si guarda ([#63](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/63)) · [mbbflash]

### Dietro le quinte

- Controlli automatici in parallelo ([#64](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/64)) · [mbbflash]

## 0.9.0 (12 dicembre 2026)

Il direttivo vede come e quando entrano i soci.

Pubblicata come [v2026.12.12-035e637](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.12-035e637), commit `035e637`.

### Novità

- Metodo e ultimo accesso nell'elenco soci, con totali e filtro ([#62](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/62)) · [mbbflash]

## 0.8.0 (12 dicembre 2026)

Il quiz della cena sociale entra nel sito.

Con il quiz 0.1.0.

Pubblicata come [v2026.12.12-dacb474](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.12-dacb474), commit `dacb474`.

### Novità

- Quiz: serata in diretta su un indirizzo suo, con codice d'ingresso, avatar e regia dall'area amministrativa ([#60](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/60), [#61](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/61)) · [mbbflash]

## 0.7.1 (12 dicembre 2026)

Rinforzi di sicurezza.

Pubblicata come [v2026.12.12-9d153ce](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.12-9d153ce), commit `9d153ce`.

### Correzioni e miglioramenti

- Protezioni più forti per risposte del sito, sessioni e file ([#59](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/59)) · [mbbflash]

### Dietro le quinte

- Guida del direttivo senza i passi già fatti ([#57](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/57)) · [mbbflash]

## 0.7.0 (10 dicembre 2026)

Lista d'attesa per le uscite piene.

Pubblicata come [v2026.12.10-67bdabf](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.10-67bdabf), commit `67bdabf`.

### Novità

- Lista d'attesa, scelta uscita per uscita dal direttivo ([#48](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/48)) · [mbbflash]

### Correzioni e miglioramenti

- Sito più facile da usare con il lettore di schermo e con il dito ([#51](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/51)) · [mbbflash]
- Chi entra con Google non deve più cambiare la password temporanea ([#55](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/55)) · [mbbflash]

### Dietro le quinte

- Test su telefono più rapidi ([#54](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/54)) · [mbbflash]

## 0.6.0 (10 dicembre 2026)

Il nuovo sito prende il posto di quello storico.

Pubblicata come [v2026.12.10-47fe27c](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.10-47fe27c), commit `47fe27c`.

### Novità

- Nuovo sito sull'indirizzo principale e vecchia versione rimossa ([#53](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/53)) · [mbbflash]

### Dietro le quinte

- README allineato alla realtà e regola per tenerlo aggiornato ([#31](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/31)) · [mbbflash]

## 0.5.1 (10 dicembre 2026)

Caricamento più chiaro e rinnovi letti bene dal foglio soci.

Pubblicata come [v2026.12.10-7374f55](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.10-7374f55), commit `7374f55`.

### Correzioni e miglioramenti

- Sagome grigie al posto di "Caricamento…" nelle pagine pubbliche ([#45](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/45)) · [mbbflash]
- Foglio soci: per i rinnovi vale la riga più recente ([#47](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/47)) · [mbbflash]
- Descrizione del sito per i motori di ricerca ([#49](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/49)) · [mbbflash]

## 0.5.0 (9 dicembre 2026)

Anche il nuovo sito si installa come app.

Pubblicata come [v2026.12.09-772f1fa](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.09-772f1fa), commit `772f1fa`.

### Novità

- Nuovo sito installabile e consultabile senza rete, area soci compresa ([#41](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/41)) · [mbbflash]

## 0.4.0 (9 dicembre 2026)

Si entra anche con Google.

Pubblicata come [v2026.12.09-db7a7f0](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.09-db7a7f0), commit `db7a7f0`.

### Novità

- Accesso con Google insieme alla password e richiesta di adesione compilata con Google ([#42](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/42)) · [mbbflash]

### Correzioni e miglioramenti

- Foto inquadrate sulle persone e sulle montagne invece che sul centro ([#44](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/44)) · [mattia307]
- Foglio soci: riconosce le colonne del Libro Soci e non scrive sopra le formule ([#43](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/43)) · [mbbflash]

## 0.3.0 (9 dicembre 2026)

Foglio dei soci collegato al sito, archivio e foto del vecchio sito.

Pubblicata come [v2026.12.09-7c22dc1](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.09-7c22dc1), commit `7c22dc1`.

### Novità

- Foglio Google dei soci letto ogni ora, con le modifiche fatte sul sito riportate nel foglio ([#37](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/37)) · [mbbflash]
- Archivio di 70 escursioni con le foto del vecchio sito, pronto da importare ([#35](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/35)) · [mbbflash]
- Foto di home e Associazione e fasce fotografiche come nel vecchio sito ([#39](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/39), [#40](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/40)) · [mbbflash]

### Correzioni e miglioramenti

- Informativa: il foglio delle iscrizioni lo apre solo il direttivo ([#38](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/38)) · [mbbflash]

## 0.2.0 (9 dicembre 2026)

Versione in fondo al sito, consumi sotto controllo e accesso alla beta con password.

Pubblicata come [v2026.12.09-95128de](https://github.com/mbbflash/Sito-3-5-Trekking-Team/releases/tag/v2026.12.09-95128de), commit `95128de`.

### Novità

- Nome utente e password per vedere il sito in prova ([#32](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/32)) · [mbbflash]
- Versione e data nel piè di pagina e avviso su GitHub a ogni pubblicazione ([#33](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/33)) · [mbbflash]
- Scheda Consumi per il direttivo, con freno automatico prima delle spese ([#34](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/34)) · [mbbflash]

## 0.1.0 (9 dicembre 2026)

Primo sito pubblicato in prova, su beta.trequintitrekking.it.

Pubblicata come prima prova, senza release, commit `f8491a1`.

### Novità

- Sito pubblico e area soci con calendario delle uscite, iscrizioni e pannello del direttivo ([fcabad9](https://github.com/mbbflash/Sito-3-5-Trekking-Team/commit/fcabad9)) · [mattia307]
- Pagine delle uscite con un modello pronto, foto caricate sul sito e riuso di pagine già fatte ([a2f65e6](https://github.com/mbbflash/Sito-3-5-Trekking-Team/commit/a2f65e6)) · [mattia307]
- Editor grafico delle pagine delle uscite, con icone, riquadri e formattazione del testo ([86980b0](https://github.com/mbbflash/Sito-3-5-Trekking-Team/commit/86980b0), [78b958a](https://github.com/mbbflash/Sito-3-5-Trekking-Team/commit/78b958a), [4258e5c](https://github.com/mbbflash/Sito-3-5-Trekking-Team/commit/4258e5c)) · [mattia307]
- Numeri reali della comunità in home ([d072b84](https://github.com/mbbflash/Sito-3-5-Trekking-Team/commit/d072b84)) · [mattia307]
- Sito installabile come app e consultabile senza rete ([#2](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/2)) · [mbbflash]
- Modulo "Diventa socio" nel sito, con copia nel foglio Google ([#11](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/11)) · [mattia307]
- Modulo d'iscrizione in evidenza nella pagina Associazione e ricevuta caricabile, anche con una foto ([#17](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/17)) · [mattia307]
- Pagine Informativa privacy e Statuto ([#29](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/29)) · [mbbflash]

### Correzioni e miglioramenti

- Grafica più moderna ([e445771](https://github.com/mbbflash/Sito-3-5-Trekking-Team/commit/e445771)) · [mattia307]
- Corretto un errore che bloccava la pagina ([655818d](https://github.com/mbbflash/Sito-3-5-Trekking-Team/commit/655818d)) · [mattia307]
- Area soci con meno etichette in cima e pannello del direttivo separato ([#8](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/8)) · [mattia307]
- Pulizia automatica ogni notte dei dati personali scaduti ([#26](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/26)) · [mbbflash]
- Caratteri serviti dal sito, senza richieste a Google Fonts ([#27](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/27)) · [mbbflash]

### Dietro le quinte

- Nuovo sito in React in prova su un indirizzo a parte: pagine pubbliche, adesione, area soci, pannello del direttivo ed editor ([#18](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/18), [#19](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/19), [#20](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/20), [#21](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/21), [#22](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/22), [#24](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/24)) · [mbbflash]
- Backend riscritto in TypeScript con Hono, senza cambiamenti per chi usa il sito ([#3](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/3), [#12](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/12)) · [mbbflash]
- Test automatici di tutte le API, dell'accessibilità e del peso delle pagine ([#10](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/10), [#23](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/23)) · [mbbflash]
- Test allineati al nuovo modulo d'iscrizione ([#14](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/14)) · [mattia307]
- Repo pronta per più persone: PR senza approvazioni, registro, stesse versioni degli strumenti ([#7](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/7), [#9](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/9), [#15](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/15)) · [mbbflash]
- Documentazione del progetto e metodo OpenSpec per le proposte ([#1](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/1)) · [mbbflash]
- Regole di conservazione dei dati del modulo d'iscrizione ([#16](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/16)) · [mbbflash]
- Anteprima del sito con dati finti ([#25](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/25), [#28](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/28)) · [mbbflash]
- Pubblicazione su beta con un lancio manuale da GitHub ([#30](https://github.com/mbbflash/Sito-3-5-Trekking-Team/pull/30)) · [mbbflash]

[mattia307]: https://github.com/mattia307
[mbbflash]: https://github.com/mbbflash
[petrux8]: https://github.com/petrux8
