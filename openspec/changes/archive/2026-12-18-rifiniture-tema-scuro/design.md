# Design

## Token dei segni

`--primario` nel tema scuro è il rosa #e889a6, giusto per i testi ma sbagliato per i segni grafici (segnavia, scudi,
grafiche dei blocchi), che diventavano "caramella". Due token nuovi in `:root` di `stili-storici.css`:

| Token | Chiaro | Scuro | Uso |
| --- | --- | --- | --- |
| `--marchio` | #730b2d | #7d1535 (già c'era) | fondi pieni bordeaux con testo bianco |
| `--segnavia` | #730b2d | #b3415f | segnavia, scudi, grafiche, interruttori accesi nel tema scuro |
| `--interruttore-spento` | #8f8186 | #857278 | binario dell'interruttore spento |

#b3415f è 3,3:1 sul fondo scuro e 5,5:1 col bianco: le bande bianche del segnavia restano leggibili. Scelta di Matteo
il 18 dicembre fra #7d1535 (1,75:1 sul fondo, quasi invisibile) e #b3415f.

## Regole del tema scuro

La regola `[data-tema='scuro'] a.btn:not(.sec)` (specificità 0,3,1) batteva `.banda-socio .btn` (0,3,0): le regole
nuove nominano l'elemento (`a.btn:not(.sec)`) e stanno in fondo al file. La scelta attiva dei selettori esce
dall'elenco delle "superfici bianche" e prende il bordeaux pieno, come le schede attive.

## Pulsanti spenti

Il 50% di opacità faceva un rosa (chiaro) o un bordeaux fangoso (scuro) che sembrava uno stato. Ora fondo
`--pietra`, testo `--grigio`, cursore "non consentito". Nel tema scuro serve una regola con la stessa specificità di
quella dei pulsanti bordeaux.

## Alternative scartate

- Un rosa più scuro per tutto il tema scuro: avrebbe peggiorato i testi, che oggi sono a 6,7:1.
- Lasciare il quiz verde in home con un bordo: resta un secondo colore forte nel punto più visto.
