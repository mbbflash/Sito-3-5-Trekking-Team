## Context

Il generatore di post (`Social.tsx`) ha già un campo firma libero, disegnato da `disegnaPost` in basso a sinistra.

## Goals / Non-Goals

**Goals:** firma e logo predefiniti solo per "Curiosità"; contrasto garantito.
**Non-Goals:** cambiare gli altri tipi di post, il calendario o le copertine; gestire più guide.

## Decisions

- **Costanti in `testi-social.ts`**: `FIRMA_GUIDA`, `RUOLO_GUIDA`. I campi partono con questi valori e compaiono solo sul tipo "curiosita"; `schedeDaDisegnare` scarta firma e ruolo per ogni altro tipo, così la guida non può finire nelle grafiche dell'associazione (richiesta esplicita).
- **Logo**: `logo-guida.png` (volpe senza scritta) caricato in `preparaRisorse` solo quando serve; disegnato in un cerchio bianco di 96 px (post) / 110 px (storia) a sinistra della firma, che si sposta a destra del cerchio. Il cerchio bianco evita il blu petrolio sul velo bordeaux (contrasto insufficiente).
- Il logo compare nelle curiosità con firma non vuota (`guida: true`); se la firma si cancella spariscono firma e logo.
- Se l'immagine non si carica, si disegna solo la firma (nessun errore).

## Risks / Trade-offs

- Handle scritto nel codice: se cambia profilo serve una modifica. Accettabile, è una sola costante.
