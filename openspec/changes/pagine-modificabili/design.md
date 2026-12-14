# Design

## Contesto

Esiste già un modello a blocchi per le pagine delle uscite (`src/shared/blocchi.ts`, spec `pagine-uscite`), un
editor visuale che modifica i blocchi nel loro aspetto finale (`Editor.tsx`, con trascinamento `@dnd-kit`) e il
caricamento delle foto su R2. Questa change estende lo stesso modello alle pagine del sito invece di introdurne
uno nuovo.

## Decisioni

### Un solo modello di blocchi
`Blocco` resta l'unico tipo. Si aggiungono:

| Tipo | Contenuto | Note |
|---|---|---|
| `intestazione` | foto, punto di fuoco, titolo, sottotitolo, fino a 2 pulsanti | velatura come in home |
| `fascia` | foto a tutta larghezza, punto di fuoco, testo breve facoltativo | come le fasce di oggi |
| `punti` | 2–4 righe icona + titolo + testo | i "tre punti" della home |
| `affiancati` | testo + foto, foto a sinistra o a destra | |
| `persone` | fino a 20 persone: nome, ruolo, foto facoltativa | iniziali se manca la foto |
| `domande` | fino a 40 coppie domanda/risposta | a fisarmonica |
| `convenzioni` | fino a 30 schede: nome, sconto, dove, link | |
| `contatti` | email, telefono, social (link https) | |
| `invito` | fascia "Diventa socio" con testo e pulsante | |
| `automatico` | `prossima` (cartello), `successive`, `ultima`, `numeri` | contenuto dal database, si sceglie solo cosa mostrare |

In più `adesione`: il modulo di adesione con i riquadri a lato ("Cosa comprende la tessera", "Dubbi?"). Esiste solo
nella pagina Associazione, sempre e una volta sola: se manca il server lo rimette, così "Diventa socio" porta sempre
al modulo. L'intestazione sta sempre in cima (al massimo una).

I testi dei blocchi accettano anche `[parole](indirizzo)` per collegare parole a una pagina del sito (`/convenzioni`),
a un sito `https://`, a un'email o a un telefono: servono già nei testi di oggi ("area soci", "Scrivici").

I blocchi automatici non hanno testo modificabile oltre al titolo: mostrano i dati veri come oggi in home.
Ogni tipo ha in `blocchi.ts` limiti di lunghezza e valori ammessi, come quelli esistenti. Le pagine delle uscite
continuano ad ammettere solo i tipi di oggi più `affiancati` e `punti`; gli altri sono solo per le pagine del sito.

### Contenuto di partenza dal codice
`src/shared/pagine-predefinite.ts` costruisce i blocchi di Home, Associazione, Convenzioni, FAQ e Contatti dalle
costanti di oggi (`DIRETTIVO`, `CONVENZIONI`, `FAQ`, testi di `Home.tsx` e `Statiche.tsx`). Se nel database non c'è
la riga della pagina, il sito usa questi blocchi: niente dati da migrare a mano e nessuna differenza visibile al
passaggio. La prima volta che il direttivo apre una pagina nell'editor parte da questi blocchi.

### Tabella `pagine`
```sql
CREATE TABLE IF NOT EXISTS pagine (
  slug TEXT PRIMARY KEY,                 -- 'home', 'associazione', ... o indirizzo di una pagina nuova
  titolo TEXT NOT NULL,
  bozza TEXT,                            -- blocchi JSON in modifica, NULL = uguale alla pubblicata
  pubblicata TEXT,                       -- blocchi JSON visibili, NULL = mai pubblicata
  di_base INTEGER NOT NULL DEFAULT 0,    -- 1 = pagina del sito che non si può eliminare
  nel_menu INTEGER NOT NULL DEFAULT 0,
  ordine INTEGER NOT NULL DEFAULT 0,
  versione INTEGER NOT NULL DEFAULT 0,   -- cresce a ogni salvataggio: serve per accorgersi di modifiche altrui
  modificata TEXT, modificata_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  pubblicata_il TEXT, pubblicata_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL
);
ALTER TABLE eventi ADD COLUMN pagina_bozza TEXT;  -- NULL = la bozza coincide con eventi.pagina
```
Migrazione `migrations/NNNN_pagine_sito.sql` con le stesse righe; `schema.sql` aggiornato. Nessuna riga inserita:
il contenuto di partenza viene dal codice.

