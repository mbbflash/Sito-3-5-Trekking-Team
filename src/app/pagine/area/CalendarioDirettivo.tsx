import { useId, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, messaggioDi } from '../../api';
import { Messaggio } from '../../componenti/Pagina';
import { useFunzione } from '../../query';
import {
  controllaCalendarioDirettivo,
  MAX_INVITATI,
  type StatoCalendarioDirettivo,
} from '../../../shared/calendario-direttivo';

const CHIAVE = ['admin', 'calendario-direttivo'];

/** Google Calendar in cui finiscono le uscite pubblicate e chi è invitato (change calendario-direttivo). */
export function CalendarioDirettivo() {
  const id = useId();
  const qc = useQueryClient();
  const acceso = useFunzione('calendario_direttivo');
  const q = useQuery({
    queryKey: CHIAVE,
    queryFn: () => api<StatoCalendarioDirettivo>('/api/admin/calendario-direttivo'),
  });
  // null = non toccato: si vede il valore salvato
  const [calendario, setCalendario] = useState<string | null>(null);
  const [indirizzi, setIndirizzi] = useState<string | null>(null);
  const [errore, setErrore] = useState('');
  const [salvato, setSalvato] = useState(false);
  const [invio, setInvio] = useState(false);

  if (q.isError) return <Messaggio testo={messaggioDi(q.error)} />;
  if (!q.data) return <p className="meta">Caricamento…</p>;
  const s = q.data;

  const salva = async (e: FormEvent) => {
    e.preventDefault();
    const r = controllaCalendarioDirettivo({
      calendario: calendario ?? s.calendario,
      invitati: indirizzi === null ? s.invitati : indirizzi.split(/[\s,;]+/),
    });
    if ('errore' in r) {
      setErrore(r.errore);
      return;
    }
    setInvio(true);
    setErrore('');
    try {
      qc.setQueryData(
        CHIAVE,
        await api<StatoCalendarioDirettivo>('/api/admin/calendario-direttivo', { method: 'PUT', body: r.dati }),
      );
      setCalendario(null);
      setIndirizzi(null);
      setSalvato(true);
    } catch (err) {
      setErrore(messaggioDi(err));
    } finally {
      setInvio(false);
    }
  };
  const tocca = (cambia: () => void) => {
    cambia();
    setErrore('');
    setSalvato(false);
  };

  return (
    <form
      className="calendario-direttivo"
      noValidate
      onSubmit={(e) => void salva(e)}
      aria-label="Calendario del direttivo"
    >
      <p>
        Ogni uscita pubblicata finisce in questo Google Calendar e chi è nell&apos;elenco riceve l&apos;invito. Se
        l&apos;uscita cambia o si annulla, il calendario si aggiorna da solo.
        {!acceso && ' Ora gli inviti sono spenti in "Funzioni del sito".'}
      </p>
      {!s.configurato ? (
        <Messaggio testo="L'account Google del sito non è ancora configurato." />
      ) : (
        s.calendario && (
          <p aria-live="polite">
            Uscite future in calendario: {s.in_calendario} su {s.uscite}.
            {acceso && !s.errore && s.in_calendario < s.uscite && ' Le altre arrivano entro qualche ora.'}
          </p>
        )
      )}
      {s.errore && <Messaggio testo={`${s.errore}. Il sito riprova ogni ora e a ogni salvataggio.`} />}

      <label htmlFor={`${id}-cal`}>ID del calendario</label>
      <input
        id={`${id}-cal`}
        maxLength={200}
        inputMode="email"
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        aria-describedby={`${id}-cal-aiuto`}
        value={calendario ?? s.calendario}
        onChange={(e) => tocca(() => setCalendario(e.target.value))}
      />
      <p className="meta" id={`${id}-cal-aiuto`}>
        In Google Calendar: Impostazioni del calendario, &quot;Integra calendario&quot;, &quot;ID calendario&quot;.
        Finché è vuoto non parte nessun invito.
      </p>

      <label htmlFor={`${id}-inv`}>Chi è invitato</label>
      <textarea
        id={`${id}-inv`}
        rows={6}
        inputMode="email"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        aria-describedby={`${id}-inv-aiuto`}
        value={indirizzi ?? s.invitati.join('\n')}
        onChange={(e) => tocca(() => setIndirizzi(e.target.value))}
      />
      <p className="meta" id={`${id}-inv-aiuto`}>
        Un indirizzo per riga, al massimo {MAX_INVITATI}. Gli invitati vedono gli indirizzi degli altri. Chi aggiungi
        riceve subito gli inviti delle uscite future.
      </p>

      {errore && <Messaggio testo={errore} />}
      <div className="guida-salva">
        <button className="btn" disabled={invio}>
          {invio ? 'Salvo…' : 'Salva il calendario'}
        </button>
        <span className="meta" aria-live="polite">
          {salvato && (s.errore ? 'Salvato, ma Google ha risposto con un errore: è scritto qui sopra.' : 'Salvato.')}
        </span>
      </div>
    </form>
  );
}
