# Design

## Context

Le spiegazioni esistono già nelle tabelle "Chiavi che scadono", "Chiavi senza scadenza" e "Impostazioni salvate come secret" di
`docs/contributi-e-segreti.md`, una riga per chiave con uso, posto, conseguenze e rinnovo, o con il contenuto. Il pannello salva in `impostazioni` solo nome e data. Le PR di soli documenti saltano i
test ma non `npm run lint`.

## Goals / Non-Goals

**Goals:**
- Chi apre la card capisce ogni chiave senza andare su GitHub.
- Guida e pannello non possono dire cose diverse.

**Non-Goals:**
- Rendere modificabili dal pannello i testi delle chiavi conosciute.

## Decisions

1. **Testi nel codice del frontend**, in `src/app/chiavi-sito.ts`, abbinati per nome senza badare alle maiuscole. Scartato il salvataggio
   nel database: i testi invecchierebbero lì e bisognerebbe scriverli a mano.
2. **La guida resta scritta a mano e un controllo la confronta con i testi.** `scripts/chiavi-guida.ts` legge le tre tabelle, toglie la
   formattazione e i rimandi tra parentesi ad altri documenti, e si ferma elencando le differenze. Sta in `npm run lint` perché è l'unico
   passo che gira anche nelle PR di soli documenti: come test, una PR che cambia solo la guida passerebbe e la rottura uscirebbe in quella
   dopo. Scartata la lettura della guida dentro il pannello: porterebbe nel browser tutto il documento e un interprete di tabelle.
3. **La nota c'è solo per le chiavi sconosciute** e si salva solo se scritta, così le righe esistenti restano identiche. Nella stessa
   riga JSON, al massimo 200 caratteri.
4. **Gli altri secret in sola lettura e chiusi**, dopo il pulsante Salva: sono da consultare e non devono allungare il modulo né sembrare
   campi da compilare. Le impostazioni hanno solo nome e contenuto, come nella guida. Il link alla guida sta fuori dalle sezioni.
5. **Il nome ha un campo più largo e un carattere più stretto** (Barlow Semi Condensed, già nel sito); il conto dei giorni scende sotto. Così
   i nomi veri si leggono per intero anche a 360 px.

Guide web moderne: `html` (`dl` per le coppie voce e testo, `details` per le sezioni chiuse), `forms` (etichetta e aiuto collegati al campo della nota),
`accessibility` (titoli in ordine, link con un nome che dice di quale chiave parla), `css`.
Skill Cloudflare: il Worker non cambia, cambia solo il controllo condiviso dei dati.

## Risks / Trade-offs

- [Un secret nuovo entra nella guida e non nel pannello] → il controllo si ferma e dice quale riga manca.
- [La pagina si allunga] → testi brevi e sezioni chiuse per tutto quello che non scade.
- [Qualcuno scrive il valore nella nota] → l'aiuto del campo lo vieta.

## Migration Plan

Nessuna migrazione. La versione precedente del sito ignora la nota.