### API
- Pubbliche: `GET /api/pagine/:slug` (blocchi pubblicati, o predefiniti per le pagine di base; 404 per bozze e
  pagine inesistenti) e `GET /api/menu` (pagine nuove nel menu), con `Cache-Control: public, max-age=60`.
- Direttivo: `GET /api/admin/pagine-sito`, `GET/PUT /api/admin/pagine-sito/:slug/bozza` (il PUT porta la `versione` letta e
  riceve 409 "Qualcun altro ha modificato questa pagina" se nel frattempo è cambiata), `POST /api/admin/pagine-sito/:slug/pubblica`,
  `POST /api/admin/pagine-sito/:slug/scarta`, `POST /api/admin/pagine-sito/:slug/originale` (pagine di base),
  `POST /api/admin/pagine-sito` (nuova), `PATCH` e `DELETE /api/admin/pagine-sito/:slug` (solo non di base),
  `PUT /api/admin/menu`. Il prefisso è `pagine-sito` perché `GET /api/admin/pagine` esiste già (uscite con una pagina,
  per il riuso nell'editor). Le stesse azioni di bozza, pubblica e scarta per le uscite su `/api/admin/eventi/:id/pagina/...`.
- Indirizzi delle pagine nuove: `^[a-z0-9]+(-[a-z0-9]+)*$`, da 2 a 40 caratteri, non tra i riservati (`api`, `area`,
  `uscite`, `foto`, `img`, `fonts`, `assets`, `privacy`, `statuto`, `quiz`, `primo-accesso`, `sw.js`, `manifest`,
  e i nomi delle pagine di base). Servite su `/<indirizzo>`; il router prova prima le pagine note.

### Editor comune
`Editor.tsx` diventa un componente `EditorBlocchi` usato sia per le uscite sia per le pagine, con una barra in alto:
Indietro, nome della pagina e stato, Annulla/Ripeti, Telefono/Computer, "Salvato alle…", Anteprima, Pubblica.
- Annulla/Ripeti: pila dei blocchi in memoria (massimo 100 passi).
- Salvataggio automatico: `PUT .../bozza` 3 secondi dopo l'ultima modifica e all'uscita dalla pagina; in caso di
  errore di rete la bozza resta in `localStorage` e si riprova.
- Vista telefono: la tela si restringe a 390 px dentro una cornice, senza ricaricare.
- Da telefono: i pannelli Aggiungi e Impostazioni diventano fogli dal basso; il blocco scelto ha una barra
  piccola con su, giù, duplica, elimina (il trascinamento resta per il computer).
- Controlli prima di pubblicare in `src/shared/controlli-pagina.ts`, uguali nel client e nei test.

### Home
La home diventa la pagina `home`: intestazione, punti, blocchi automatici e fasce sono blocchi spostabili. Il
cartello della prossima uscita resta nell'intestazione come oggi (il blocco `intestazione` della home ha l'opzione
"mostra il cartello della prossima uscita").

## Piano gratuito

Lettura di una riga D1 per pagina, con cache del browser e della CDN di 60 secondi. Le bozze sono scritte al
massimo ogni 3 secondi da chi modifica: poche centinaia di scritture al giorno nel caso peggiore (limite 100.000).

## Rischi

- **Una pagina pubblicata male** (testo cancellato per sbaglio): finché non è pubblicata basta *Scarta le
  modifiche*; dopo, il ripristino di una versione precedente arriva con lo storico della tappa 3, da fare subito
  dopo. Nel frattempo, per le pagine di base, *Torna al contenuto originale* rimette i blocchi predefiniti del codice.
- **Prestazioni della home**: la home aspetta `/api/pagine/home`; in attesa mostra i blocchi predefiniti già nel
  bundle, quindi nessuna schermata bianca.
- **Test e2e** che cercano testi fissi della home: restano validi perché il contenuto di partenza è lo stesso.
