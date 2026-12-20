# Tre Quinti Trekking – DESIGN.md

Colori e caratteri presi dal **logo** (bordeaux #730B2D su bianco, lettering squadrato tipo DIN).
Sensazione: **all'aperto, caldo, tra amici**. Un gruppo vero, non un'agenzia di viaggi.
Le foto delle persone in cammino fanno il lavoro; la grafica resta sobria e non le copre.
Il tema di base è chiaro (sito di consultazione rapida, soprattutto di giorno e all'aperto); c'è anche un tema scuro,
scelto dal menu utente o dal dispositivo, descritto più sotto.

## Dove stanno nel codice
- Le variabili qui sotto (`--primario`, `--fs-*`, `--sp-*`, `--r-*`) sono in `src/app/stili.css`, il foglio di stile del sito.
- Gli stessi colori, caratteri e raggi sono anche token di Tailwind 4 (`@theme` in `src/app/stili.css`: `bg-primario`, `text-grigio`, `font-titoli`, `rounded-s`...), da usare nei componenti nuovi.
- I componenti React comuni sono in `src/app/componenti/` (layout con menu e piè di pagina, schede delle uscite e cartello, blocchi delle pagine, modulo di adesione, icone).
- Gli assistenti AI rivedono e rifiniscono la grafica con la skill Impeccable (`.claude/skills/impeccable/`), che prende questo file come riferimento e non lo sostituisce: se un suo consiglio va contro queste regole, vince questo file.

## Colore
| Nome | Valore | Ruolo |
|---|---|---|
| `--primario` | #730b2d | Bordeaux del logo: intestazione, pulsanti, blocco in alto, titoli in evidenza (10,9:1 su sfondo) |
| `--primario2` | #8f1a3f | Hover dei pulsanti, link |
| `--tenue` | #f6e7ec | Sfondi tenui: etichette, riquadri data |
| `--sfondo` | #ffffff | Sfondo pagina: bianco, come lo sfondo del logo |
| `--pietra` | #efebe9 | Fondo del piè di pagina e superfici neutre |
| `--lichene` / `--lichene-bg` | #5e6b4f / #e8eee3 | Famiglia "positivo": posti liberi, posto confermato, pubblicato, fatto (4,8:1); nel tema scuro #a9b896 / #26301f |
| `#ffffff` | bianco | Schede e moduli; il logo sta sempre su bianco o in bianco su bordeaux |
| `--testo` | #33292c | Testo principale |
| `--grigio` | #6b5f63 | Testo secondario (5,7:1) |
| `--bordo` | #e3dcdc | Bordi e divisori |
| `--bordo-campo` | #9c8a90 | Bordo di campi e menu a tendina (3:1); nel tema scuro #7d6a70 |
| `--accento` / `--accento-bg` | #7a4f0c / #f6ecd9 | Famiglia "attenzione" (ocra): scadenze, lista d'attesa, posti finiti, cose da fare, sfide dell'anno – 6,1:1 |
| `--rosso` / `--rosso-bg` | #b3261e / #fbe9e7 | Errori ed eliminazioni, etichette "rimandata", "annullata", "non riuscita"; nel tema scuro #ff8a80 / #3d1c1a |
| `--marchio` | #730b2d | Fondi pieni bordeaux con testo bianco (fasce, pulsanti, scelte attive); nel tema scuro #7d1535 |
| `--segnavia` | #730b2d | Segni del marchio: segnavia, scudi dei badge, grafiche dei blocchi; nel tema scuro #b3415f |
| `--interruttore-spento` | #8f8186 | Binario dell'interruttore sì/no spento (acceso: `--marchio`); nel tema scuro #857278 |

Regole: il bordeaux è l'unico colore forte. Niente sfumature decorative: l'unica velatura è sopra le foto, per leggere il testo.
I colori stanno solo nelle variabili di `src/app/stili.css` (e nelle sostituzioni di `tema-scuro.css`): niente
esadecimali scritti a mano nei componenti e niente doppioni come colori Tailwind (`@theme` tiene solo caratteri e raggi).

**Etichette** (`.tag`): cinque famiglie, il colore dice che cosa significa l'etichetta, non da che pagina viene.

| Famiglia | Classe | Aspetto | Esempi |
|---|---|---|---|
| Dato | `tag dato` | Senza fondo, filo `--bordo`, testo `--grigio` | km, m D+, prezzo, difficoltà, disdetto, assente |
| Informazione | `tag` | Fondo `--tenue`, testo `--primario` | evento, solo soci, aperta a tutti, ospite, Oggi |
| Attenzione | `tag attenzione` | Ocra (`--accento` su `--accento-bg`) | da confermare entro, lista d'attesa, completo, quota in scadenza, AICS da fare, sfide |
| Positivo | `tag ok` | `--lichene` su `--lichene-bg` | posti liberi, sei iscritto, posto confermato, pubblicata, nel foglio |
| Errore | `tag errore` | `--rosso` su `--rosso-bg` | rimandata, annullata, non riuscita, disdetta dal direttivo |

`terra` e `giallo` valgono come attenzione, `verde` come positivo, `rosso` come errore, `grigio` (bozze) come dato.

Uscite annullate o rimandate (change `uscite-annullate-chiare`): lo stato va sotto il titolo con l'icona `attenzione` e
il testo in `--rosso` (`.stato-fermo`), la data e il segnavia si spengono (`--pietra`, `--grigio`), posti liberi e
"iscrizioni entro" spariscono. In home una striscia `.avviso-ferma` (`--rosso-bg`, icona rossa) sopra il cartello del
prossimo evento valido. Niente barre colorate di lato: il colore sta nel fondo e nell'icona.

Versioni del logo in public/img: `logo-completo.png` (su chiaro), `logo-completo-bianco.png` e `marchio-bianco.png` (su bordeaux), `logo.png` (icona quadrata).

## Tipografia
- Una sola famiglia: **Barlow Semi Condensed** (600, 700) per titoli e interfaccia, vicino al lettering DIN del logo; **Barlow** (400, 500, 600, corpo 17 px) per il testo. Titoli in maiuscolo/minuscolo normale: il maiuscolo è riservato al nome nel logo. Riserva: Arial ridotto con `size-adjust` alla larghezza di Barlow ("Barlow riserva" e "Barlow Semi Condensed riserva" in `public/fonts/caratteri.css`), poi Arial Narrow / system-ui.
- Scala (variabili `--fs-*`): 36 / 28 / 22 / 18 / 16 corpo / 14 meta / 12 etichette; titolo principale fluido 35–58 px.
- Interlinea: 1.15 titoli, 1.55 corpo. Righe di testo massimo ~68 caratteri (`max-width: 38rem`).
- Titoli delle schede dell'area sempre 22 px (`--fs-xl`), che siano h2 o h3; testo delle schede al massimo 75
  caratteri per riga, domande frequenti in una colonna di 46rem, privacy e statuto in 42rem con titoli di sezione a 22 px
  e, per la privacy, un indice in testa.
- Numeri sempre col punto delle migliaia anche sotto 10.000 ("3.050 m", `migliaia()` di `src/shared/formatta.ts`):
  l'italiano di sistema scrive "3050".
- Testi dentro i disegni SVG che si rimpiccioliscono (profilo dei livelli) mai sotto 12 px da telefono.

## Spaziatura (variabili `--sp-1`…`--sp-8`)
- Base 4 px: 4, 8, 12, 16, 24, 32, 48, 64, 96.
- Sezioni: 64 px da telefono, 96 px da computer. Larghezza contenuto 1080 px, margini laterali 16 px (telefono) / 24 px.

## Forme e profondità
- Raggi: `--r-s` 8 (campi), `--r-m` 14 (finestre, riquadri interni), 20 px per le schede, `--r-pill` 999 (pulsanti, etichette, schede di navigazione).
- Schede senza bordo con un'ombra morbida e leggera (vedi "Aggiornamento moderno"); dentro una scheda i riquadri usano solo il bordo 1 px `--bordo`, senza ombra.

## Componenti
- **Pulsante primario**: bordeaux pieno, testo bianco, 600, altezza ≥44 px. Hover `--primario2`. Focus: contorno 2 px `--primario` (bianco su fondo bordeaux) distanziato 2 px. Disabilitato: fondo `--pietra`, testo `--grigio`, mai un bordeaux sbiadito.
- **Pulsante sulle fasce bordeaux** (blocco in alto, "Cammina con noi", invito): bianco con testo bordeaux, anche nel tema scuro; nel cartello della prossima uscita resta bordeaux pieno.
- **Pulsante secondario**: bianco con bordo bordeaux. **Discreto**: solo testo bordeaux sottolineato.
- **Due misure di pulsante**: normale (≥44 px) e piccolo (`.btn.pic`, 36 px col mouse, 44 px al tocco); nelle righe di
  filtri il piccolo si allinea ai menu a tendina (44 px). Tondi e icone toccabili (profilo, menu ☰) 44 px.
- **Elimina**: discreto in rosso (`.btn.elimina`), in fondo alla riga dei pulsanti, sempre con conferma; mai pulsante rosso pieno accanto alle altre azioni.
- **Finestra di conferma** (`useConferma()` di `componenti/Conferma.tsx`): per ogni azione che non si può annullare,
  mai `confirm()` del browser. Titolo a domanda, una frase su cosa succede, "Annulla" secondario a sinistra con il
  focus, a destra il pulsante con il verbo dell'azione ("Elimina l'uscita", "Invia 12 email"); rosso pieno solo qui e
  solo per le cancellazioni. Per invii a gruppi, eliminazione di uscite con iscritti o di pagine e unioni di persone,
  la spunta "Ho controllato e so che non si può annullare" accende il pulsante.
- **Avvisi** (`avvisa()` di `componenti/Avvisi.tsx`): esiti ed errori che non stanno in un modulo compaiono in basso
  nella pagina, con il filo del segnavia a sinistra e "Chiudi l'avviso"; restano finché non si chiudono. Mai `alert()`.
- **Schede di navigazione dell'area**: una sola riga; da telefono scorre di lato con la scheda attiva in vista.
- **Direttivo**: i gruppi (Uscite, Soci, Sito, Gestione) da computer stanno in una barra di 36rem a sinistra, non
  larga quanto la pagina; fra le schede e il contenuto 24 px. Le funzioni del sito sono divise in gruppi che si aprono,
  con quante sono accese. I ruoli che cambiano cosa vede una persona (Direttivo, togliere Socio) chiedono conferma.
- **Link**: `--primario2`, sottolineati nel testo. Un titolo che porta a una pagina (scheda evento, canale nei
  contatti, documento) non è sottolineato: ha la freccina › a destra e si sottolinea al passaggio del mouse.
- **Campi**: bordo `--bordo-campo` (3:1 sul fondo, #9c8a90; nel tema scuro #7d6a70), raggio 8, altezza ≥44 px anche per i
  menu a tendina, etichetta sopra; errore sotto il campo in `--rosso`. Caselle e radio 22 px.
- **Righe che si aprono** (`details`): sempre con un segno che si apre, la freccina disegnata che gira; se il segno di
  sistema è nascosto si mette la freccina.
- **Scheda uscita**: blocco data (tenue) a sinistra + titolo, meta, etichette, azione.
- **File di schede che scorrono di lato** (uscite successive): col mouse due frecce tonde da 44 px sopra la fila; al
  tocco si scorre con il dito e le frecce non ci sono.
- **Pagina non trovata**: card con il filo del segnavia, "Qui il sentiero finisce" e due strade (prossimi eventi,
  home), mai solo una riga di testo.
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
- **Sfide dell'anno in ocra** (`--accento`) con l'anno scritto sullo scudo: tra i segni del gioco l'ocra è riservata
  alle sfide e alle loro barre (fuori dal gioco è il colore delle etichette "attenzione"), così non si confondono con i badge per sempre (bordeaux).
- Livelli come **profilo di montagna** a gradini (Fondovalle → Vetta) con il punto "sei qui": è l'unico altro uso del
  profilo oltre al blocco in alto della home.
- Passaporto: 12 caselle, timbro bordeaux ruotato di poco nei mesi con un'uscita, mese abbreviato nelle vuote.
- Obiettivo di gruppo: banda bordeaux piena con barra bianca, solo totali, mai classifiche fra soci.
- **Animazioni d'ingresso ammesse**: lo scudo della finestra "Badge nuovo" (breve, solo con
  `prefers-reduced-motion: no-preference`), la storia "Il tuo anno con 3/5" (sotto) e la dissolvenza tra le pagine
  dell'app installata (sezione "App installata").
- **Storia "Il tuo anno con 3/5"** (change `anno-storia-animata`): l'unico posto del sito fatto per muoversi, perché
  diventa un video da condividere. Schermo intero 9:16 disegnato su canvas, fondo bordeaux pieno (finale #28060F),
  uguale nel tema chiaro e scuro; Barlow Semi Condensed per numeri e titoli, occhielli in rosa #F2A7BE maiuscolo
  spaziato, etichette dei numeri in giallo #FAD25A, testi secondari #F5E9ED. Movimenti brevi (entro 1,8 s): testi che
  salgono e compaiono, numeri che contano, barre che crescono, crinale e profilo che si disegnano. Con "riduci
  movimento" o "Animazioni: no" ogni schermata è ferma e già completa e la storia non va avanti da sola. Pulsanti a
  pillola bianchi (principale) o con bordo bianco sopra la storia.
- **Decorazioni di stagione** (change `tema-stagionale`): l'unica decorazione ammessa oltre a questo. Vivono solo
  nella testata bordeaux, attorno al profilo delle montagne (sul crinale o nella fascia di cielo sopra, a destra del
  titolo), mai sopra testi, foto o pulsanti; piccole, nei colori del sito (giallo sole #F2B632, rosa #F6A9C0,
  bianco, verde #8FC4A0, foglie ocra e ruggine), niente emoji. Muovono solo posizione e trasparenza, si fermano dopo
  30 secondi e sono ferme con "riduci movimento" o "Animazioni: no"; il disegno fermo deve essere completo.

## Aggiornamento "moderno" (dic 2026)
- Intestazione trasparente sopra il blocco in alto, piena (bordeaux con sfocatura) quando si scorre; pulsante "Diventa socio" bianco nel menu.
- Titolo in alto 42–83 px, interlinea 0.98, spaziatura stretta; marchio delle montagne in filigrana al 7%.
- Pulsanti a pillola; schede senza bordo con ombra morbida (raggio 20 px); leggero sollevamento al passaggio del mouse (spento con "riduci movimento").
- Uscite successive in una fila scorrevole.
- Fascia bordeaux "Diventa socio" prima del piè di pagina (nascosta in Associazione e Area soci); piè di pagina scuro #2b1d22 con il marchio bianco.

## App installata (spec pwa, change transizioni-app-installata)
- L'app installata fa le stesse cose del sito aperto dal browser: niente funzioni solo per l'app. Può avere al massimo
  ritocchi nell'aspetto, decisi in automatico quando il sito è aperto dall'icona (`inApp()` in `src/app/transizioni.ts`).
- Unico ritocco oggi: passando da una pagina all'altra il contenuto sfuma in 0,18 s e la testata resta ferma (View
  Transitions). Mai scorrimenti o altri movimenti; spenta con "riduci movimento" e "Animazioni: no". Nel browser il
  cambio di pagina resta immediato.

## Menu da telefono (spec sito-pubblico "Menu da telefono", change menu-telefono)
- Sotto i 760 px, nel browser e nell'app installata, il menu è una barra bordeaux (`--marchio`, come la testata)
  fissa in basso con cinque voci con icona a tratto ed etichetta: Home, Eventi, Area soci, Associazione, Altro.
  Voce attiva: testo bianco pieno e pillola bianca al 22% dietro l'icona; le altre in rosa chiaro #f3dde4.
- "Altro" apre un pannello dal basso (superficie, angoli in alto da 22 px, velo scuro) con righe da 56 px: icona in
  `--segnavia`, titolo in Barlow Semi Condensed, freccia in `--grigio`; in fondo "Diventa socio" pieno e
  "Installa l'app" con bordo. Nessuna animazione d'apertura.
- Nella testata da telefono restano solo logo e profilo. Tutto ciò che sta fisso in basso (avvisi, anteprima) sale
  di `--barra-sotto`; la barra si toglie mentre si scrive in un campo.

## Tema scuro (spec sito-pubblico, "Tema chiaro e scuro")
- Si sceglie dal menu utente (Automatico, Chiaro, Scuro); con Automatico segue il dispositivo. Variabili in `src/app/tema-scuro.css`.
- Fondo `--sfondo` #1b1416, superfici `--superficie` #271d20, testo #f1e7ea. Il bordeaux del marchio (`--marchio` #7d1535) resta su testate, pulsanti, fasce e scelte attive dei selettori; dove il bordeaux fa da colore del testo diventa rosa chiaro (`--primario` #e889a6) per restare sopra 4,5:1.
- Il rosa è solo per i testi: i segni (segnavia, scudi, grafiche, interruttori accesi) usano `--segnavia` #b3415f, un bordeaux più chiaro che si vede sul fondo scuro. Testo bianco mai su rosa.
- Niente colori scritti a mano per superfici e fondi: si usano le variabili, così il tema scuro li cambia da solo (per esempio il profilo delle montagne prende `--sfondo`). Dove serve un fondo bianco fisso (logo, avatar), il testo sopra usa il bordeaux del marchio.

## Quiz della serata (change quiz-annuale)
Il quiz su `quiz.trequintitrekking.it` è un mondo a parte, giocoso e in movimento, che resta riconoscibile come
Tre Quinti. I suoi colori restano nel quiz: nel sito la card "Quiz della serata" della home è una superficie del sito con
il titolo bordeaux. Le regole sopra su animazioni e decorazioni valgono per il sito, non per il quiz.
- **Dove sta**: `src/quiz/` (Tailwind 4 in `src/quiz/quiz.css`), componenti del mondo in `src/quiz/Mondo.tsx`,
  avatar in `src/quiz/Avatar.tsx`. Prototipo approvato: https://claude.ai/artifact/KDQ3Wqi2Zahws4SL7KAmWt
- **Colori**: bordeaux #730B2D (montagne, pulsanti principali), verde bosco #2F6B45 (prati, scelte attive,
  "collegato"), giallo sole #F2B632 (sole, evidenza del proprio avatar, "A caso"), azzurro cielo #9FD0EE/#BFE0F4,
  inchiostro #2B1D22. Stessi caratteri del sito (Barlow e Barlow Semi Condensed, locali).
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
  sta guardando (verde bosco le conferme, che spariscono dopo 5 secondi; rosso gli errori, che restano finché si chiudono).
- **Movimento**: solo CSS, mai bloccante; tutto spento con "riduci movimento". Suoni generati al momento,
  disattivabili, mai prima di un tocco. Anche qui niente emoji come icone.
