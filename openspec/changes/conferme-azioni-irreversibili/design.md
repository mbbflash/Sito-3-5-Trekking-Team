## Context

`Modale` (`src/app/componenti/Pagina.tsx`) gestisce già focus, nome accessibile e pagina ferma sotto
(`useBloccaScorrimento`). Ogni `Modale` ascolta Esc sul `document`: con due finestre annidate Esc le chiuderebbe
entrambe. I `confirm()` sono sparsi in una ventina di file, spesso dentro funzioni `async` che fanno
`if (!confirm(...)) return;`.

## Goals / Non-Goals

**Goals:** un solo modo di chiedere conferma, leggibile sul telefono, che non si approva premendo Invio a caso;
cambio meccanico dei punti esistenti senza toccare la logica.

**Non-Goals:** cambiare le regole del Worker (le conferme sono solo interfaccia), sostituire `alert()`, chiedere la
password per confermare.

## Decisions

1. **Hook a promessa**: `const chiedi = useConferma()` e `if (!(await chiedi({...}))) return;`. Così ogni
   `confirm()` diventa una riga equivalente e la logica attorno non cambia. Un `ConfermaProvider` in cima all'app
   (e al quiz) disegna una finestra alla volta; una seconda richiesta mentre la prima è aperta risponde `false`.
2. **Opzioni**: `titolo` (domanda breve), `testo` (cosa succede), `conferma` (verbo dell'azione), `pericolo`
   (pulsante bordeaux pieno invece che secondario quando si cancella), `spunta` (testo della casella del livello
   forte), `dettagli` (contenuto in più, per esempio l'elenco dei destinatari). Valori predefiniti: "Conferma",
   nessuna spunta.
3. **Focus su Annulla**: all'apertura il focus va su "Annulla"; Esc e clic fuori valgono Annulla. Con la spunta il
   pulsante resta spento finché non è messa.
4. **Esc solo in cima**: `Modale` tiene un contatore delle finestre aperte (come `useBloccaScorrimento`) e reagisce
   a Esc solo se è l'ultima aperta.
5. **Livello forte**: email a più persone (annullare o rimandare un'uscita con iscritti, modifica di data/ora/
   ritrovo con iscritti, email di primo accesso a tutti, comunicazioni dal sito), eliminare un'uscita con iscritti,
   eliminare una pagina del sito, unire due persone. Tutto il resto livello normale.
6. **Quiz**: usa lo stesso componente; se il foglio di stile del quiz non ha le classi della finestra, si
   aggiungono lì le poche regole che servono, con i colori del quiz.
7. **Test**: un helper e2e `conferma(page, testo?)` che clicca il pulsante della finestra, al posto di
   `page.once('dialog', d => d.accept())`.

## Risks / Trade-offs

- Un passaggio in più per azioni frequenti (togliere un'iscrizione): resta un clic, ma con la finestra del sito
  invece di quella del browser. Accettato: è la richiesta.
- Tanti file toccati in una PR: il cambio è meccanico e coperto da test API ed e2e; nessuna logica nuova.

Nessun impatto sul piano gratuito di Cloudflare: solo frontend.
