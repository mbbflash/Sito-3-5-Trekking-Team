import { useEffect, useId, useRef } from 'react';
import { useSearchParams } from 'react-router';
import { Icona } from './Icona';
import {
  FASCE_DISLIVELLO,
  type Filtri,
  filtriAttivi,
  leggiFiltri,
  opzioniDifficolta,
  scriviFiltri,
} from '../../shared/filtri-eventi';

// Barra dei filtri sopra i prossimi eventi e l'archivio (change filtri-eventi). I valori stanno nell'indirizzo, così
// un elenco filtrato si condivide con un link e resta tornando indietro dalla pagina di un evento.

export function useFiltri() {
  const [parametri, setParametri] = useSearchParams();
  const f = leggiFiltri(parametri);
  const cambia = (nuovi: Partial<Filtri>) =>
    setParametri(scriviFiltri(parametri, { ...f, ...nuovi }), { replace: true, preventScrollReset: true });
  const togli = () => cambia({ q: '', tipo: '', diff: '', dsl: '', posti: false, nuove: false });
  return { f, cambia, togli };
}

export function FiltriEventi({
  eventi,
  restano,
  conPosti,
  conNuove,
}: {
  /** eventi della vista, per le difficoltà da offrire */
  eventi: readonly { difficolta: string | null }[];
  restano: number;
  conPosti: boolean;
  conNuove: boolean;
}) {
  const { f, cambia, togli } = useFiltri();
  const id = useId();
  const attivi = filtriAttivi(f, conPosti, conNuove);
  // un valore arrivato da un link resta scelto anche se in questa vista non c'è
  const difficolta = [
    ...opzioniDifficolta(eventi),
    ...(f.diff && !opzioniDifficolta(eventi).includes(f.diff) ? [f.diff] : []),
  ];
  // da telefono il riquadro parte chiuso (salvo filtri già attivi), da computer aperto
  const riquadro = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (riquadro.current && (attivi > 0 || window.matchMedia('(min-width: 720px)').matches))
      riquadro.current.open = true;
    // solo all'apertura della pagina
  }, []);
  return (
    <details ref={riquadro} className="filtri-eventi card" data-testid="filtri-eventi">
      <summary>
        Filtri{attivi > 0 && <span className="tag">{attivi === 1 ? '1 attivo' : `${attivi} attivi`}</span>}
        <span className="filtri-freccia">
          <Icona nome="giu" />
        </span>
      </summary>
      <div className="filtri-campi">
        <div>
          <label htmlFor={`${id}-q`}>Cerca nel titolo</label>
          <input
            id={`${id}-q`}
            type="search"
            value={f.q}
            maxLength={60}
            placeholder="es. Pania, Procinto"
            onChange={(e) => cambia({ q: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor={`${id}-tipo`}>Tipo</label>
          <select id={`${id}-tipo`} value={f.tipo} onChange={(e) => cambia({ tipo: e.target.value as Filtri['tipo'] })}>
            <option value="">Tutti</option>
            <option value="escursione">Escursioni</option>
            <option value="evento">Eventi e serate</option>
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-diff`}>Difficoltà</label>
          <select id={`${id}-diff`} value={f.diff} onChange={(e) => cambia({ diff: e.target.value })}>
            <option value="">Tutte</option>
            {difficolta.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-dsl`}>Dislivello</label>
          <select id={`${id}-dsl`} value={f.dsl} onChange={(e) => cambia({ dsl: e.target.value as Filtri['dsl'] })}>
            <option value="">Qualsiasi</option>
            {FASCE_DISLIVELLO.map(([v, t]) => (
              <option key={v} value={v}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>
      {(conPosti || conNuove) && (
        <div className="filtri-spunte">
          {conPosti && (
            <label className="spunta">
              <input type="checkbox" checked={f.posti} onChange={(e) => cambia({ posti: e.target.checked })} /> Con
              posti liberi
            </label>
          )}
          {conNuove && (
            <label className="spunta">
              <input type="checkbox" checked={f.nuove} onChange={(e) => cambia({ nuove: e.target.checked })} /> Solo
              mete nuove per me
            </label>
          )}
        </div>
      )}
      {conNuove && f.nuove && (
        <p className="meta filtri-aiuto">
          Nascondiamo gli eventi con lo stesso titolo di un&apos;uscita a cui hai già partecipato.
        </p>
      )}
      {attivi > 0 && (
        <p className="filtri-esito" role="status">
          <span>
            {restano === 0
              ? 'Nessun evento con questi filtri'
              : restano === 1
                ? '1 evento con questi filtri'
                : `${restano} eventi con questi filtri`}
          </span>
          <button type="button" className="btn discreto" onClick={togli}>
            Togli i filtri
          </button>
        </p>
      )}
    </details>
  );
}

/** Messaggio al posto dell'elenco quando i filtri non lasciano nulla; "Togli i filtri" è nella barra sopra. */
export function NessunEvento() {
  return (
    <div className="card vuoto-msg" data-testid="nessun-evento">
      Nessun evento con questi filtri. Prova a toglierne qualcuno.
    </div>
  );
}
