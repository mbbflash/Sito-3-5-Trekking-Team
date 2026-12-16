## Why

La revisione del codice del 16 dicembre ha trovato nell'interfaccia una serie di difetti che fanno perdere dati scritti, mostrano esiti falsi o portano alla pagina sbagliata (voci A11, A12, A13, M32-M42, B35-B55). Nessuno cambia l'aspetto del sito: sono comportamenti da rendere affidabili.

## What Changes

- **Area soci**: dopo l'accesso con Google il rimando alla pagina chiesta avviene una volta sola (A11); dopo una sessione scaduta il nuovo accesso non mostra i dati in memoria di chi c'era prima (B55); la fila delle schede non torna indietro mentre la si scorre (B53); link verso `/eventi` invece del vecchio `/uscite` (B54).
- **Direttivo**: l'anno della quota si salva uscendo dal campo o con Invio, solo con quattro cifre (A12); "Approva" aggiorna anche l'elenco Soci (B46); i pulsanti per ordinare l'elenco non perdono il focus (B45); la finestra del passaggio resta aperta se il salvataggio fallisce (M42); "Ricontrolla adesso" del foglio Wrapped va sempre al server e mostra l'errore (M37); link alla ricevuta funzionante nell'anteprima con dati finti (B49); pulsante "Disattiva comunque" nel Foglio soci quando la soglia di sicurezza ha fermato le disattivazioni (change soglia-foglio-soci); voce "account del socio" nel registro (change accessi-robusti).
- **Nuova uscita e editor**: svuotare il titolo non cancella più le altre modifiche (A13); `?passo=4` apre il primo passo con dati mancanti (B42); due clic rapidi su "scegli uscita" tengono l'ultima scelta (B43); autosalvataggio e Pubblica passano in fila e non danno un falso conflitto (M33); Ctrl+Z in una finestra non annulla i blocchi (B44); chiavi delle query allineate (M41); il calendario delle decorazioni non perde quanto scritto a un nuovo caricamento (B48).
- **Pagine pubbliche**: i pulsanti dei blocchi verso `/foto`, `/api`, `/quiz` e i file fanno una navigazione completa (M34); "Ultima escursione" salta le uscite annullate (B37); galleria senza foto valide nascosta (B39); avviso "Bozza" anche per le uscite in bozza (B41); solo un 404 è "Pagina non trovata", senza rete lo si dice (B40).
- **Iscrizioni**: moduli di iscrizione con il pulsante fermo durante l'invio (B35); niente modulo ospite a iscrizioni scadute o non ancora aperte (B36); errore visibile se l'annullamento non riesce (M39); i dati di Google riempiono solo i campi vuoti del modulo di adesione (B38).
- **Tutto il sito**: pagina d'errore in italiano al posto di quella grezza del router, con una ricarica automatica quando manca un file della versione precedente (M32); le query riprovano solo sugli errori del server (M36); lo scorrimento in cima non annulla le ancore né Indietro (M38); date dei registri nel giorno di Roma (B47); immagine "Il tuo anno" non ridisegnata a ogni render (M40); copertine social con errore gestito e foto liberata (B52); "Esci" senza rete lo dice e chiude l'accesso al ritorno della rete (M35).
- **Service worker**: "Aggiorna" funziona anche nelle schede dove la versione nuova è stata attivata da un'altra scheda (M32); la copia offline non si cancella su un errore 5xx passeggero (B50); il clic sulla notifica porta alla pagina giusta anche con il sito già aperto (B51).
- Testo dell'informativa sul contatto di emergenza: cancellato 30 giorni dopo l'uscita dai soci (change soglia-foglio-soci).

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `interfaccia`, `pwa`, `gestione-direttivo`, `pagine-sito`, `iscrizioni-uscite`, `adesione-soci`: comportamenti affidabili descritti sopra.

## Impact

- File in `src/app/` (nuovo `componenti/ErrorePagina.tsx`), `src/app/pwa/registra.ts` e `src/app/pwa/sw.ts`. Revisione di design con Impeccable sulle schermate toccate.
- Login: solo lato browser (pulizia della cache al nuovo accesso e chiusura dell'accesso rimasta in sospeso dopo "Esci" senza rete); nessun cambio a sessioni, cookie o permessi sul server.
- Nessuna modifica allo schema, ai workflow o alle dipendenze.
