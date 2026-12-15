// Idee dei soci da votare (change area-soci-nuove-funzioni, spec idee-soci). Le idee arrivano da /api/idee senza il
// nome di chi le ha proposte; il voto si dà e si toglie con lo stesso pulsante e si vede solo il totale.

import './area-soci-nuove.css';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ErroreApi } from '../../api';
import { Icona } from '../../componenti/Icona';
import { Messaggio } from '../../componenti/Pagina';
import { dataIt } from '../../date';
import { apiSocio } from '../../pwa/area-offline';
import { useInLinea } from '../../pwa/rete';
import type { Idea, IdeeSoci, MiaProposta, StatoProposta } from '../../tipi';

export const useIdee = (attiva = true) =>
  useQuery({ queryKey: ['idee'], queryFn: () => apiSocio<IdeeSoci>('/api/idee'), enabled: attiva });

const voti = (n: number) => (n === 1 ? '1 voto' : `${n} voti`);

/** Come il socio legge lo stato della sua proposta. */
export const STATO_MIA: Record<StatoProposta, string> = {
  nuova: 'Inviata al direttivo',
  pubblicata: 'Visibile ai soci',
  chiusa: 'Chiusa',
  realizzata: 'Diventata un evento',
};

function CardIdea({ x, cambia }: { x: Idea; cambia: (x: Idea, voto: boolean) => Promise<void> }) {
  const inLinea = useInLinea();
  const [invio, setInvio] = useState(false);
  const realizzata = x.stato === 'realizzata';
  return (
    <li className="idea">
      <h4>{x.titolo}</h4>
      <p className="meta">
        {x.periodo ? `${x.periodo} · ` : ''}proposta il {dataIt(x.creato.slice(0, 10))}
      </p>
      <p className="idea-descrizione">{x.descrizione}</p>
      <div className="idea-piede">
        {realizzata ? (
          <span className="tag stato-attiva">diventata un evento</span>
        ) : x.mia ? (
          <span className="tag">la tua idea</span>
        ) : (
          <button
            type="button"
            className={'btn' + (x.votata ? '' : ' sec')}
            aria-pressed={!!x.votata}
            aria-label={`Vota ${x.titolo}`}
            disabled={!inLinea || invio}
            onClick={() => {
              setInvio(true);
              void cambia(x, !x.votata).finally(() => setInvio(false));
            }}
          >
            {x.votata ? <Icona nome="stella" /> : null}
            {x.votata ? 'Hai votato' : 'Vota'}
          </button>
        )}
        {realizzata && !x.voti ? null : (
          <span className="idea-voti" aria-live="polite">
            {voti(x.voti)}
          </span>
        )}
      </div>
    </li>
  );
}

/** Elenco delle idee pubblicate e di quelle diventate eventi, con il voto. */
export function IdeeDeiSoci() {
  const q = useIdee();
  const qc = useQueryClient();
  const [msg, setMsg] = useState<string | null>(null);
  if (!q.data?.acceso) return null;
  const aperte = q.data.idee.filter((x) => x.stato === 'pubblicata');
  const fatte = q.data.idee.filter((x) => x.stato === 'realizzata');
  const cambia = async (x: Idea, voto: boolean) => {
    setMsg(null);
    try {
      const r = await api<{ voti: number; votata: boolean }>(`/api/idee/${x.id}/voto`, {
        method: 'POST',
        body: { voto },
      });
      qc.setQueryData<IdeeSoci>(['idee'], (d) =>
        d
          ? { ...d, idee: d.idee.map((i) => (i.id === x.id ? { ...i, voti: r.voti, votata: r.votata ? 1 : 0 } : i)) }
          : d,
      );
    } catch (e) {
      setMsg(e instanceof ErroreApi ? e.message : 'Errore di rete');
    }
  };
  return (
    <div className="card">
      <h3>Idee dei soci</h3>
      <p className="meta">
        Le proposte che il direttivo ha scelto di mostrare, senza il nome di chi le ha scritte. Vota quelle che vorresti
        fare: il direttivo le vede in ordine di voti.
      </p>
      {msg && <Messaggio testo={msg} />}
      {aperte.length ? (
        <ul className="idee">
          {aperte.map((x) => (
            <CardIdea key={x.id} x={x} cambia={cambia} />
          ))}
        </ul>
      ) : (
        <p className="vuoto-msg">Ancora nessuna idea da votare. Proponi la tua!</p>
      )}
      {!!fatte.length && (
        <>
          <h4 className="sotto-titolo">Diventate eventi</h4>
          <ul className="idee">
            {fatte.map((x) => (
              <CardIdea key={x.id} x={x} cambia={cambia} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/** Le proposte del socio con il loro stato. */
export function LeTueProposte() {
  const q = useIdee();
  const mie: MiaProposta[] = q.data?.mie ?? [];
  if (!mie.length) return null;
  return (
    <div className="card">
      <h3>Le tue proposte</h3>
      <ul className="mie-proposte">
        {mie.map((x) => (
          <li key={x.id}>
            <span>
              <b>{x.titolo}</b>
              <br />
              <span className="meta">inviata il {dataIt(x.creato.slice(0, 10))}</span>
            </span>
            <span className={'tag' + (x.stato === 'realizzata' ? ' stato-attiva' : '')}>
              {STATO_MIA[x.stato]}
              {x.stato === 'pubblicata' ? ` · ${voti(x.voti)}` : ''}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
