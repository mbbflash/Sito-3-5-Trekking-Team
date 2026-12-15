// Diario privato delle uscite (change area-soci-nuove-funzioni, spec area-soci "Diario delle uscite"): una nota di 500
// caratteri per ogni uscita fatta, che legge solo il socio.

import './area-soci-nuove.css';
import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, ErroreApi } from '../../api';
import { Messaggio, Modale } from '../../componenti/Pagina';
import { dataIt, oggiRoma } from '../../date';
import { useInLinea } from '../../pwa/rete';
import type { MiaIscrizione } from '../../tipi';

export const MAX_DIARIO = 500;

/** Si scrive dal giorno dell'uscita in poi, se il socio era davvero iscritto. */
export const puoScrivere = (x: MiaIscrizione, oggi = oggiRoma()) =>
  x.data <= oggi && !x.in_attesa && !x.disdetto && !x.stato;

/** Nota sotto il titolo e comando per scriverla, nella tabella di "I miei eventi". */
export function NotaDiario({ x }: { x: MiaIscrizione }) {
  const [aperta, setAperta] = useState(false);
  if (!puoScrivere(x)) return null;
  return (
    <>
      {x.diario && <span className="nota-diario">{x.diario}</span>}
      <button type="button" className="link" onClick={() => setAperta(true)}>
        {x.diario ? 'Modifica la nota' : 'Scrivi nel diario'}
        <span className="solo-lettori"> per {x.titolo}</span>
      </button>
      {aperta && <FinestraDiario x={x} chiudi={() => setAperta(false)} />}
    </>
  );
}

function FinestraDiario({ x, chiudi }: { x: MiaIscrizione; chiudi: () => void }) {
  const qc = useQueryClient();
  const inLinea = useInLinea();
  const [testo, setTesto] = useState(x.diario ?? '');
  const [errore, setErrore] = useState<string | null>(null);
  const [invio, setInvio] = useState(false);
  const salva = async (ev: FormEvent) => {
    ev.preventDefault();
    setInvio(true);
    setErrore(null);
    try {
      const r = await api<{ testo: string | null }>(`/api/mie/${x.id}/diario`, { method: 'PUT', body: { testo } });
      qc.setQueryData<MiaIscrizione[]>(['mie'], (d) => d?.map((i) => (i.id === x.id ? { ...i, diario: r.testo } : i)));
      chiudi();
    } catch (e) {
      setErrore(e instanceof ErroreApi ? e.message : 'Errore di rete');
    } finally {
      setInvio(false);
    }
  };
  return (
    <Modale chiudi={chiudi} fuoco="#diario-testo" descrizione="diario-aiuto">
      <h2>Il mio diario</h2>
      <p className="meta" id="diario-aiuto">
        {x.titolo}, {dataIt(x.data)}. Com&apos;era il sentiero, con chi hai parlato, cosa rifaresti: la nota la leggi
        solo tu.
      </p>
      <form onSubmit={(e) => void salva(e)}>
        <label htmlFor="diario-testo">La tua nota</label>
        <textarea
          id="diario-testo"
          value={testo}
          maxLength={MAX_DIARIO}
          rows={6}
          onChange={(e) => setTesto(e.currentTarget.value)}
        />
        <p className="meta" aria-live="polite">
          {testo.length} di {MAX_DIARIO} caratteri{x.diario ? '. Svuota il testo e salva per cancellare la nota.' : ''}
        </p>
        {errore && <Messaggio testo={errore} />}
        <div className="azioni">
          <button className="btn" disabled={invio || !inLinea}>
            Salva
          </button>
          <button type="button" className="btn sec" onClick={chiudi}>
            Annulla
          </button>
        </div>
      </form>
    </Modale>
  );
}
