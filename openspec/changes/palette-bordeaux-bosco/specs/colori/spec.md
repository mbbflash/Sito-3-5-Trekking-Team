## Purpose

Palette unica del sito, del quiz, delle email e delle immagini generate: ruoli fissi nei temi chiaro e scuro,
colori di stato coerenti e nessun colore inventato fuori dalla palette.

## ADDED Requirements

### Requirement: Palette bordeaux e verde bosco
Il sito SHALL usare una sola palette: marchio bordeaux #730B2D, supporto verde bosco #2F6B45, neutri caldi, quattro
colori di stato, sfide, decorazioni e 8 colori per illustrazioni e avatar. Ogni ruolo SHALL avere un valore per il
tema chiaro e uno per il tema scuro, e sito, area soci, direttivo, editor e quiz SHALL leggere i colori da questi ruoli.

#### Scenario: Cambio di un colore della palette
- **WHEN** chi sviluppa cambia il valore di un ruolo nella palette
- **THEN** tutte le schermate, le email e le immagini generate che usano quel ruolo mostrano il nuovo colore senza altre modifiche

#### Scenario: Tema scuro
- **WHEN** il sito è in tema scuro
- **THEN** ogni ruolo usa il suo valore scuro e il bordeaux, dove fa da colore del testo, è il rosa #E889A6

### Requirement: Colori di stato coerenti
Messaggi in pagina, riquadri dei blocchi, etichette di stato, barre di avviso, avvisi a comparsa del quiz ed email
SHALL usare gli stessi quattro colori di stato: conferma verde bosco, attenzione ocra, errore rosso, info blu lago,
ognuno con colore del testo e colore del fondo.

#### Scenario: Conferma dopo un salvataggio
- **WHEN** un socio salva l'iscrizione a un'uscita e compare il messaggio di conferma
- **THEN** il messaggio ha testo e fondo del colore di conferma verde, non bordeaux

#### Scenario: Errore nel quiz e nel sito
- **WHEN** compare un errore nell'area admin del quiz e uno in un modulo del sito
- **THEN** i due avvisi usano lo stesso colore di errore

#### Scenario: Esito in un'email
- **WHEN** un'email ai soci mostra un riquadro di conferma o di attesa
- **THEN** il riquadro usa i colori di conferma o di attenzione della palette

### Requirement: Contrasto dei colori
Ogni testo SHALL avere almeno 4,5:1 di contrasto sul fondo su cui compare, in tema chiaro e scuro, compresi i
colori di stato sul loro fondo e sulle superfici.

#### Scenario: Etichetta di stato nel tema scuro
- **WHEN** un'etichetta “Tessera scaduta” compare su una scheda nel tema scuro
- **THEN** il testo rosso ha almeno 4,5:1 di contrasto sul fondo dell'etichetta

### Requirement: Nessun colore fuori dalla palette
Fogli di stile, componenti, disegni su canvas ed email SHALL usare solo i ruoli della palette. Un controllo
automatico SHALL fallire se un colore esadecimale o `rgb()` compare fuori dai file della palette, salvo le
eccezioni elencate nel controllo: colori ufficiali del logo Google, pelli e capelli degli avatar, segnalibro AICS
(gira da solo su un sito esterno e non può leggere la palette).

#### Scenario: Colore scritto a mano in una schermata nuova
- **WHEN** chi sviluppa scrive `color: #555` in un foglio di stile del sito
- **THEN** il controllo dei colori in `npm run check` fallisce indicando file e riga

### Requirement: Avatar coerenti con la palette
Vestiti, cappelli, zaini e sfondi degli avatar del quiz SHALL usare la tavolozza illustrazioni della palette. Pelli
e capelli SHALL restare una scala realistica a parte. Gli avatar già salvati SHALL restare validi.

#### Scenario: Avatar salvato prima del cambio
- **WHEN** un giocatore apre il quiz con un avatar creato prima della nuova palette
- **THEN** l'avatar si apre con le stesse scelte, nei colori della nuova tavolozza
