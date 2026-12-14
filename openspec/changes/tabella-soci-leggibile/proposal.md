# Proposal

## Why

Nell'elenco Direttivo > Soci, da computer, la tabella esce dal bordo destro della pagina: le colonne Contatti e
Accesso sono così strette che email, telefono, l'etichetta "Mai entrato", il pulsante "Invia email" e "Ultimo accesso"
vanno a capo lettera per lettera, la tendina del tipo di tessera è vuota perché schiacciata e i pulsanti in fondo alla
riga (Altre email, Unisci, Nuova password, Rimuovi Google, Disattiva) vengono tagliati. Matteo (13 dicembre 2026) ha
chiesto di sistemare la grafica.

## What Changes

- Nome e contatti nella stessa colonna **Socio**: sotto il nome, email principale, altre email e telefono, uno per
  riga, mai spezzati a metà (un indirizzo troppo lungo finisce con i puntini e si legge intero passandoci sopra).
- **Tipo e quota** in una colonna sola: tendina con "Partecipante" / "Sostenitore" larga abbastanza da leggersi, anno
  della quota sotto.
- Colonna **Accesso** con larghezza minima: etichetta del metodo, email Google, "Ultimo accesso" (tolto quando il socio
  non è mai entrato, perché ripete l'etichetta), stato dell'invito e pulsante "Invia email" su una riga ciascuno.
- Le azioni meno frequenti (Altre email, Unisci, Nuova password, Rimuovi Google, Disattiva/Riattiva) vanno in un menu
  **Azioni** per riga, che si chiude dopo la scelta, con Esc o con un clic fuori.
- Su telefono resta la vista a schede; tipo e quota stanno affiancati e i ruoli su una riga sola quando c'è posto.
- Nessun cambio di dati, API o permessi: cambia solo come è disposto l'elenco.

## Impact

- `src/app/pagine/area/Direttivo.tsx` (elenco soci e nuovo componente `MenuAzioni`), `src/app/stili.css`,
  `src/app/tema-scuro.css`, una nuova icona in `src/app/componenti/icone-svg.ts`.
- Test end-to-end dell'anteprima aggiornato: le azioni si aprono dal menu Azioni.
