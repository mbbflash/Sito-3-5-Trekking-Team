import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { AVATAR_BASE, codiceDalFrammento, codificaAvatar } from '../shared/quiz';
import { api, ErroreApi } from './api';
import { Escursionista } from './Escursionista';
import { Paesaggio } from './Mondo';
import { PiedeLegale } from './Privacy';
import { COLORI as T } from '../shared/colori';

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

export function Schermata({ children, sole, scena }: { children: ReactNode; sole?: number | null; scena?: ReactNode }) {
  return (
    <main className="mx-auto min-h-dvh max-w-md bg-white md:max-w-3xl font-sans text-inchiostro">
      <Paesaggio sole={sole} altezza={200}>
        {scena}
      </Paesaggio>
      <div className="grid gap-4 px-5 py-5">{children}</div>
      <PiedeLegale />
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
  const [aperta, setAperta] = useState(false);

  const prova = async (valore: string) => {
    setInvio(true);
    setErrore(null);
    try {
      await api('/api/quiz/accesso', { method: 'POST', body: { codice: valore } });
      // la sbarra si alza e l'escursionista parte; con "riduci movimento" si entra subito
      setAperta(true);
      const fermo = matchMedia('(prefers-reduced-motion: reduce)').matches;
      setTimeout(entrato, fermo ? 0 : 1300);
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
    <Schermata scena={<Sbarra aperta={aperta} />}>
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
          className="min-h-14 rounded-2xl border-2 border-bordo px-4 text-center font-display text-2xl font-bold tracking-widest focus:border-bordeaux focus:outline-none"
        />
        {errore && (
          <p role="alert" className="rounded-xl bg-errore-bg p-3 font-semibold text-errore">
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

/** Escursionista che aspetta davanti alla sbarra col segnavia: con il codice giusto la sbarra si alza e lui parte. */
const ESCURSIONISTA_DI_ATTESA = codificaAvatar({
  ...AVATAR_BASE,
  cappello: 'alpino',
  zaino: 'grande',
  bastoncini: true,
});

function Sbarra({ aperta }: { aperta: boolean }) {
  return (
    <div aria-hidden="true" className="absolute inset-x-0 bottom-3 flex items-end justify-center gap-2">
      <div
        className="transition-transform duration-1000 ease-in"
        style={{ transform: aperta ? 'translateX(220px)' : 'translateX(0)' }}
      >
        <Escursionista valore={ESCURSIONISTA_DI_ATTESA} posa={aperta ? 'cammina' : 'fermo'} altezza={92} />
      </div>
      <svg viewBox="0 0 120 80" width="120" height="80" className="overflow-visible">
        <rect x="6" y="20" width="8" height="60" fill={T.illPietra} />
        <g
          style={{ transformOrigin: '10px 30px', transform: aperta ? 'rotate(-80deg)' : 'rotate(0deg)' }}
          className="transition-transform duration-700"
        >
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={i} x={10 + i * 18} y="26" width="18" height="8" fill={i % 2 ? T.bianco : T.rossoSegnavia} />
          ))}
        </g>
        <rect x="104" y="44" width="10" height="36" fill={T.illPietra} />
        <rect x="100" y="34" width="18" height="12" fill={T.bianco} />
        <rect x="100" y="38" width="18" height="4" fill={T.rossoSegnavia} />
      </svg>
    </div>
  );
}
