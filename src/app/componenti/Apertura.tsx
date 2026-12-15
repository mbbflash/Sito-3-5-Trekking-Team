import { useState } from 'react';
import { Link } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ErroreApi } from '../api';
import { useFunzione } from '../query';
import { useInLinea } from '../pwa/rete';
import { quandoApre } from '../../shared/apertura';
import { Icona } from './Icona';
import { Messaggio } from './Pagina';

// Iscrizioni che aprono più avanti e pulsante "Avvisami" per i soci entrati (change avvisami-iscrizioni, spec
// iscrizioni-uscite "Ora di apertura delle iscrizioni" e "Avvisami all'apertura delle iscrizioni").

/** Uscite per cui il socio ha chiesto l'avviso. */
export function useAvvisami(attiva: boolean) {
  const accesa = useFunzione('avvisami');
  return useQuery({
    queryKey: ['avvisami'],
    queryFn: () => api<number[]>('/api/mie/avvisami'),
    enabled: attiva && accesa,
    staleTime: 60_000,
  });
}

export function Apertura({ e, entrato }: { e: { id: number; iscrizioni_dal?: string | null }; entrato: boolean }) {
  const accesa = useFunzione('avvisami');
  const q = useAvvisami(entrato);
  const qc = useQueryClient();
  const inLinea = useInLinea();
  const [invio, setInvio] = useState(false);
  const [errore, setErrore] = useState('');
  if (!e.iscrizioni_dal) return null;
  const chiesto = !!q.data?.includes(e.id);
  const cambia = async (si: boolean) => {
    setInvio(true);
    setErrore('');
    try {
      await api(`/api/eventi/${e.id}/avvisami`, { method: si ? 'POST' : 'DELETE' });
      qc.setQueryData<number[]>(['avvisami'], (v = []) => (si ? [...v, e.id] : v.filter((x) => x !== e.id)));
    } catch (err) {
      setErrore(err instanceof ErroreApi ? err.message : 'Errore di rete');
    } finally {
      setInvio(false);
    }
  };
  return (
    <div className="apertura" data-testid="apertura">
      <p className="apertura-quando">
        <Icona nome="orologio" />
        <span>
          Iscrizioni dal <b>{quandoApre(e.iscrizioni_dal)}</b>
        </span>
      </p>
      {accesa &&
        (entrato ? (
          chiesto ? (
            <p className="apertura-azioni">
              <span className="tag" role="status">
                ti mandiamo un&apos;email l&apos;ora prima
              </span>
              <button
                type="button"
                className="btn discreto"
                disabled={invio || !inLinea}
                onClick={() => void cambia(false)}
              >
                Non avvisarmi più
              </button>
            </p>
          ) : (
            <p className="apertura-azioni">
              <button
                type="button"
                className="btn sec pic"
                disabled={invio || !inLinea || q.isPending}
                onClick={() => void cambia(true)}
              >
                <Icona nome="posta" /> Avvisami per email
              </button>
            </p>
          )
        ) : (
          <p className="meta apertura-nota">
            I soci possono farsi avvisare per email dall&apos;<Link to="/area/uscite">area soci</Link>.
          </p>
        ))}
      {errore && <Messaggio testo={errore} />}
    </div>
  );
}
