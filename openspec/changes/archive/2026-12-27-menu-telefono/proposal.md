## Why

Da telefono il menu del sito è un pulsante ☰ che apre sotto la testata una tendina con i link messi a capo: si legge
male, sta in alto lontano dal pollice e copre la pagina. Matteo ha chiesto un menu più comodo da telefono, sia nel
sito aperto dal browser sia nell'app installata, e tra le anteprime ha scelto la "A1": una barra bordeaux fissa in
basso con le pagine principali e un pannello "Altro" a elenco per le altre.

## What Changes

- Sotto i 760 px di larghezza (telefono, sito e app installata) il menu diventa una barra bordeaux fissa in basso con
  cinque voci con icona ed etichetta: Home, Eventi, Area soci, Associazione, Altro.
- "Altro" apre dal basso un pannello a elenco con Convenzioni, FAQ, Quiz (se acceso), Contatti, le pagine create dal
  direttivo, "Diventa socio" (per chi non è entrato) e "Installa l'app" (quando il dispositivo lo permette).
- La voce della pagina aperta è evidenziata (anche "Altro" quando la pagina aperta è una delle sue).
- Spariscono da telefono il pulsante ☰ e la tendina in alto; restano logo e pulsante del profilo.
- Il fondo della pagina, gli avvisi "Nuova versione", "Sei offline" e gli avvisi delle pagine salgono sopra la barra;
  la barra lascia lo spazio della linea di sistema degli iPhone e si nasconde mentre si scrive in un campo.
- Sul computer (oltre 760 px) il menu resta quello di oggi.

Resta fuori: nessuna pagina o funzione nuova, nessun cambio al menu del profilo (tema, aspetto, accesso), al menu
interno dell'area soci e del direttivo, all'editor delle pagine e al menu da computer. Nessuna animazione nuova.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `sito-pubblico`: il requisito "Menu principale" vale per il computer e rimanda ai nuovi requisiti "Menu da
  telefono" (barra in basso con la voce Home) e "Pannello Altro".

## Impact

- Codice: `src/app/componenti/Layout.tsx` (barra e pannello), nuovo `src/app/componenti/BarraSotto.tsx`,
  `src/app/stili.css`, test e2e che aprivano il menu da telefono (`pagine-pubbliche`, `accessibilita`).
- Dati personali (GDPR) e sicurezza: nessun impatto; nessun dato nuovo, nessuna chiamata nuova al server.
- Peso del primo caricamento: poche righe di codice e CSS, nessuna dipendenza.
