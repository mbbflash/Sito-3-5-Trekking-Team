import { useState, type ReactNode } from 'react';

/**
 * Liste lunghe del direttivo (change direttivo-liste-corte): si vedono le prime righe e "Mostra tutto" apre il resto.
 * Restituisce le righe da mostrare e il pulsante (null se non serve).
 */
export function usePrimeRighe<T>(lista: T[], quante = 10, cosa = 'righe') {
  const [tutte, setTutte] = useState(false);
  const visibili = tutte ? lista : lista.slice(0, quante);
  const pulsante =
    lista.length > quante ? (
      <button type="button" className="btn sec pic mostra-tutto" onClick={() => setTutte((v) => !v)}>
        {tutte ? 'Mostra meno' : `Mostra tutto (${lista.length} ${cosa})`}
      </button>
    ) : null;
  return { visibili, pulsante };
}

/**
 * Accorcia una tabella già pronta: nasconde con lo stile le righe dopo la decima e mette "Mostra tutto" sotto.
 * `n` è il numero di righe della tabella.
 */
export function Accorcia({ n, cosa = 'righe', children }: { n: number; cosa?: string; children: ReactNode }) {
  const [tutte, setTutte] = useState(false);
  return (
    <>
      <div className={!tutte && n > 10 ? 'accorciata' : undefined}>{children}</div>
      {n > 10 && (
        <button type="button" className="btn sec pic mostra-tutto" onClick={() => setTutte((v) => !v)}>
          {tutte ? 'Mostra meno' : `Mostra tutto (${n} ${cosa})`}
        </button>
      )}
    </>
  );
}
