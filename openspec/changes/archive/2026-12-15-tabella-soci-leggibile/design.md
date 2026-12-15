# Design

## Colonne

Da computer la pagina è larga al massimo 1240 px (circa 1150 px di contenuto). Le colonne passano da 9 a 7:
Socio (nome + contatti), Tessera, Tipo e quota, Sollecito, Accesso, Ruoli, Azioni. Socio e Accesso hanno una larghezza
minima e massima; email e indirizzi Google lunghi si accorciano con i puntini (`text-overflow: ellipsis`) e hanno il
testo intero nel `title`. Etichette e pulsanti non vanno mai a capo (`white-space: nowrap`).

## Menu Azioni

Pulsante secondario piccolo "Azioni" con freccia in giù (icona `giu`, niente emoji), `aria-expanded` e nome accessibile
"Azioni per Cognome Nome". Apre un elenco di pulsanti sotto il pulsante, allineato a destra (a sinistra su telefono).
È un pulsante che mostra e nasconde (schema disclosure), non un `role="menu"`, così i pulsanti restano raggiungibili
con Tab e i test li trovano come pulsanti. Si chiude dopo la scelta, con Esc o con un clic fuori.

Alternativa scartata: `<details>`, che non si chiude da solo con un clic fuori e lascia più menu aperti insieme.

## Telefono

Resta la vista a schede già esistente (`tabella-schede`); la colonna Socio non mostra l'etichetta, tipo e quota stanno
affiancati, i ruoli vanno su una riga, il menu si apre a sinistra.
