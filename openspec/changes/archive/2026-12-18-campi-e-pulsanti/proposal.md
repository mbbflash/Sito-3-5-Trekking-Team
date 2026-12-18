# Proposal

## Why

Il terzo check grafico con Impeccable (17 e 18 dicembre 2026) ha trovato che il bordo dei campi (`--bordo`, 1,35:1 sul
bianco) non si vede (WCAG 1.4.11 chiede 3:1), che i pulsanti piccoli `.btn.pic` sono alti 32-34 px anche su azioni
principali da telefono, che nelle righe dei filtri "Reset filtri" ed "Esporta CSV" non si allineano ai menu a tendina,
che il profilo e il menu ☰ sono bersagli da 38 px con forme diverse, che le caselle native sono di 13 px e che alcune
righe che si aprono (zaino, strumenti soci, "Come funziona" dei traguardi) non hanno nessun segno che si aprono.
Matteo ha chiesto di applicare tutte le correzioni del check (pacchetto C di sette).

## What Changes

- **Bordo dei campi**: nuovo token `--bordo-campo` (#9c8a90, 3,3:1; nel tema scuro #7d6a70) per campi, menu a tendina
  e aree di testo. I divisori restano `--bordo`.
- **Altezze**: campi e menu a tendina almeno 44 px; caselle e radio 22 px.
- **Due misure di pulsante**: normale e piccolo; il piccolo è 36 px col mouse e 44 px al tocco (`pointer: coarse`),
  con testo e icona centrati. Nelle righe dei filtri soci il piccolo è 44 px come i menu accanto.
- **Bersagli tondi**: profilo e ☰ a 44 px al tocco, il ☰ tondo come il profilo; pulsanti dell'editor 44 px al tocco;
  intestazioni che ordinano e nomi cliccabili almeno 24 px.
- **Righe che si aprono**: freccina disegnata che gira, come nelle Impostazioni, per zaino, strumenti dei soci e "Come
  funziona" dei traguardi.
- `DESIGN.md`: campi, misure dei pulsanti, righe che si aprono, token nuovo.

## Impact

- CSS: `stili-storici.css`, `stili.css`, `tema-scuro.css`. Nessun componente, API o testo cambia; peso invariato.
