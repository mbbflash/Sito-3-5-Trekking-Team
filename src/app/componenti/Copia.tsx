import { useEffect, useRef, useState } from 'react';

// Pulsante "Copia" di IBAN e causale (modulo di adesione, rinnovo, pagina Sostienici). Segue la guida web moderna
// ui-components/copy-button (change sostienici-donazioni): l'esito si legge anche con il lettore di schermo in una
// zona role="status" fuori dal pulsante, si dice anche quando la copia non riesce, dopo 2 secondi torna l'etichetta
// e il pulsante non si disabilita mai.

type Esito = '' | 'fatto' | 'errore';

export function Copia({ testo, etichetta = 'Copia' }: { testo: string; etichetta?: string }) {
  const [esito, setEsito] = useState<Esito>('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const mostra = (e: Esito) => {
    clearTimeout(timer.current);
    setEsito(e);
    timer.current = setTimeout(() => setEsito(''), 2000);
  };
  const copia = () => {
    if (!navigator.clipboard) return mostra('errore');
    navigator.clipboard.writeText(testo).then(
      () => mostra('fatto'),
      () => mostra('errore'),
    );
  };
  return (
    <span className="copia">
      <button type="button" className="btn sec pic" data-esito={esito || undefined} onClick={copia}>
        {esito === 'fatto' ? 'Copiato' : esito === 'errore' ? 'Non copiato' : etichetta}
      </button>
      <span className="solo-lettori" role="status">
        {esito === 'fatto'
          ? 'Copiato negli appunti'
          : esito === 'errore'
            ? 'Copia non riuscita, selezionalo a mano'
            : ''}
      </span>
    </span>
  );
}
