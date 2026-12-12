# Design

## Calcolo del metodo di accesso

Funzione pura `metodoAccesso(socio)` in `src/shared/`, usata dal pannello e dall'anteprima:

| Google collegato | `ha_password` | `cambio_password` | Etichetta |
|---|---|---|---|
| no | 1 | 1 | Mai entrato |
| no | 1 | 0 | Solo password |
| sì | 0 | qualsiasi | Solo Google |
| sì | 1 | 0 | Google + password |
| sì | 1 | 1 | Google, password temporanea |

Il primo collegamento Google di chi non era mai entrato mette già `cambio_password = 0` e `ha_password = 0`
(rotta Google), quindi "Mai entrato" con Google non esiste. Un socio senza Google e senza password non dovrebbe
esistere; se capita, l'etichetta è "Nessun accesso".

## Interfaccia

- La colonna "Accesso" sostituisce le etichette "password"/"Google" e "mai entrato" sotto nome e contatti; l'email
  Google resta visibile (title e testo piccolo).
- Riga dei conteggi sopra la tabella, solo soci attivi: "Solo password N · Solo Google N · Google + password N · Mai entrato N".
- Filtro `<select>` "Tutti i metodi" + un'opzione per etichetta, combinato con la ricerca testuale.
- Grafica come da `DESIGN.md`: classi `tag` esistenti, niente emoji.
