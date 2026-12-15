import { useEffect, useState, type ComponentType } from 'react';
import { useLocation } from 'react-router';
import { eDecorazione, type Decorazione } from '../../shared/decorazioni';
import { useScelta } from '../aspetto';
import { useImpostazioni } from '../query';

// Decorazione di stagione nella testata (change tema-stagionale, spec sito-pubblico). Il Worker dice quale vale
// oggi; qui si scarica solo quella, come file a parte. Le animazioni si fermano dopo 30 secondi; con "riduci
// movimento" o "Animazioni: no" il CSS le spegne e resta il disegno fermo.

const DURATA_ANIMAZIONI = 30_000;

export function Stagione() {
  const delGiorno = useImpostazioni().data?.stagione ?? null;
  const accese = useScelta('decorazioni');
  // ?stagione=<chiave> mostra una decorazione fuori periodo, per l'anteprima del direttivo e la revisione di design
  const prova = new URLSearchParams(useLocation().search).get('stagione');
  const scelta = eDecorazione(prova) ? prova : accese ? delGiorno : null;
  const [disegno, setDisegno] = useState<{ chiave: Decorazione; C: ComponentType } | null>(null);
  const [ferma, setFerma] = useState(false);

  useEffect(() => {
    if (!scelta) return;
    let via = false;
    // prima l'indice, poi il solo disegno di oggi: nel primo caricamento resta un unico import
    import('./stagioni/indice')
      .then((i) => i.carica(scelta))
      .then((m) => !via && setDisegno({ chiave: scelta, C: m.default }))
      .catch(() => undefined); // senza rete la testata resta semplice
    return () => {
      via = true;
    };
  }, [scelta]);

  useEffect(() => {
    if (!disegno) return;
    setFerma(false);
    const t = setTimeout(() => setFerma(true), DURATA_ANIMAZIONI);
    return () => clearTimeout(t);
  }, [disegno]);

  if (!scelta || disegno?.chiave !== scelta) return null;
  const { C } = disegno;
  return (
    <div className={'stagione stagione-' + scelta + (ferma ? ' ferma' : '')} aria-hidden="true">
      <C />
    </div>
  );
}
