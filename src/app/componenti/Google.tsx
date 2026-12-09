import { useQuery } from '@tanstack/react-query';
import { apiMe } from '../pwa/area-offline';
import { useSearchParams } from 'react-router';
import type { RispostaMe } from '../../shared/tipi';
import { api } from '../api';

// Accesso con Google (change accesso-google): pulsante disegnato nel sito secondo le linee guida di Google,
// logo "G" in SVG locale, nessuno script esterno. Il flusso è una navigazione completa, così funziona anche
// dall'app installata.

/** Stessa query di Area: utente, metodi di accesso e se Google è configurato sul sito. */
export const useMe = () => useQuery({ queryKey: ['me'], queryFn: () => apiMe<RispostaMe>(), retry: false });

export function LogoGoogle() {
  return (
    <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true" focusable="false">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

/** Pulsante "Continua con Google": porta a /api/auth/google, che rimanda a Google e poi al sito. */
export function PulsanteGoogle({
  scopo = 'login',
  testo,
}: {
  scopo?: 'login' | 'adesione' | 'collega';
  testo?: string;
}) {
  return (
    <a className="btn-google" href={`/api/auth/google?scopo=${scopo}`}>
      <LogoGoogle />
      <span>{testo ?? 'Continua con Google'}</span>
    </a>
  );
}

/** Messaggi per il codice ?accesso= con cui il server torna al sito (mai dati personali nell'URL). */
export const MESSAGGI_ACCESSO: Record<string, { testo: string; ok?: boolean }> = {
  errore: { testo: 'Accesso con Google non riuscito. Riprova; se il problema continua entra con email e password.' },
  annullato: { testo: 'Accesso con Google annullato.' },
  negato: { testo: 'Questo account non è attivo. Per informazioni scrivi al direttivo.' },
  'in-attesa': {
    testo:
      'La tua richiesta di adesione è in attesa di approvazione del direttivo. Potrai entrare appena sarà approvata.',
  },
  'non-disponibile': { testo: "L'accesso con Google non è ancora attivo. Entra con email e password." },
  'altro-google': {
    testo:
      'Al tuo account è già collegato un altro account Google. Entra con quello, oppure con email e password, e cambia il collegamento dal Profilo.',
  },
  collegato: { testo: 'Il tuo account Google è stato collegato: da ora puoi entrare anche con Google.', ok: true },
  'google-collegato': { testo: 'Account Google collegato.', ok: true },
  'google-gia-usato': {
    testo: 'Questo account Google è già collegato a un altro socio. Scegli un altro account o scrivi al direttivo.',
  },
};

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
