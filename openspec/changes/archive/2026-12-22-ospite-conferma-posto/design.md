# Design

## Dati

`iscrizioni.da_verificare` (0 o 1) e `verifica_entro` (UTC). Il valore di partenza è 0, quindi soci e ospiti già iscritti
restano validi senza toccare le righe. Alternativa scartata: una data di conferma, che avrebbe chiesto di riempire tutte le
righe esistenti.

## Le 48 ore

Partono quando l'email è spedita e non quando entra in coda, perché il limite giornaliero può farla aspettare. Una copia
mandata a chi si iscrive di nuovo non allunga il tempo; al massimo due email in 24 ore per la stessa iscrizione. Il giro
orario cancella le iscrizioni scadute delle uscite a più di due giorni e fa subentrare la coda. Non fa niente se in quel
momento le email non possono partire (servizio non configurato, conferme spente, chiave dei link mancante).

Un ospite in lista d'attesa deve confermare anche lui, e subentra solo dopo.

## Link

È lo stesso link firmato della cancellazione, con un'altra pagina: arriva solo in quella casella e vale solo per
quell'iscrizione. Aprire la pagina non cambia nulla, serve il pulsante, perché i filtri antispam aprono i link da soli.

## Risposta del modulo

Con le email accese la risposta è uguale per chi è nuovo e per chi c'è già. La posizione in lista d'attesa sta nell'email
dopo la conferma. I contatori pubblici dei posti restano veri e quindi continuano a muoversi con le iscrizioni.

La casella si confronta senza la parte dopo il "+" e, su Gmail, senza i punti; si scrive sempre all'indirizzo indicato.
Chi è stato segnato disdetto può iscriversi di nuovo, come i soci.

## Interfaccia

`ConfermaPosto` e `Disdici` condividono la lettura del link in `componenti/LinkOspite.tsx`. Guide web moderne: `forms`,
`accessibility` e `accessible-error-announcement` (esito in una zona `role="status"` sempre presente, pulsante fermo durante l'invio).
