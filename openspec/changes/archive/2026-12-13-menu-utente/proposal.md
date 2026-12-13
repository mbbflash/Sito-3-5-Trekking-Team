## Why

Oggi "Area soci" sta in mezzo alle voci del menu e, una volta entrati, Profilo ed Esci compaiono in una fila sotto la
barra, lontani da dove la gente li cerca. Matteo vuole lo schema dei siti più comuni: in alto a destra "Area soci" e,
accanto, un pulsante tondo stile immagine di profilo da cui si entra e si esce.

## What Changes

- Nella barra in alto "Area soci" passa in fondo a destra, dopo "Diventa socio".
- Accanto compare un pulsante tondo sempre visibile, anche da telefono col menu chiuso: con le iniziali del socio se
  ha fatto l'accesso, con la sagoma di una persona se no.
- Il pulsante apre un piccolo menu: nome, email, stato della quota, Profilo ed Esci per chi ha fatto l'accesso;
  "Accedi" per chi non l'ha fatto.
- Nella testata dell'area soci restano saluto e quota; spariscono i pulsanti Profilo ed Esci (ora nel menu tondo).

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `sito-pubblico`: il requisito "Menu principale" sposta Area soci in fondo a destra; nuovo requisito "Pulsante profilo nella barra".
- `area-soci`: la testata non ha più i pulsanti Profilo ed Esci.

## Impact

- `src/app/componenti/Layout.tsx`, nuovo `src/app/componenti/MenuUtente.tsx`, `src/app/pagine/area/Area.tsx`,
  `src/app/stili.css`, un'icona in `src/app/componenti/icone-svg.ts`.
- Il menu tondo legge `/api/me` anche sulle pagine pubbliche: una richiesta in più per visita, già in cache per l'area
  soci. Resta nel piano gratuito di Cloudflare. L'anteprima con dati finti ha già `/api/me`.
- Nessun cambio a database, login, permessi, intestazioni di sicurezza o dipendenze.
- Test e2e che cliccavano Profilo ed Esci nella testata aggiornati.
