## Why

Il 18 dicembre il direttivo ha annullato un'uscita mandando agli iscritti, con "Invia dal sito", il modello di testo
"Annullamento", ma senza cambiare lo stato dell'uscita. Per il sito l'uscita era ancora in programma: alle 17 è partito
il promemoria "domani c'è..." agli stessi iscritti, e pagina pubblica e calendario la mostravano ancora come normale.
Il rischio è che qualcuno vada comunque al ritrovo.

Il promemoria esclude già le uscite annullate (spec iscrizioni-uscite "Promemoria la sera prima"). Il problema è che
l'email di annullamento e lo stato dell'uscita sono due gesti separati, e il primo da solo sembra bastare.

## What Changes

- Se l'uscita è in programma e oggetto o testo parlano di annullamento o rinvio ("annullata", "cancellata",
  "rimandata", "rinviata", "rinviamo"...), la sezione Comunicazioni lo fa notare: senza cambiare lo stato la sera
  prima parte comunque il promemoria. Offre la casella "Con Invia dal sito segna anche l'uscita come Annullata" (o
  Rimandata) e il pulsante "Segna come annullata" del menu dello stato, per chi scrive con posta, copia o Telegram.
- La casella è già spuntata col modello "Annullamento"; col testo libero parte vuota, perché le parole possono
  ingannare. "Annullare l'iscrizione" non fa scattare l'avviso.
- Con la casella spuntata "Invia dal sito" diventa "Annulla l'uscita e invia" (o "Rimanda l'uscita e invia"): dopo la
  conferma forte il sito cambia lo stato (con voce nel registro) e manda il testo scritto agli iscritti. L'email
  automatica di annullamento o rinvio non parte per chi riceve già la comunicazione; parte solo per la lista d'attesa.
- Se la casella resta vuota, la conferma dell'invio ricorda ancora che l'uscita resta in programma.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `gestione-direttivo`: annullamento o rinvio mandato dal sito cambia anche lo stato; avviso quando il testo parla
  di annullamento o rinvio e l'uscita è in programma.

## Impact

- `src/worker/comunicazioni.ts`, rotta `POST /api/admin/eventi/:id/comunicazioni` (campo facoltativo `segna`),
  `src/shared/schemi.ts`.
- `src/shared/uscite.ts` (`parlaDiAnnullamento`), `src/app/pagine/area/IscrittiDirettivo.tsx` (sezione
  Comunicazioni), `src/app/stili.css`, server finto dell'anteprima.
- Nessuna modifica allo schema del database, ai permessi o alle dipendenze. La rotta resta la stessa, quindi il
  catalogo del connettore non cambia.
