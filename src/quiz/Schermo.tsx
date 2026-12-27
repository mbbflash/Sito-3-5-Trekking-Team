import type { ReactNode } from 'react';
import type { VistaSchermo } from '../shared/quiz';
import {
  ApertoAltrove,
  Codice,
  CodiceCambiato,
  NessunQuiz,
  Schermata,
  NonCaricato,
  usePartita,
  type PartitaAperta,
} from './Accesso';
import { Escursionista } from './Escursionista';
import { FINE, useConnessione, useRimasti } from './connessione';
import { Paesaggio, Pillola, Podio, Salita, Segnavia } from './Mondo';

// Vista da proiettore (spec quiz-serata, "Vista da proiettore"): domanda, timer, risposte arrivate, distribuzione
// dopo la rivelazione, salita e podio, in grande per lo schermo della sala.

const LETTERE = ['A', 'B', 'C', 'D'];

export function Schermo() {
  const { partita, errore, ricarica, ricontrolla } = usePartita();
  if (errore) return <NonCaricato errore={errore} riprova={() => void ricarica()} />;
  if (partita === undefined) return <Schermata>Carico…</Schermata>;
  if (partita === null) return <NessunQuiz riprova={() => void ricarica()} />;
  if (!partita.accesso) return <Codice partita={partita} entrato={() => void ricarica()} />;
  return <Proiettore partita={partita} ricontrolla={() => void ricontrolla()} />;
}

function Proiettore({ partita, ricontrolla }: { partita: PartitaAperta; ricontrolla: () => void }) {
  const c = useConnessione<VistaSchermo>(`/api/quiz/partite/${partita.id}/ws?ruolo=schermo`, undefined, ricontrolla);
  const v = c.vista;
  const d = v?.domanda ?? null;
  const rimasti = useRimasti(d?.restaMs, d?.indice);
  if (c.fine === FINE.codice) return <CodiceCambiato proiettore ricontrolla={ricontrolla} />;
  if (c.fine === FINE.altrove) return <ApertoAltrove />;
  if (c.fine === FINE.partita) return <Grande titolo="Il quiz è finito">Grazie a tutti, alla prossima serata!</Grande>;
  if (!v) return <Grande titolo={partita.titolo}>Mi collego…</Grande>;

  const sole = rimasti === null ? null : rimasti / v.secondi;
  return (
    <main className="min-h-dvh bg-white font-sans text-inchiostro">
      <Paesaggio sole={sole} altezza={d && v.fase !== 'classifica' && v.fase !== 'podio' ? 220 : 160}>
        <div className="flex items-center justify-between p-6">
          <Pillola>
            {d ? (
              <>
                <Segnavia /> Tappa {d.indice + 1} di {v.totaleDomande}
              </>
            ) : (
              v.titolo
            )}
          </Pillola>
          <div className="flex gap-3">
            {rimasti !== null && <Pillola scura>{rimasti} s</Pillola>}
            {v.fase === 'domanda' && (
              <Pillola>
                {v.risposteDate} di {v.giocatori} risposte
              </Pillola>
            )}
            {!c.collegato && <Pillola>Mi ricollego…</Pillola>}
          </div>
        </div>
      </Paesaggio>
      <div className="mx-auto max-w-6xl px-8 py-6">
        {v.fase === 'attesa' && (
          <div className="grid gap-6 text-center">
            <h1 className="font-display text-6xl font-bold">{v.titolo}</h1>
            <p className="text-2xl">Entra dal telefono con il codice della serata: si parte tra poco!</p>
            <div className="flex flex-wrap justify-center gap-4">
              {v.presenti.map((p) => (
                <div key={p.id} className="arriva flex flex-col items-center">
                  <Escursionista valore={p.avatar} posa="saluta" altezza={110} />
                  <span className="mt-1 max-w-32 truncate font-bold">{p.nome}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        {(v.fase === 'domanda' || v.fase === 'rivelazione') && d && (
          <div className="grid gap-6">
            {d.categoria && (
              <p className="font-display text-xl font-bold uppercase tracking-widest text-bosco">{d.categoria}</p>
            )}
            <h1 className="font-display text-5xl font-bold leading-tight">{d.testo}</h1>
            <div className="grid grid-cols-2 gap-4">
              {d.opzioni.map((o, i) => {
                const esatta = d.corretta === i;
                const quanti = d.distribuzione?.[i] ?? 0;
                const totale = Math.max(1, ...(d.distribuzione ?? [1]));
                return (
                  <div
                    key={i}
                    className={`relative overflow-hidden rounded-3xl border-4 p-5 text-3xl font-semibold ${
                      esatta ? 'border-bosco' : 'border-stone-200'
                    } ${d.corretta !== undefined && !esatta ? 'opacity-60' : ''}`}
                  >
                    {d.distribuzione && (
                      <div
                        className={`absolute inset-y-0 left-0 ${esatta ? 'bg-bosco/25' : 'bg-stone-200/60'}`}
                        style={{ width: `${(quanti / totale) * 100}%`, transition: 'width 1s ease' }}
                      />
                    )}
                    <div className="relative flex items-center gap-4">
                      <span className="grid size-14 place-items-center rounded-2xl bg-bordeaux font-display text-3xl font-bold text-white">
                        {LETTERE[i]}
                      </span>
                      <span className="flex-1">{o}</span>
                      {d.distribuzione && <span className="font-display font-bold">{quanti}</span>}
                      {esatta && <span className="font-display text-xl font-bold text-bosco">(giusta)</span>}
                    </div>
                  </div>
                );
              })}
            </div>
            {d.nota && (
              <p className="entra rounded-3xl bg-sole/25 p-5 text-2xl">
                <strong>Lo sapevi?</strong> {d.nota}
              </p>
            )}
          </div>
        )}
        {v.fase === 'classifica' && (
          <div className="grid gap-4">
            <h1 className="font-display text-5xl font-bold">La salita</h1>
            <Salita righe={v.classifica ?? []} grande />
          </div>
        )}
        {v.fase === 'podio' && (
          <div className="grid gap-4">
            <h1 className="font-display text-5xl font-bold">Siamo in vetta!</h1>
            <Podio righe={v.classifica ?? []} riconoscimenti={v.riconoscimenti ?? []} grande />
          </div>
        )}
        {v.fase === 'domanda' && !d && (
          <Grande titolo="Modalità libera">Ognuno sale col suo passo: rispondete dal telefono!</Grande>
        )}
      </div>
    </main>
  );
}

function Grande({ titolo, children }: { titolo: string; children: ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-cielo p-8 text-center font-sans text-inchiostro">
      <div className="grid gap-4">
        <h1 className="font-display text-6xl font-bold">{titolo}</h1>
        <p className="text-2xl">{children}</p>
      </div>
    </main>
  );
}
