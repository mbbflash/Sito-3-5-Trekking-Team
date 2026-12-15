// "Porta un amico" (change area-soci-nuove-funzioni, spec porta-un-amico): link personale da mandare a un amico e
// solo i numeri di chi è venuto o è diventato socio, mai chi.

import './area-soci-nuove.css';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Icona } from '../../componenti/Icona';
import { apiSocio } from '../../pwa/area-offline';
import { useFunzione } from '../../query';
import type { MieiAmici } from '../../tipi';
import { PARAMETRO_AMICO } from '../../../shared/amici';

export const useAmici = (attiva = true) =>
  useQuery({ queryKey: ['amici'], queryFn: () => apiSocio<MieiAmici>('/api/mie/amici'), enabled: attiva });

export function PortaAmico() {
  const acceso = useFunzione('porta_amico');
  const q = useAmici(acceso);
  const [copiato, setCopiato] = useState(false);
  useEffect(() => {
    if (!copiato) return;
    const t = setTimeout(() => setCopiato(false), 2500);
    return () => clearTimeout(t);
  }, [copiato]);
  if (!acceso || !q.data?.acceso || !q.data.codice) return null;
  const link = `${location.origin}/eventi?${PARAMETRO_AMICO}=${q.data.codice}`;
  const testo = 'Vieni a camminare con 3/5 Trekking Team? Qui trovi le prossime uscite:';
  const copia = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopiato(true);
    } catch {
      prompt('Copia il tuo link:', link);
    }
  };
  const condividi = async () => {
    try {
      await navigator.share({ title: '3/5 Trekking Team', text: testo, url: link });
    } catch {
      // condivisione chiusa: niente da fare
    }
  };
  const { venuti, soci } = q.data;
  return (
    <div className="card porta-amico">
      <h3>Porta un amico</h3>
      <p>
        Manda questo link a chi vorrebbe provare un&apos;uscita con noi. Se si iscrive o chiede di diventare socio da
        qui, sappiamo che l&apos;hai portato tu: quando diventa socio prendi il badge &quot;Cicerone&quot;.
      </p>
      <div className="porta-amico-link">
        <input readOnly value={link} aria-label="Il tuo link personale" onFocus={(e) => e.currentTarget.select()} />
        <div className="azioni">
          <button type="button" className="btn pic" onClick={() => void copia()}>
            <span aria-live="polite">{copiato ? 'Link copiato' : 'Copia il link'}</span>
          </button>
          {typeof navigator.share === 'function' && (
            <button type="button" className="btn sec pic" onClick={() => void condividi()}>
              <Icona nome="condividi" /> Condividi
            </button>
          )}
        </div>
      </div>
      <dl className="porta-amico-numeri">
        <div>
          <dt>Amici iscritti a un&apos;uscita</dt>
          <dd>{venuti}</dd>
        </div>
        <div>
          <dt>Diventati soci</dt>
          <dd>{soci.length}</dd>
        </div>
      </dl>
      <p className="meta">Vedi solo quanti sono, non chi: i loro dati restano al direttivo.</p>
    </div>
  );
}
