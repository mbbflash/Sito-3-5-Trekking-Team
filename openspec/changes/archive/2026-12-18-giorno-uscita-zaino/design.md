## Context

`GET /api/mie` dà già al socio data, ora, ritrovo, stato dell'uscita e la sua iscrizione (auto, posti, partenza,
lista d'attesa, disdetta). La Bacheca legge con `apiSocio`, che tiene una copia offline: la scheda del giorno si apre
anche senza rete. `linkMaps()` è in `StrumentiEvento.tsx`. Le impostazioni libere del direttivo stanno nella tabella
`impostazioni` (come la guida della prima uscita). Gli interruttori sono in `src/shared/funzioni.ts`.

## Goals / Non-Goals

**Goals:** tutto quello che serve la mattina dell'uscita in un colpo d'occhio, anche offline; lista dello zaino
semplice e modificabile dal direttivo.

**Non-Goals:** equipaggi con nomi, meteo, liste diverse per ogni uscita, salvataggio delle spunte sul server.

## Decisions

1. **Finestra**: la scheda compare se oggi (Roma) è il giorno dell'uscita, oppure è il giorno prima e sono passate
   le 14 (Roma). Calcolo nel browser in `src/shared/giorno-uscita.ts` (funzione pura, testata).
2. **Chi la vede**: iscrizione valida con il posto (`in_attesa = 0`, non disdetta) e uscita con `stato = ''`. Più
   uscite nella finestra = più schede, in ordine di data e ora.
3. **Contatto**: colonna `eventi.contatto_giorno TEXT` (massimo 120 caratteri, testo libero "Marco 333 1234567").
   Esce solo da `GET /api/mie`, quindi solo verso i propri iscritti; mai da `/api/eventi`, `/calendario.ics`, pagine
   pubbliche o email. Nella scheda il numero diventa un link `tel:` quando il testo contiene un telefono. Il
   salvataggio in `POST /api/admin/eventi` lo cambia solo se il campo è presente nella richiesta, così un client che
   non lo conosce non lo cancella.
4. **Zaino**: `impostazioni.chiave = 'zaino'`, valore JSON `{inverno: string[], primavera: [...], estate: [...],
   autunno: [...]}`, al massimo 40 voci per stagione da 80 caratteri. Stagione dal mese dell'uscita: dicembre-febbraio
   inverno, marzo-maggio primavera, giugno-agosto estate, settembre-novembre autunno. Liste di partenza in
   `src/shared/zaino.ts`. `GET /api/zaino` (soci) restituisce le quattro liste con `cache-control: private` e va nella
   copia offline. Solo per le escursioni (`tipo = 'escursione'`).
5. **Spunte**: `localStorage` chiave `zaino:<idEvento>` con gli indici spuntati; all'apertura della Bacheca si
   cancellano quelle di uscite non più nella finestra. Nessun dato sul server.
6. **Interruttori**: `giorno_uscita` (scheda intera) e `zaino` (solo la lista). Spento `zaino`, `GET /api/zaino`
   risponde con liste vuote e la card del direttivo resta per preparare le liste.
7. **Migrazione**: `ALTER TABLE eventi ADD COLUMN contatto_giorno TEXT;` col primo numero libero su `main`.

## Risks / Trade-offs

- Un telefono personale nel sito: lo scrive il direttivo solo se vuole, lo vedono solo gli iscritti, e sparisce
  dall'interfaccia dopo l'uscita (resta nella riga dell'uscita finché il direttivo non lo toglie). L'informativa lo
  dice.
- Piano gratuito: nessun cron nuovo, una lettura D1 in più per la Bacheca.
