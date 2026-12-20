// Avvisi dentro la pagina al posto di alert() del browser (change direttivo-ordinato, spec interfaccia "Avvisi nella
// pagina"): stessa grafica del sito, non bloccano la pagina e restano finché non si chiudono, così un errore si può
// leggere con calma. Uso: avvisa('Non riuscito: riprova') da qualsiasi punto, anche fuori dai componenti.

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useFinestraInCima } from './finestra';
import { Icona } from './Icona';

type Ascoltatore = (testo: string) => void;
const ascoltatori = new Set<Ascoltatore>();
let prossimo = 0;

/** Mostra un avviso in basso nella pagina; se gli avvisi non sono montati (test, pagine a parte) usa alert(). */
export function avvisa(testo: string): void {
  if (!ascoltatori.size) {
    window.alert(testo);
    return;
  }
  for (const a of ascoltatori) a(testo);
}

/** Zona degli avvisi, montata una volta sola sopra tutte le pagine. Ne tiene al massimo tre, i più recenti. */
export function Avvisi() {
  const [lista, setLista] = useState<{ id: number; testo: string }[]>([]);
  useEffect(() => {
    const a: Ascoltatore = (testo) => setLista((l) => [...l.slice(-2), { id: ++prossimo, testo }]);
    ascoltatori.add(a);
    return () => {
      ascoltatori.delete(a);
    };
  }, []);
  // con una finestra aperta gli avvisi vanno dentro di lei: fuori sarebbero coperti e inerti (change finestre-native)
  const cima = useFinestraInCima();
  if (!lista.length) return null;
  const zona = (
    <div className="avvisi-pagina">
      {lista.map((x) => (
        <div key={x.id} className="avviso-pagina" role="alert">
          <p>{x.testo}</p>
          <button
            type="button"
            aria-label="Chiudi l'avviso"
            onClick={() => setLista((l) => l.filter((y) => y.id !== x.id))}
          >
            <Icona nome="chiudi" />
          </button>
        </div>
      ))}
    </div>
  );
  return cima ? createPortal(zona, cima) : zona;
}
