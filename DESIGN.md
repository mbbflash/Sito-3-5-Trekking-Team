# Tre Quinti Trekking – DESIGN.md

Colori e caratteri presi dal **logo** (bordeaux #730B2D su bianco, lettering squadrato tipo DIN), con il verde bosco come secondo colore.
Sensazione: **all'aperto, caldo, tra amici**. Un gruppo vero, non un'agenzia di viaggi.
Le foto delle persone in cammino fanno il lavoro; la grafica resta sobria e non le copre.
Il tema di base è chiaro (sito di consultazione rapida, soprattutto di giorno e all'aperto); c'è anche un tema scuro,
scelto dal menu utente o dal dispositivo, descritto più sotto.

## Dove stanno nel codice
- **Colori**: solo in `src/app/colori.css` (tema chiaro e scuro insieme), ripetuti in `src/shared/colori.ts` per email, pagine del Worker e disegni su canvas. Altrove si usa sempre una variabile (`var(--ok)`) o una costante (`COLORI.ok`), mai un esadecimale: `tests/unit/colori.test.ts` fa fallire `npm run check` se ne trova uno (change `palette-bordeaux-bosco`).
- Le altre variabili (`--fs-*`, `--sp-*`, `--r-*`) sono in `src/app/stili-storici.css`, il foglio di stile del sito.
- Colori, caratteri e raggi sono anche token di Tailwind 4 (`@theme inline` in `src/app/stili.css`, che punta alle variabili e quindi segue il tema scuro: `bg-primario`, `text-ok`, `font-titoli`, `rounded-s`...), da usare nei componenti nuovi.
- I componenti React comuni sono in `src/app/componenti/` (layout con menu e piè di pagina, schede delle uscite e cartello, blocchi delle pagine, modulo di adesione, icone).
- Gli assistenti AI rivedono e rifiniscono la grafica con la skill Impeccable (`.claude/skills/impeccable/`), che prende questo file come riferimento e non lo sostituisce: se un suo consiglio va contro queste regole, vince questo file.

## Colore
Palette **bordeaux e verde bosco** (change `palette-bordeaux-bosco`): si sceglie il ruolo, non il valore.

| Ruolo | Variabile | Chiaro | Scuro | Uso |
|---|---|---|---|---|
| Marchio pieno | `--marchio` | #730b2d | #7d1535 | Testata, pulsanti principali, fasce, timbri |
| Marchio come testo | `--primario` | #730b2d | #e889a6 | Titoli in evidenza, bordi, focus, link attivi |
| Hover e link | `--primario2` | #8f1a3f | #f0a3ba | Hover dei pulsanti, link nel testo |
| Tenue | `--tenue` / `--tenue-forte` | #f8edf1 / #f1dce4 | #3b2229 / #4a2a33 | Riquadri data, blocco scelto, bordi rosati |
| Testo sul bordeaux | `--su-marchio` | #f3dde4 | uguale | Sottotitoli su testata e fasce |
| Bianco | `--bianco` | #ffffff | uguale | Testo su bordeaux, segnavia, logo |
| Bosco | `--bosco` / `--bosco-tenue` | #2f6b45 / #e6f0e9 | #8fc4a0 / #1c2e22 | Secondo colore: azioni secondarie, natura |
| Sfondo, superficie | `--sfondo`, `--superficie` | #ffffff | #1b1416, #271d20 | Pagina, schede, moduli |
| Pietra | `--pietra` | #f3efed | #2c2225 | Superfici neutre, editor |
| Bordo | `--bordo` | #e3dcdc | #463539 | Bordi e divisori |
| Segnaposto | `--segnaposto` | #a99ca1 | #7d6d72 | Testo segnaposto, decorazioni grigie |
| Testo secondario | `--grigio` | #6b5f63 | #bfb0b5 | Date, meta, didascalie |
| Testo | `--testo` | #33292c | #f1e7ea | Testo principale |
| Inchiostro | `--inchiostro` / `--su-inchiostro` | #2b1d22 / #cdbfc4 | #120d0f / uguale | Piè di pagina, avvisi scuri |
| Profondo | `--profondo` | #3d0618 | #000000 | Ombre e velature (con `color-mix`) |
| Conferma | `--ok` / `--ok-bg` | #2f6b45 / #e6f0e9 | #8fc4a0 / #1c2e22 | Salvataggi riusciti, posti liberi, tessera attiva, consigli |
| Attenzione | `--attenzione` / `--attenzione-bg` | #8a5a00 / #fbf0d9 | #e8b86a / #3a2c14 | Scadenze, dati mancanti, offline; anche sfide ed etichette informative (`--accento`) |
| Errore | `--errore` / `--errore-bg` | #b42318 / #fdeceb | #ff8a80 / #3d1c1a | Errori, tessera scaduta, uscita annullata |
| Pericolo | `--pericolo` / `--pericolo-hover` | #b42318 / #8f1c13 | uguali | Solo il pulsante rosso pieno delle cancellazioni |
| Info | `--info` / `--info-bg` | #1f5f7a / #e4f0f5 | #8cc3e0 / #16303c | Riquadri informativi, email “info” |
| Evidenziatore | `--evidenzia` | #fbe7a6 | uguale | Testo evidenziato nelle pagine |

Decorazioni di stagione (sempre sulla testata bordeaux, uguali nei due temi): `--sole` #f2b632, `--rosa-festa` #f6a9c0,
`--verde-festa` #8fc4a0, `--lilla-festa` #b79ad6, `--crema-festa` #f6ecd9, `--rosso-segnavia` #d8323c.
Illustrazioni, quiz e avatar: `--ill-bordeaux`, `--ill-bosco`, `--ill-lago`, `--ill-ocra`, `--ill-ruggine`,
`--ill-genziana`, `--ill-pietra`, `--ill-neve`, `--ill-abete`, `--ill-terra`, più cielo e tramonto del quiz. Pelli e
capelli degli avatar restano una scala realistica a parte. Il pulsante “Accedi con Google” usa i colori ufficiali di
Google (`--google-*`).

Regole: il bordeaux è il marchio e il colore forte; il verde bosco lo accompagna, mai al suo posto. I quattro colori di
stato hanno sempre lo stesso significato in sito, quiz ed email. Ogni testo sta sopra 4,5:1. Niente sfumature
decorative: l'unica velatura è sopra le foto, per leggere il testo.
Versioni del logo in public/img: `logo-completo.png` (su chiaro), `logo-completo-bianco.png` e `marchio-bianco.png` (su bordeaux), `logo.png` (icona quadrata).

## Tipografia
- Una sola famiglia: **Barlow Semi Condensed** (600, 700) per titoli e interfaccia, vicino al lettering DIN del logo; **Barlow** (400, 500, 600, corpo 17 px) per il testo. Titoli in maiuscolo/minuscolo normale: il maiuscolo è riservato al nome nel logo. Riserva: Arial Narrow / system-ui.
- Scala (variabili `--fs-*`): 36 / 28 / 22 / 18 / 16 corpo / 14 meta / 12 etichette; titolo principale fluido 35–58 px.
- Interlinea: 1.15 titoli, 1.55 corpo. Righe di testo massimo ~68 caratteri (`max-width: 38rem`).

## Spaziatura (variabili `--sp-1`…`--sp-8`)
- Base 4 px: 4, 8, 12, 16, 24, 32, 48, 64, 96.
- Sezioni: 64 px da telefono, 96 px da computer. Larghezza contenuto 1080 px, margini laterali 16 px (telefono) / 24 px.

## Forme e profondità
- Raggi: `--r-s` 8 (campi), `--r-m` 14 (finestre, riquadri interni), 20 px per le schede, `--r-pill` 999 (pulsanti, etichette, schede di navigazione).
- Schede senza bordo con un'ombra morbida e leggera (vedi "Aggiornamento moderno"); dentro una scheda i riquadri usano solo il bordo 1 px `--bordo`, senza ombra.

## Componenti
- **Pulsante primario**: bordeaux pieno, testo bianco, 600, altezza ≥44 px. Hover `--primario2`. Focus: contorno 2 px `--primario` (bianco su fondo bordeaux) distanziato 2 px. Disabilitato: opacità 50%.
- **Pulsante secondario**: bianco con bordo bordeaux. **Discreto**: solo testo bordeaux sottolineato.
- **Elimina**: discreto in rosso (`.btn.elimina`, `--errore`), in fondo alla riga dei pulsanti, sempre con conferma; mai pulsante rosso pieno accanto alle altre azioni.
- **Finestra di conferma** (`useConferma()` di `componenti/Conferma.tsx`): per ogni azione che non si può annullare,
  mai `confirm()` del browser. Titolo a domanda, una frase su cosa succede, "Annulla" secondario a sinistra con il
  focus, a destra il pulsante con il verbo dell'azione ("Elimina l'uscita", "Invia 12 email"); rosso pieno solo qui e
  solo per le cancellazioni. Per invii a gruppi, eliminazione di uscite con iscritti o di pagine e unioni di persone,
  la spunta "Ho controllato e so che non si può annullare" accende il pulsante.
- **Schede di navigazione dell'area**: una sola riga; da telefono scorre di lato con la scheda attiva in vista.
- **Link**: `--primario2`, sottolineati nel testo.
- **Campi**: bordo `--bordo`, raggio 8, altezza ≥44 px, etichetta sopra; errore sotto il campo in `--errore`.
- **Scheda uscita**: blocco data (tenue) a sinistra + titolo, meta, etichette, azione.
- **Navigazione**: barra bordeaux con il marchio bianco fissa; da telefono menu ☰.
- **Piè di pagina**: dati legali APS, contatti, social; link a statuto e privacy.

- **Blocchi delle pagine del sito** (change pagine-modificabili): intestazione con foto e punto di fuoco, fascia
  fotografica a tutta larghezza, testo, titolo, foto, testo e foto affiancati, galleria, punti con icona, riquadro,
  pulsante, persone (foto tonda o iniziali), domande a fisarmonica, schede convenzioni, contatti, invito bordeaux e i
  blocchi automatici (prossima uscita a cartello, uscite successive, ultima uscita, numeri). Disegno in
  `src/app/componenti/BlocchiSito.tsx`, uguale nel sito e nell'editor.
- **Editor delle pagine**: barra in alto (indietro, titolo, stato, annulla/ripeti, Telefono/Computer, salvataggio,
  Altro, Anteprima, Pubblica), "Aggiungi un blocco" a sinistra con miniature disegnate in CSS, pagina al centro su
  fondo pietra, impostazioni a destra; blocco scelto con bordo bordeaux, etichetta col nome e strumenti ↑ ↓ ⧉ ✕; da
  telefono i pannelli sono fogli dal basso. Stili in `src/app/stili-editor.css`.

## Immagini e icone
- Foto reali del gruppo in cammino (mai foto da archivio). Orizzontali, velatura scura a sinistra per il testo.
- Icone: un solo set a tratto disegnato nel codice (componente `<Icona nome>` in `src/app/componenti/Icona.tsx`, SVG in `icone-svg.ts`, tratto 1,75 px, colore del testo o bordeaux). **Niente emoji come icone.**
- I tre punti della home sono una riga di icona + testo, non tre schede uguali.
- Il profilo delle montagne in SVG è il segno grafico del sito: si usa solo come chiusura del blocco in alto.

## Segno distintivo: il segnavia
L'unico elemento forte del sito è il **segnavia bianco-rosso** dei sentieri, in bordeaux.
- In alto nella home la prossima uscita è un **cartello**: bande bianco/bordeaux/bianco in testa, meta in grande, dati in elenco (quando, ritrovo, difficoltà, percorso, posti) e un solo pulsante.
- Ogni scheda uscita ha il segnavia verticale sul bordo sinistro: significa "questa è un'uscita".
- Niente altro di decorativo: niente animazioni d'ingresso, niente sfumature, niente righe di dati separate da "·".

## Livelli, badge e sfide (change livelli-badge-sfide)
- **Badge a scudo**: un solo disegno (`src/app/componenti/Scudo.tsx`) con l'icona del set a tratto al centro. I gradi si
  leggono dalle **bande del segnavia** in testa allo scudo: una banda, due bande, scudo pieno bordeaux col segnavia.
  Da prendere: contorno tratteggiato grigio, icona grigia, sotto quanto manca. Speciali del direttivo: stellina in testa.
- **Sfide dell'anno in ocra** (`--accento`) con l'anno scritto sullo scudo: l'ocra è riservata alle sfide e alle loro
  barre, così non si confondono con i badge per sempre (bordeaux).
- Livelli come **profilo di montagna** a gradini (Fondovalle → Vetta) con il punto "sei qui": è l'unico altro uso del
  profilo oltre al blocco in alto della home.
- Passaporto: 12 caselle, timbro bordeaux ruotato di poco nei mesi con un'uscita, mese abbreviato nelle vuote.
- Obiettivo di gruppo: banda bordeaux piena con barra bianca, solo totali, mai classifiche fra soci.
- **Unica animazione d'ingresso ammessa**: lo scudo della finestra "Badge nuovo" (breve, solo con
  `prefers-reduced-motion: no-preference`).
- **Decorazioni di stagione** (change `tema-stagionale`): l'unica decorazione ammessa oltre a questo. Vivono solo
  nella testata bordeaux, attorno al profilo delle montagne (sul crinale o nella fascia di cielo sopra, a destra del
  titolo), mai sopra testi, foto o pulsanti; piccole, nei colori del sito (giallo sole #F2B632, rosa #F6A9C0,
  bianco, verde #8FC4A0, foglie ocra e ruggine: variabili `--sole`, `--rosa-festa`, `--*-festa`, `--ill-*`), niente emoji. Muovono solo posizione e trasparenza, si fermano dopo
  30 secondi e sono ferme con "riduci movimento" o "Animazioni: no"; il disegno fermo deve essere completo.

## Aggiornamento "moderno" (dic 2026)
- Intestazione trasparente sopra il blocco in alto, piena (bordeaux con sfocatura) quando si scorre; pulsante "Diventa socio" bianco nel menu.
- Titolo in alto 42–83 px, interlinea 0.98, spaziatura stretta; marchio delle montagne in filigrana al 7%.
- Pulsanti a pillola; schede senza bordo con ombra morbida (raggio 20 px); leggero sollevamento al passaggio del mouse (spento con "riduci movimento").
- Uscite successive in una fila scorrevole.
- Fascia bordeaux "Diventa socio" prima del piè di pagina (nascosta in Associazione e Area soci); piè di pagina scuro #2b1d22 con il marchio bianco.

## Tema scuro (spec sito-pubblico, "Tema chiaro e scuro")
- Si sceglie dal menu utente (Automatico, Chiaro, Scuro); con Automatico segue il dispositivo. Variabili in `src/app/tema-scuro.css`.
- Fondo `--sfondo` #1b1416, superfici `--superficie` #271d20, testo #f1e7ea. Il bordeaux del marchio (#7d1535) resta su testate, pulsanti e fasce; dove il bordeaux fa da colore del testo diventa rosa chiaro (`--primario` #e889a6) per restare sopra 4,5:1.
- Niente colori scritti a mano per superfici e fondi: si usano le variabili, così il tema scuro li cambia da solo (per esempio il profilo delle montagne prende `--sfondo`). Dove serve un fondo bianco fisso (logo, avatar), il testo sopra usa il bordeaux del marchio.

## Quiz della serata (change quiz-annuale)
Il quiz su `quiz.trequintitrekking.it` è un mondo a parte, giocoso e in movimento, che resta riconoscibile come
Tre Quinti. Le regole sopra su animazioni e decorazioni valgono per il sito, non per il quiz.
- **Dove sta**: `src/quiz/` (Tailwind 4 in `src/quiz/quiz.css`), componenti del mondo in `src/quiz/Mondo.tsx`,
  avatar in `src/quiz/Avatar.tsx`. Prototipo approvato: https://claude.ai/artifact/KDQ3Wqi2Zahws4SL7KAmWt
- **Colori**: dalla palette del sito (`src/quiz/quiz.css` importa `src/app/colori.css`): bordeaux `--ill-bordeaux`
  (montagne, pulsanti principali), verde bosco `--ill-bosco` (prati, scelte attive, "collegato"), giallo `--sole` (sole,
  evidenza del proprio avatar, "A caso"), `--cielo`/`--cielo-chiaro`, `--inchiostro`; grigi caldi della palette, mai
  quelli freddi di Tailwind. Stessi caratteri del sito (Barlow e Barlow Semi Condensed, locali).
- **Paesaggio**: strati di montagne in SVG con cime innevate che seguono i versanti, nuvole e parallasse lenta.
  Il sole scende durante la domanda e fa da timer; l'avatar del giocatore cammina lungo il sentiero del tempo.
- **Contatore**: "Tappa N di M" con il segnavia bianco-rosso-bianco.
- **Classifica**: salita verso la vetta con gli avatar sul sentiero (primi 8 al telefono, 12 sullo schermo), che
  partono dalla posizione precedente; il proprio avatar ha un alone giallo. Sotto, l'elenco completo.
- **Podio**: tre cime al tramonto che sorgono una dopo l'altra, foglie che cadono, riconoscimenti speciali in
  riquadri con bordo giallo. Foglie anche alla risposta giusta.
- **Escursionista**: figura intera in stile piatto al posto dell'avatar tondo (componente `src/quiz/Escursionista.tsx`),
  con pose che seguono il gioco (cammina, accelera, si siede, salta, si gratta la testa, applaude, saluta) e busto tondo
  negli elenchi piccoli. Editor "Prepara il tuo escursionista" a schede (Viso, Capelli, Testa, Vestiti, Zaino e
  accessori, Sfondo).
- **Dispositivi**: tutto deve stare bene sul telefono di ognuno (alla serata non c'è schermo comune) e allargarsi
  sul pc; la vista `/schermo` per un eventuale proiettore è facoltativa.
- **Avvisi**: conferme ed errori dell'area amministrativa compaiono fissi in basso, nella parte di schermo che si
  sta guardando (verde bosco le conferme, che spariscono dopo 5 secondi; `--pericolo` gli errori, che restano finché si chiudono).
- **Movimento**: solo CSS, mai bloccante; tutto spento con "riduci movimento". Suoni generati al momento,
  disattivabili, mai prima di un tocco. Anche qui niente emoji come icone.
