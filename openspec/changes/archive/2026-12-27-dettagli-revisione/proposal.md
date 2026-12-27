## Why

Ultimi punti della revisione del codice:

- due persone del direttivo sulla pagina della stessa uscita si coprono il lavoro senza saperlo: vince chi salva per
  ultimo. Le pagine del sito hanno già il controllo, quelle delle uscite no;
- nel pannello "tra N giorni" e la prossima uscita seguono il fuso del dispositivo e non quello di Roma, e il calcolo
  del giorno di Roma è riscritto in dodici posti;
- molti esiti ed errori dei moduli non vengono letti dai lettori di schermo;
- eliminando un'uscita con iscritti nessuno riceve un'email, ma la finestra di conferma non lo dice.

## What Changes

- La bozza della pagina di un'uscita ha una `versione`: salvataggio, pubblicazione, scarto e ripristino la mandano e
  ricevono 409 se nel frattempo la pagina è cambiata.
- Un solo calcolo del giorno di Roma, usato anche dalla prossima uscita.
- `Messaggio` si annuncia da solo.
- La conferma di eliminazione dice che non parte nessuna email e suggerisce di segnare prima l'uscita come annullata.

## Impact

- Codice: `src/worker/rotte/pagine-uscite.ts`, `storico.ts`, `direttivo.ts`, `src/worker/mcp/scritture.ts`,
  `src/app/pagine/area/Editor.tsx`, `src/app/componenti/Pagina.tsx`, `src/shared/testo.ts` e chi ne usa le date.
- Nessuna migrazione, nessuna dipendenza, nessun permesso cambiato.
- Un editor dell'uscita rimasto aperto durante la pubblicazione del sito va ricaricato: al primo salvataggio riceve
  l'avviso di conflitto.
