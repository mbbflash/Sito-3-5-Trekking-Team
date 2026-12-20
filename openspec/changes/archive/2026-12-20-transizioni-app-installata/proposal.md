## Why

Matteo ha provato le transizioni tra le pagine (proposta 12 delle guide web moderne) e ha deciso di non metterle nel
sito aperto dal browser, che resta fermo come chiede `DESIGN.md`. Nell'app installata invece manca la barra del
browser e il cambio secco di pagina si nota di più: lì una dissolvenza breve rende il passaggio più morbido, come in
un'app. `DESIGN.md` oggi vieta ogni animazione d'ingresso e non dice come si comporta l'app installata.

## What Changes

- Solo quando il sito è aperto dall'app installata (`display-mode: standalone`, o `navigator.standalone` su iPhone),
  il passaggio da una pagina all'altra fa una dissolvenza di circa 0,2 secondi con le View Transitions; la testata
  resta ferma.
- Niente dissolvenza con "riduci movimento", con "Animazioni: no", nel browser normale e dove le View Transitions non
  ci sono (lì il cambio resta secco come oggi).
- `DESIGN.md`: la dissolvenza nell'app installata entra tra le animazioni ammesse, e una regola nuova dice che l'app
  installata fa le stesse cose del sito, con al massimo ritocchi nell'aspetto.

## Capabilities

### New Capabilities

### Modified Capabilities

- `pwa`: nuovo requisito "Passaggio tra le pagine nell'app installata".

## Impact

- Nuovo `src/app/transizioni.ts` (quando usare la dissolvenza, controllo `inApp` spostato qui da `Layout.tsx`),
  `src/app/main.tsx` (la navigazione chiede la transizione), `src/app/stili.css` (durata e testata ferma),
  `src/app/componenti/Layout.tsx`, `DESIGN.md`.
- Nessuna dipendenza nuova, nessuna zona sensibile; peso del primo caricamento praticamente invariato.
