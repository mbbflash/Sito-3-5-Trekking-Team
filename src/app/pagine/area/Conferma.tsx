import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { api, ErroreApi } from '../../api';
import { Messaggio } from '../../componenti/Pagina';
import { useTitolo } from '../../titolo';
import { titoloPagina } from '../../../shared/titoli';
import './connettore.css';

// Conferma nel sito di un'azione preparata da un assistente AI (change connettore-mcp-direttivo e
// connettore-conferme-nel-sito, spec connettore-mcp). Una schermata sola, pensata per il telefono:
// riepilogo in alto, poi Conferma e Annulla. Solo chi ha chiesto l'azione la vede; il riepilogo è testo semplice.

interface Vista {
  titolo: string;
  riepilogo: string;
  client: string;
  scade: number;
  /** dopo la conferma non si torna indietro */
  definitiva: boolean;
}

interface Decisione {
  messaggio: string;
  continua?: string;
}

const messaggioDi = (e: unknown) => (e instanceof ErroreApi ? e.message : 'Errore di rete, riprova.');
const ora = (ms: number) =>
  new Date(ms).toLocaleTimeString('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit' });
const attendi = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

/** Altri giri d'invio finché ci sono email in coda, come la finestra delle comunicazioni del pannello. */
async function svuotaCoda(percorso: string, avanzamento: (n: number) => void): Promise<void> {
  for (let giro = 0; giro < 40; giro++) {
    await attendi(3000);
    const { in_coda } = await api<{ in_coda: number }>(percorso, { method: 'POST', body: {} });
    avanzamento(in_coda);
    if (!in_coda) return;
  }
}

export function Conferma() {
  useTitolo(titoloPagina('Conferma un’azione'));
  const { codice = '' } = useParams();
  const [occupato, setOccupato] = useState(false);
  const [errore, setErrore] = useState<string | null>(null);
  const [fatto, setFatto] = useState<{ messaggio: string; annullata: boolean } | null>(null);
  const [inCoda, setInCoda] = useState<number | null>(null);
  // dopo Conferma o Annulla i pulsanti spariscono: il focus va sull'esito, così chi usa lettore o tastiera lo sente
  const esito = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (fatto) esito.current?.focus();
  }, [fatto]);
  const d = useQuery({
    queryKey: ['conferma-connettore', codice],
    queryFn: () => api<Vista>(`/api/conferme-connettore/${encodeURIComponent(codice)}`),
    retry: false,
    staleTime: Infinity,
  });

  const decidi = async (azione: 'conferma' | 'annulla') => {
    setOccupato(true);
    setErrore(null);
    try {
      const r = await api<Decisione>(`/api/conferme-connettore/${encodeURIComponent(codice)}`, {
        method: 'POST',
        body: { azione },
      });
      setFatto({ messaggio: r.messaggio, annullata: azione === 'annulla' });
      if (r.continua) void svuotaCoda(r.continua, setInCoda).catch(() => setInCoda(null));
    } catch (e) {
      setErrore(messaggioDi(e));
    } finally {
      setOccupato(false);
    }
  };

  const torna = (
    <Link className="btn sec" to="/area">
      Torna all&apos;area soci
    </Link>
  );

  if (d.isError)
    return (
      <div className="card collega">
        <h2>Conferma un’azione</h2>
        <Messaggio testo={messaggioDi(d.error)} />
        {torna}
      </div>
    );
  if (d.isPending)
    return (
      <div className="card collega">
        <p className="meta">Caricamento…</p>
      </div>
    );

  const v = d.data;
  return (
    <div className="card collega" data-testid="conferma-connettore">
      <p className="conferma-chi meta">Preparata da {v.client}, a tuo nome</p>
      <h2>{v.titolo}</h2>
      {/* si scorre da tastiera quando il testo è lungo */}
      <div className="conferma-riepilogo" tabIndex={0} role="region" aria-label="Riepilogo dell’azione">
        {v.riepilogo}
      </div>
      {fatto ? (
        <>
          <div ref={esito} tabIndex={-1} className="conferma-esito">
            <Messaggio testo={fatto.messaggio} ok={!fatto.annullata} />
            {inCoda !== null && (
              <p className="meta" role="status">
                {inCoda ? `Email ancora in coda: ${inCoda}.` : 'Tutte le email sono partite.'}
              </p>
            )}
            <p className="meta">Ora torna dall’assistente e diglielo: l’esito lo legge da solo.</p>
          </div>
          {torna}
        </>
      ) : (
        <>
          <p className="meta">
            {v.definitiva && 'Dopo non si annulla. '}Il link vale fino alle {ora(v.scade)}, una volta sola.
          </p>
          {errore && <Messaggio testo={errore} />}
          <div className="azioni-modale">
            <button type="button" className="btn" disabled={occupato} onClick={() => void decidi('conferma')}>
              Conferma
            </button>
            <button type="button" className="btn sec" disabled={occupato} onClick={() => void decidi('annulla')}>
              Annulla
            </button>
          </div>
        </>
      )}
    </div>
  );
}
