import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import type { RispostaPrimoAccesso } from '../../shared/tipi';
import { annullaUscitaSospesa } from '../pwa/dispositivo';
import { api, ErroreApi } from '../api';
import { MESSAGGI_ACCESSO, PulsanteGoogle } from '../componenti/Google';
import { Messaggio, Principale } from '../componenti/Pagina';
import { titoloPagina } from '../../shared/titoli';
import { useTitolo } from '../titolo';

// Primo accesso dal link dell'email (change email-primo-accesso, spec autenticazione): il socio sceglie
// Google o una password ed entra subito nell'area soci. Il token del link resta solo in memoria: appena letto
// sparisce dall'indirizzo, così non finisce nella cronologia o in un link condiviso.

const messaggioDi = (e: unknown) => (e instanceof ErroreApi ? e.message : 'Errore di rete');

type Stato =
  | { fase: 'verifica' }
  | { fase: 'pronto'; dati: RispostaPrimoAccesso }
  | { fase: 'errore'; testo: string }
  | { fase: 'senza-link' };

export function PrimoAccesso() {
  useTitolo(titoloPagina('Primo accesso'));
  const [params, setParams] = useSearchParams();
  const esito = params.get('accesso');
  const avviso = esito ? MESSAGGI_ACCESSO[esito] : undefined;
  const [token] = useState(() => params.get('t') ?? '');
  const [stato, setStato] = useState<Stato>(token ? { fase: 'verifica' } : { fase: 'senza-link' });
  const [msg, setMsg] = useState('');
  const [invio, setInvio] = useState(false);
  const qc = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) return;
    // via il token dall'indirizzo (resta in memoria per il modulo)
    const p = new URLSearchParams(params);
    p.delete('t');
    setParams(p, { replace: true });
    let vivo = true;
    api<RispostaPrimoAccesso>('/api/primo-accesso/verifica', { method: 'POST', body: { token } })
      .then((dati) => vivo && setStato({ fase: 'pronto', dati }))
      .catch((e: unknown) => vivo && setStato({ fase: 'errore', testo: messaggioDi(e) }));
    return () => {
      vivo = false;
    };
    // si verifica una volta sola, con il token letto all'apertura
  }, [token]);

  const minima = stato.fase === 'pronto' ? stato.dati.password_minima : 10;
  const salva = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const f = Object.fromEntries(new FormData(ev.currentTarget)) as Record<string, string>;
    // 14 caratteri per chi è nel direttivo, 10 per i soci (change sessioni-protette)
    if ((f.password ?? '').length < minima) return setMsg(`La password deve avere almeno ${minima} caratteri.`);
    if (f.password !== f.ripeti) return setMsg('Le due password non coincidono.');
    setInvio(true);
    try {
      await api('/api/primo-accesso', { method: 'POST', body: { token, password: f.password } });
      annullaUscitaSospesa();
      await qc.invalidateQueries({ queryKey: ['me'] });
      void navigate('/area');
    } catch (e) {
      setMsg(messaggioDi(e));
      setInvio(false);
    }
  };

  return (
    <Principale classe="area">
      <div className="card" style={{ maxWidth: 460, margin: '2rem auto' }}>
        <h2>Primo accesso all&apos;area soci</h2>
        {avviso && <Messaggio testo={avviso.testo} ok={!!avviso.ok} />}
        {stato.fase === 'verifica' && <p className="meta">Controllo il link…</p>}
        {stato.fase === 'senza-link' && !avviso && (
          <p>
            Apri il link che hai ricevuto per email. Se l&apos;hai perso o è scaduto, chiedine uno nuovo al direttivo.
          </p>
        )}
        {stato.fase === 'errore' && <Messaggio testo={stato.testo} />}
        {stato.fase === 'pronto' && (
          <>
            <p>
              Ciao {stato.dati.nome}, crea il tuo accesso per <b>{stato.dati.email}</b>. Scegli il modo che preferisci:
              potrai aggiungere l&apos;altro dal Profilo.
            </p>
            {stato.dati.google && (
              <>
                <PulsanteGoogle scopo="invito" />
                <p className="meta">Va bene anche un account Google con un&apos;email diversa da questa.</p>
                <p className="oppure">oppure scegli una password</p>
              </>
            )}
            <form onSubmit={(e) => void salva(e)}>
              <input type="email" name="email" value={stato.dati.email} autoComplete="username" readOnly hidden />
              <label htmlFor="pa-pw">Password (min. {minima} caratteri)</label>
              <input
                id="pa-pw"
                name="password"
                type="password"
                minLength={minima}
                required
                autoComplete="new-password"
              />
              <label htmlFor="pa-ripeti">Ripeti la password</label>
              <input id="pa-ripeti" name="ripeti" type="password" required autoComplete="new-password" />
              {msg && <Messaggio testo={msg} />}
              <button className="btn" style={{ marginTop: '1rem', width: '100%' }} disabled={invio}>
                Crea l&apos;accesso ed entra
              </button>
            </form>
          </>
        )}
        {stato.fase !== 'pronto' && stato.fase !== 'verifica' && (
          <p style={{ marginTop: '1rem' }}>
            <Link className="btn sec" to="/area">
              Vai all&apos;area soci
            </Link>
          </p>
        )}
      </div>
    </Principale>
  );
}
