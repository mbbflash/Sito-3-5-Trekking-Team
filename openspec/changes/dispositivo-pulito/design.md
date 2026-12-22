# Design

## Decisioni

**Una funzione sola.** `pulisciDispositivo()` in `src/app/pwa/dispositivo.ts` contiene l'elenco delle chiavi legate alla
persona; chi le usa le importa da lì, così una chiave nuova ha un solo posto dove essere aggiunta. Restano tema, aspetto, suoni,
invito di un amico e gettone di gioco del quiz, che non dicono chi era entrato.

**Uscita in sospeso.** Un segno in `localStorage` si scrive prima di chiamare `/api/logout` e si toglie quando risponde. Finché
c'è, `/api/me` non si chiama: prima si riprova a chiudere. Vale per rete assente e per errori del server. Un nuovo accesso
riuscito lo toglie.

**Altre schede.** `BroadcastChannel` `tq-socio` annuncia chi è collegato (o nessuno). Una scheda con una persona diversa azzera
la sua e si ricarica: così spariscono anche i dati nello stato dei componenti. Il canale si apre solo in una scheda dove qualcuno
è entrato, per non togliere ai visitatori il ritorno rapido alla pagina prima. Dove il canale non c'è, resta la difesa sotto.

**Copie.** Una copia si salva solo se nel database c'è quella di `/api/me` della stessa persona, nella stessa transazione: una
scheda rimasta indietro non può ricreare i dati dopo l'uscita.

**Testi in preparazione.** Hanno `utente` e `quando`. Alla fine della sessione restano, perché di solito rientra la stessa
persona; al primo accesso si tolgono quelli di altri, quelli scaduti e quelli senza proprietario salvati prima di questa change.
Senza nessuno collegato non se ne scrivono.

**401.** Alcune rotte rispondono 401 per motivi loro. Prima di cancellare si chiede a `/api/me` se la sessione c'è ancora; senza
risposta non si cancella niente.

## Guide web moderne

- `privacy`: cancellare i dati appena finisce lo scopo, niente dati personali in `localStorage` oltre il necessario.
- `security`: messaggi tra schede dello stesso sito con contenuto controllato; niente parametri dell'indirizzo messi così come
  sono nei percorsi.
- `js`: codifica degli indirizzi, niente eventi costruiti a mano.

La guida `security` consiglia anche l'intestazione `Clear-Site-Data` all'uscita. Non si usa: `"storage"` toglierebbe anche tema,
aspetto e service worker, e senza rete, il caso che serve di più, l'intestazione non arriva.

## Rischi

- Chi ha un testo salvato prima di questa change senza proprietario lo perde al primo accesso. Riguarda solo salvataggi non
  riusciti dell'editor e "Nuova uscita" lasciata a metà.
- La durata della copia si basa sull'orologio del dispositivo.
