## Why

La revisione del codice del 16 dicembre ha trovato alcuni problemi minori rimasti fuori dagli altri gruppi: foto e tracce lette per intero prima del limite di 5 MB e foto accettate solo per l'intestazione (B7); link automatici rotti da `__`, `==` e `^^` (B8); errori tecnici mostrati così come sono al direttivo (B9); ricevute orfane con due rinnovi inviati insieme (B14); errore 500 dando due volte insieme lo stesso badge (B15); riepilogo settimanale che può partire due volte o perdersi se salta il giro delle 8 (B16); telefoni con spazi o +39 e codici fiscali rimasti nei testi degli errori (B17); oggetto dell'avviso "Avvisami" senza il giorno (B18); oggetti lunghi con lettere accentate non divisi in più parole codificate (B19); codice amico con caratteri non tutti ugualmente probabili (B21); `replace('?', '?1')` fragile nelle comunicazioni (B22); blocco della scrittura sul foglio soci che scade a metà di una scrittura lunga (B24).

## What Changes

- Foto e tracce: dimensione dichiarata controllata prima di leggere il corpo; per le foto i primi byte devono corrispondere al formato.
- Link automatici come segnaposti prima della formattazione: un indirizzo con `__` o `==` resta intero, i segni in fondo restano fuori.
- Errori di database, rete o librerie solo nel log; al direttivo i messaggi scritti dal sito o uno generico.
- Rinnovi: le ricevute da cancellare sono quelle delle righe tolte davvero (`DELETE ... RETURNING`).
- Badge dato due volte insieme: il secondo riceve "ha già il badge".
- Riepilogo settimanale: il lunedì dalle 8 in poi, con il giorno segnato in un solo comando prima dell'invio.
- Testi degli errori: tolti anche telefoni a gruppi o con prefisso e codici fiscali.
- Oggetto di "Avvisami" con giorno e ora; oggetti non ASCII divisi in parole RFC 2047 da 75 caratteri.
- Codice amico con estrazione con rifiuto; `?1` scritto direttamente nella query delle comunicazioni.
- Blocco del foglio soci allungato prima di ogni modifica; se l'ha preso un'altra scrittura ci si ferma.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `piattaforma-sicurezza`: riepilogo settimanale anche dopo le 8, testi degli errori ripuliti, caricamenti controllati, errori tecnici solo nel log.
- `pagine-uscite`: link automatici interi.

## Impact

- `src/worker/` (rotte/direttivo, rotte/strumenti, rotte/statistiche, rinnovi, gioco, errori, lib/email, lib/risposte, amici, comunicazioni, soci-foglio), `src/shared/` (formatta, errori), test.
- Nessuna modifica allo schema o alle dipendenze; nessuna schermata cambia aspetto.
