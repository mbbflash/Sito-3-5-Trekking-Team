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

/** Dove portare il socio dopo l'accesso con Google, che torna sempre su /area (sessionStorage di questa scheda). */
const CHIAVE_DOPO_ACCESSO = 'tq_dopo_accesso';
/** Dieci minuti, come il cookie del flusso con Google. */
const DURATA_RICORDO = 10 * 60 * 1000;

/** Ricorda la pagina dell'area soci aperta prima di andare su Google (per esempio l'iscrizione a un'uscita). */
function ricordaPagina(): void {
  const qui = location.pathname + location.search;
  try {
    if (qui.startsWith('/area/')) sessionStorage.setItem(CHIAVE_DOPO_ACCESSO, JSON.stringify({ qui, ora: Date.now() }));
    else sessionStorage.removeItem(CHIAVE_DOPO_ACCESSO);
  } catch {
    // archivio del browser non disponibile: si torna su /area come prima
  }
}

/** Pagina da riaprire dopo l'accesso con Google, letta una volta sola. */
export function paginaDopoAccesso(): string | null {
  try {
    const grezzo = sessionStorage.getItem(CHIAVE_DOPO_ACCESSO);
    sessionStorage.removeItem(CHIAVE_DOPO_ACCESSO);
    const v = JSON.parse(grezzo ?? 'null') as { qui?: unknown; ora?: unknown } | null;
    // vale solo per un accesso appena fatto: un tentativo abbandonato non sposta l'accesso successivo
    if (!v || typeof v.qui !== 'string' || typeof v.ora !== 'number' || Date.now() - v.ora > DURATA_RICORDO)
      return null;
    return v.qui.startsWith('/area/') ? v.qui : null;
  } catch {
    return null;
  }
}

/** Pulsante "Continua con Google": porta a /api/auth/google, che rimanda a Google e poi al sito. */
export function PulsanteGoogle({
  scopo = 'login',
  testo,
}: {
  scopo?: 'login' | 'adesione' | 'collega' | 'invito';
  testo?: string;
}) {
  return (
    <a
      className="btn-google"
      href={`/api/auth/google?scopo=${scopo}`}
      onClick={scopo === 'login' ? ricordaPagina : undefined}
    >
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
