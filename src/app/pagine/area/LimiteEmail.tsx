import { useId, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, messaggioDi } from '../../api';
import { Messaggio } from '../../componenti/Pagina';
import { migliaia } from '../../../shared/formatta';
import {
  controllaLimiteEmail,
  LIMITE_EMAIL_MASSIMO,
  LIMITE_EMAIL_MINIMO,
  type StatoLimiteEmail,
} from '../../../shared/limite-email';

const CHIAVE = ['admin', 'limite-email'];

/** Quante email il sito manda al massimo in 24 ore (change limite-email-regolabile). */
export function LimiteEmail() {
  const id = useId();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: CHIAVE,
    queryFn: () => api<StatoLimiteEmail>('/api/admin/impostazioni/email'),
  });
  // null = non toccato: si vede il valore salvato
  const [scritto, setScritto] = useState<string | null>(null);
  const [errore, setErrore] = useState('');
  const [salvato, setSalvato] = useState(false);
  const [invio, setInvio] = useState(false);

  if (q.isError) return <Messaggio testo={messaggioDi(q.error)} />;
  if (!q.data) return <p className="meta">Caricamento…</p>;
  const { limite, inviate_24h, in_coda } = q.data;

  const salva = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const campo = e.currentTarget.querySelector('input');
    const r = controllaLimiteEmail(scritto ?? limite);
    if ('errore' in r) {
      setErrore(r.errore);
      campo?.focus();
      return;
    }
    setInvio(true);
    setErrore('');
    try {
      qc.setQueryData(CHIAVE, await api<StatoLimiteEmail>('/api/admin/impostazioni/email', { method: 'PUT', body: r }));
      // la card degli inviti mostra lo stesso limite
      void qc.invalidateQueries({ queryKey: ['admin', 'inviti'] });
      setScritto(null);
      setSalvato(true);
    } catch (err) {
      setErrore(messaggioDi(err));
    } finally {
      setInvio(false);
    }
  };

  return (
    <form className="limite-email" noValidate onSubmit={(e) => void salva(e)} aria-label="Limite delle email">
      <p>
        Nelle ultime 24 ore ne sono partite {migliaia(inviate_24h)} su {migliaia(limite)}; in coda ce ne sono{' '}
        {migliaia(in_coda)}.
      </p>
      <label htmlFor={`${id}-n`}>Email al massimo in 24 ore</label>
      <input
        id={`${id}-n`}
        inputMode="numeric"
        autoComplete="off"
        required
        maxLength={5}
        aria-describedby={errore ? `${id}-errore ${id}-aiuto` : `${id}-aiuto`}
        aria-invalid={!!errore}
        value={scritto ?? migliaia(limite)}
        onChange={(e) => {
          setScritto(e.target.value);
          setErrore('');
          setSalvato(false);
        }}
      />
      <p className="meta" id={`${id}-aiuto`}>
        Da {migliaia(LIMITE_EMAIL_MINIMO)} a {migliaia(LIMITE_EMAIL_MASSIMO)}; Google ne permette 2.000 al giorno. Oltre
        il limite le email aspettano in coda e partono da sole più tardi. Se Gmail blocca gli invii, abbassa il numero.
      </p>
      {errore && (
        <div id={`${id}-errore`}>
          <Messaggio testo={errore} />
        </div>
      )}
      <div className="guida-salva">
        <button className="btn" disabled={invio}>
          {invio ? 'Salvo…' : 'Salva il limite'}
        </button>
        <span className="meta" aria-live="polite">
          {salvato ? 'Salvato.' : ''}
        </span>
      </div>
    </form>
  );
}
