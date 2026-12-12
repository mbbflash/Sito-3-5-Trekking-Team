import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { codiceDalFrammento } from '../shared/quiz';
import { api, ErroreApi } from './api';
import { Paesaggio } from './Mondo';

// Codice della serata (spec quiz-serata, "Codice della serata"): la partita aperta, il codice dato in sala,
// il link del QR con #accesso=<codice> che entra da solo e sparisce dalla barra degli indirizzi.

export interface PartitaAperta {
  id: number;
  titolo: string;
  accesso: boolean;
}

export function usePartita() {
  const [partita, setPartita] = useState<PartitaAperta | null | undefined>(undefined);
  const [errore, setErrore] = useState<string | null>(null);
  const carica = async () => {
    try {
      setPartita(await api<PartitaAperta>('/api/quiz/partita'));
    } catch (e) {
      if (e instanceof ErroreApi && e.stato === 404) setPartita(null);
      else setErrore(e instanceof Error ? e.message : 'Errore');
    }
  };
  useEffect(() => {
    void carica();
  }, []);
  return { partita, errore, ricarica: carica };
}

export function Schermata({ children, sole }: { children: ReactNode; sole?: number | null }) {
  return (
    <main className="mx-auto min-h-dvh max-w-md bg-white md:max-w-3xl font-sans text-inchiostro">
      <Paesaggio sole={sole} altezza={200} />
      <div className="grid gap-4 px-5 py-5">{children}</div>
    </main>
  );
}

export function NessunQuiz({ riprova }: { riprova: () => void }) {
  return (
    <Schermata>
      <h1 className="font-display text-3xl font-bold">Nessun quiz in corso</h1>
      <p>
        Il sentiero dei quiz apre solo durante le serate Tre Quinti. Torna qui quando gli organizzatori danno il via.
      </p>
      <button onClick={riprova} className="min-h-12 rounded-2xl bg-bosco font-display text-xl font-bold text-white">
        Riprova
      </button>
    </Schermata>
  );
}

export function Codice({ partita, entrato }: { partita: PartitaAperta; entrato: () => void }) {
  const [codice, setCodice] = useState('');
  const [errore, setErrore] = useState<string | null>(null);
  const [invio, setInvio] = useState(false);

  const prova = async (valore: string) => {
    setInvio(true);
    setErrore(null);
    try {
      await api('/api/quiz/accesso', { method: 'POST', body: { codice: valore } });
      entrato();
    } catch (e) {
      setErrore(e instanceof Error ? e.message : 'Errore');
    } finally {
      setInvio(false);
    }
  };

  useEffect(() => {
    const dalQr = codiceDalFrammento(location.hash);
    if (dalQr) {
      history.replaceState(null, '', location.pathname + location.search);
      setCodice(dalQr);
      void prova(dalQr);
    }
    // solo all'apertura della pagina
  }, []);

  const invia = (e: FormEvent) => {
    e.preventDefault();
    void prova(codice);
  };

  return (
    <Schermata>
      <p className="font-display text-sm font-bold uppercase tracking-widest text-bosco">{partita.titolo}</p>
      <h1 className="font-display text-3xl font-bold leading-tight">Questo sentiero si apre solo a chi c&apos;è.</h1>
      <p className="text-lg">
        Il codice te lo sussurriamo alla serata Tre Quinti: chiedilo agli organizzatori e preparati a salire in
        classifica!
      </p>
      <form onSubmit={invia} className="grid gap-3">
        <label htmlFor="codice" className="font-semibold">
          Codice della serata
        </label>
        <input
          id="codice"
          value={codice}
          onChange={(e) => setCodice(e.currentTarget.value)}
          autoComplete="off"
          autoCapitalize="none"
          required
          minLength={4}
          maxLength={40}
          className="min-h-14 rounded-2xl border-2 border-stone-300 px-4 text-center font-display text-2xl font-bold tracking-widest focus:border-bordeaux focus:outline-none"
        />
        {errore && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 font-semibold text-red-800">
            {errore}
          </p>
        )}
        <button
          disabled={invio}
          className="min-h-14 rounded-2xl bg-bordeaux font-display text-2xl font-bold text-white shadow-lg disabled:opacity-60"
        >
          Si parte!
        </button>
      </form>
    </Schermata>
  );
}
