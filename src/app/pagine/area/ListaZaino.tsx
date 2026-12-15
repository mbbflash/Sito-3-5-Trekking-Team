import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api';
import { Messaggio } from '../../componenti/Pagina';
import type { Impostazioni } from '../../tipi';
import { MAX_VOCE, MAX_VOCI, NOMI_STAGIONE, STAGIONI, type ListeZaino, type Stagione } from '../../../shared/zaino';

// Card "Lista dello zaino" in "Pagine del sito" (change giorno-uscita-zaino, spec gestione-direttivo "Liste dello
// zaino"): le quattro liste per stagione, una voce per riga, che i soci spuntano il giorno prima dell'escursione.

type Stato = { liste: ListeZaino; salvate: boolean };
type Testi = Record<Stagione, string>;

const messaggioDi = (e: unknown) => (e instanceof Error ? e.message : 'Errore di rete');
const inTesti = (l: ListeZaino) => Object.fromEntries(STAGIONI.map((s) => [s, l[s].join('\n')])) as Testi;
const contaVoci = (t: string) => t.split('\n').filter((r) => r.trim()).length;

export function ListaZaino() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['admin', 'zaino'], queryFn: () => api<Stato>('/api/admin/zaino') });
  const imp = useQuery({
    queryKey: ['impostazioni', 'direttivo'],
    queryFn: () => api<Impostazioni>('/api/impostazioni', { cache: 'no-store' }),
  });
  const accesa = imp.data?.funzioni?.zaino ?? true;
  const [t, setT] = useState<Testi | null>(null);
  const [errore, setErrore] = useState('');
  const [salvato, setSalvato] = useState(false);
  const [invio, setInvio] = useState(false);
  useEffect(() => {
    if (q.data && !t) setT(inTesti(q.data.liste));
  }, [q.data, t]);

  if (q.isError) return <Messaggio testo={messaggioDi(q.error)} />;
  if (!q.data || !t) return <div className="card lista-zaino vuoto-msg">Carico la lista dello zaino…</div>;
  const cambiato = JSON.stringify(t) !== JSON.stringify(inTesti(q.data.liste));
  const salva = async () => {
    setInvio(true);
    setErrore('');
    try {
      const r = await api<Stato>('/api/admin/zaino', {
        method: 'PUT',
        body: { liste: Object.fromEntries(STAGIONI.map((s) => [s, t[s].split('\n')])) },
      });
      qc.setQueryData(['admin', 'zaino'], r);
      setT(inTesti(r.liste));
      void qc.invalidateQueries({ queryKey: ['zaino'] });
      setSalvato(true);
    } catch (e) {
      setErrore(messaggioDi(e));
    } finally {
      setInvio(false);
    }
  };
  return (
    <section className="card lista-zaino" aria-labelledby="zaino-titolo">
      <h2 id="zaino-titolo">Lista dello zaino</h2>
      <p className="meta">
        Il pomeriggio prima di un&apos;escursione gli iscritti trovano in Bacheca la lista della stagione, da spuntare.
        Una voce per riga, al massimo {MAX_VOCI} per stagione.
        {!q.data.salvate && ' Queste sono le liste di partenza: cambiale come preferite.'}
        {!accesa && ' Ora la lista è spenta in "Funzioni del sito": i soci non la vedono.'}
      </p>
      <div className="lista-zaino-stagioni">
        {STAGIONI.map((s) => (
          <div key={s} className="lista-zaino-stagione">
            <span>
              <label htmlFor={`zaino-${s}`}>
                <b>{NOMI_STAGIONE[s]}</b>
              </label>{' '}
              <span className="meta">{contaVoci(t[s])} voci</span>
            </span>
            <textarea
              id={`zaino-${s}`}
              rows={8}
              value={t[s]}
              maxLength={MAX_VOCI * (MAX_VOCE + 1)}
              onChange={(e) => {
                setSalvato(false);
                setT({ ...t, [s]: e.target.value });
              }}
            />
          </div>
        ))}
      </div>
      {errore && <Messaggio testo={errore} />}
      <div className="guida-salva">
        <button type="button" className="btn" disabled={!cambiato || invio} onClick={() => void salva()}>
          {invio ? 'Salvo…' : 'Salva le liste'}
        </button>
        <span className="meta" aria-live="polite">
          {salvato ? 'Salvate.' : cambiato ? 'Modifiche non salvate.' : ''}
        </span>
      </div>
    </section>
  );
}
