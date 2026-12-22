# Proposal

## Why

Chi non è socio si iscrive a un'uscita aperta scrivendo solo nome ed email. Se l'indirizzo è sbagliato non riceve più
niente, e il direttivo non sa se quella persona viene davvero.

## What Changes

- L'ospite riceve un'email con il pulsante "Conferma il posto" e ha 48 ore. Intanto il posto è suo e nell'elenco del
  direttivo compare "email da confermare".
- Passate le 48 ore il posto si libera e tocca al primo in lista d'attesa. Negli ultimi due giorni prima dell'uscita non
  si libera più niente da solo, decide il direttivo.
- Il direttivo può confermare un ospite a mano con "Conferma posto".
- Promemoria, avvisi e comunicazioni partono solo verso indirizzi confermati. La prima email contiene i dati dell'uscita e
  nient'altro; il riepilogo con le scelte fatte arriva dopo la conferma.
- Dopo l'invio il modulo dice "Controlla l'email" a tutti. Chi era già iscritto riceve un'altra copia dell'email.
- La stessa casella scritta in modi diversi vale come una sola. Il nome accetta solo lettere, spazi, punti, apostrofi e
  trattini.

Per i soci non cambia niente. Se le email sono spente o non configurate l'ospite è iscritto subito, come adesso.

Dati personali: due colonne in più sull'iscrizione (da confermare, fino a quando), che si cancellano insieme a lei. Piano
gratuito: un'email in più per ogni ospite, nel limite comune delle 400 in 24 ore.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `iscrizioni-uscite`: conferma del posto dell'ospite, scadenza, risposta del modulo.
- `porta-un-amico`: contano solo gli ospiti che hanno confermato.
- `gestione-direttivo`: etichetta e conferma a mano nell'elenco degli iscritti.

## Impact

`src/worker/avvisi.ts`, `lista-attesa.ts`, `lib/email.ts`, `rotte/pubbliche.ts`, `rotte/direttivo.ts`; pagina nuova
`/conferma-posto` e rotta `POST /api/ospite/conferma`; migrazione `0036_ospite_da_verificare.sql`.
