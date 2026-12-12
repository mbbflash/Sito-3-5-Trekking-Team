import { useQuery } from '@tanstack/react-query';
import { apiMe } from '../pwa/area-offline';
import { useSearchParams } from 'react-router';
import type { RispostaMe } from '../../shared/tipi';
import { LogoGoogle } from './LogoGoogle';

export { LogoGoogle } from './LogoGoogle';
export { MESSAGGI_ACCESSO } from '../../shared/esitiGoogle';

// Accesso con Google (change accesso-google): pulsante disegnato nel sito secondo le linee guida di Google,
// logo "G" in SVG locale, nessuno script esterno. Il flusso è una navigazione completa, così funziona anche
// dall'app installata.

/** Stessa query di Area: utente, metodi di accesso e se Google è configurato sul sito. */
export const useMe = () => useQuery({ queryKey: ['me'], queryFn: () => apiMe<RispostaMe>(), retry: false });

/** Pulsante "Continua con Google": porta a /api/auth/google, che rimanda a Google e poi al sito. */
export function PulsanteGoogle({
  scopo = 'login',
  testo,
}: {
  scopo?: 'login' | 'adesione' | 'collega' | 'invito';
  testo?: string;
}) {
  return (
    <a className="btn-google" href={`/api/auth/google?scopo=${scopo}`}>
      <LogoGoogle />
      <span>{testo ?? 'Continua con Google'}</span>
    </a>
  );
}

/** Codice di esito presente nell'indirizzo, con la funzione per toglierlo dopo averlo mostrato. */
export function useEsitoAccesso(): [string | null, () => void] {
  const [params, setParams] = useSearchParams();
  const codice = params.get('accesso');
  const togli = () => {
    const p = new URLSearchParams(params);
    p.delete('accesso');
    setParams(p, { replace: true });
  };
  return [codice, togli];
}
