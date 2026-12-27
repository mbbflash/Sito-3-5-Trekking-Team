import { useEffect, useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react';
import { renderSVG } from 'uqr';
import { CODICE_MIN, type Domanda, type VistaRegia } from '../../shared/quiz';
import { api, BASE, ErroreApi } from '../api';
import { MESSAGGI_ACCESSO } from '../../shared/esitiGoogle';
import { ConfermaProvider, se, useConferma, type ClassiConferma } from '../../app/componenti/Conferma';
import { LogoGoogle } from '../../app/componenti/LogoGoogle';
import { useUscita } from '../../app/componenti/esci';
import { sessioneFinita } from '../../app/pwa/dati-soci';
import { annullaUscitaSospesa, chiudiSessione, pulisciDispositivo, uscitaInSospeso } from '../../app/pwa/dispositivo';
import { Busto } from '../Escursionista';
import { FINE, useConnessione, useRimasti } from '../connessione';

// Area amministrativa del quiz (spec quiz-serata, "Area amministrativa" e "Gestione della stanza"), caricata a parte.
// Login con l'account del sito; entrano il direttivo e gli organizzatori che il direttivo nomina.

interface Io {
  nome: string;
  cognome: string;
  direttivo: boolean;
  foglio: boolean;
}
interface Riga {
  id: number;
  titolo: string;
  codice: string;
  secondi: number;
  stato: 'bozza' | 'aperta' | 'chiusa';
  creata: string;
  domande: number;
}
interface Dettaglio extends Omit<Riga, 'domande'> {
  domande: Domanda[];
}

const pulsante = 'min-h-11 rounded-xl px-4 font-display text-lg font-bold disabled:opacity-50';
const primario = `${pulsante} bg-bordeaux text-white`;
const secondario = `${pulsante} border-2 border-bordeaux text-bordeaux`;
// finestra di conferma del sito con i colori del quiz (change conferme-azioni-irreversibili)
const CLASSI_CONFERMA: ClassiConferma = {
  primario,
  secondario,
  pericolo: `${pulsante} bg-red-700 text-white`,
  velo: 'fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4',
  finestra:
    'conferma-quiz max-h-[90vh] w-full max-w-md overflow-auto rounded-2xl bg-white p-5 text-inchiostro shadow-xl',
};
const campo = 'min-h-11 w-full rounded-xl border-2 border-stone-300 px-3 focus:border-bordeaux focus:outline-none';

function Riquadro({ titolo, children }: { titolo: string; children: ReactNode }) {
  return (
    <section className="grid gap-3 rounded-3xl bg-white p-5 shadow-sm">
      <h2 className="font-display text-2xl font-bold">{titolo}</h2>
      {children}
    </section>
  );
}

/** Domande cambiate e non ancora salvate (change quiz-senza-perdite): lo chiede chi sta per lasciare la partita. */
type DaSalvare = RefObject<boolean>;
const LASCIA = {
  titolo: 'Lasciare le modifiche non salvate?',
  testo: 'Hai cambiato la partita senza premere "Salva la partita". Se esci, quelle modifiche si perdono.',
  conferma: 'Esci senza salvare',
};

const messaggio = (e: unknown) => (e instanceof Error ? e.message : 'Errore');

export default function Admin() {
  return (
    <ConfermaProvider classi={CLASSI_CONFERMA}>
      <AreaAdmin />
    </ConfermaProvider>
  );
}

function AreaAdmin() {
  const [io, setIo] = useState<Io | null | undefined>(undefined);
  const [vietato, setVietato] = useState<string | null>(null);
  const [sospesa, setSospesa] = useState(false);
  const [guasto, setGuasto] = useState<string | null>(null);
  const daSalvare = useRef(false);
  const chiedi = useConferma();
  const uscita = useUscita();
  const esci = async () => {
    if (daSalvare.current && !(await chiedi(LASCIA))) return;
    if ((await uscita()) === 'no') return;
    daSalvare.current = false;
    location.reload();
  };
  const carica = async () => {
    // "Esci" non ancora arrivato al sito: prima si chiude quell'accesso (change dispositivo-pulito)
    const daChiudere = uscitaInSospeso() && !(await chiudiSessione());
    setSospesa(daChiudere);
    if (daChiudere) return;
    try {
      setIo(await api<Io>('/api/quiz/admin/io'));
      setVietato(null);
      setGuasto(null);
    } catch (e) {
      if (e instanceof ErroreApi && e.stato === 401 && (await sessioneFinita()))
        await pulisciDispositivo({ bozze: false });
      if (e instanceof ErroreApi && e.stato === 403) setVietato(e.message);
      // senza risposta del sito non si sa chi è: riproporre l'accesso farebbe credere di essere usciti
      setGuasto(e instanceof ErroreApi && e.stato < 500 ? null : messaggio(e));
      setIo(null);
    }
  };
  useEffect(() => {
    void carica();
  }, []);

  return (
    <main className="min-h-dvh bg-stone-100 font-sans text-inchiostro">
      <header className="flex items-center justify-between bg-bosco px-5 py-3 text-white">
        <p className="font-display text-xl font-bold">Quiz Tre Quinti, area amministrativa</p>
        {io && (
          <button className="text-sm underline" onClick={() => void esci()}>
            Esci ({io.nome})
          </button>
        )}
      </header>
      <div className="mx-auto grid max-w-5xl gap-5 p-5">
        {sospesa ? (
          <Riquadro titolo="Uscita da completare">
            <p>Il sito non ha ancora chiuso l&apos;accesso di prima. Controlla la connessione e riprova.</p>
            <button className={`${secondario} justify-self-start`} onClick={() => void carica()}>
              Riprova
            </button>
          </Riquadro>
        ) : guasto ? (
          <Riquadro titolo="Area non caricata">
            <p role="alert">{guasto}</p>
            <button className={`${secondario} justify-self-start`} onClick={() => void carica()}>
              Riprova
            </button>
          </Riquadro>
        ) : io === undefined ? (
          <p>Carico…</p>
        ) : vietato ? (
          <Riquadro titolo="Accesso negato">
            <p>{vietato}</p>
            <button className={secondario} onClick={() => void esci()}>
              Entra con un altro account
            </button>
          </Riquadro>
        ) : io === null ? (
          <Login fatto={() => void carica()} />
        ) : (
          <Pannello io={io} daSalvare={daSalvare} />
        )}
      </div>
    </main>
  );
}

function Login({ fatto }: { fatto: () => void }) {
  // esito del ritorno da Google (?accesso=...), mostrato una volta e tolto dall'indirizzo
  const [errore, setErrore] = useState<string | null>(() => {
    const esito = new URLSearchParams(location.search).get('accesso');
    if (!esito) return null;
    history.replaceState(null, '', location.pathname);
    return MESSAGGI_ACCESSO[esito]?.testo ?? null;
  });
  const invia = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const dati = Object.fromEntries(new FormData(e.currentTarget));
    try {
      await api('/api/login', { method: 'POST', body: dati });
      annullaUscitaSospesa();
      fatto();
    } catch (x) {
      setErrore(messaggio(x));
    }
  };
  return (
    <Riquadro titolo="Entra con l'account del sito">
      <form onSubmit={(e) => void invia(e)} className="grid max-w-sm gap-2">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required autoComplete="username" className={campo} />
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className={campo}
        />
        {errore && (
          <p role="alert" className="text-red-800">
            {errore}
          </p>
        )}
        <button className={primario}>Entra</button>
        <a
          href="/api/auth/google?scopo=quiz"
          className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#747775] bg-white px-4 font-semibold text-[#1f1f1f] hover:bg-[#f8f9fa]"
        >
          <LogoGoogle />
          <span>Continua con Google</span>
        </a>
      </form>
    </Riquadro>
  );
}

function Pannello({ io, daSalvare }: { io: Io; daSalvare: DaSalvare }) {
  const [scheda, setScheda] = useState<'partite' | 'organizzatori'>('partite');
  const [aperta, setAperta] = useState<number | null>(null);
  if (aperta !== null) return <Partita id={aperta} io={io} daSalvare={daSalvare} indietro={() => setAperta(null)} />;
  return (
    <>
      {io.direttivo && (
        <div role="tablist" className="flex gap-2">
          {(['partite', 'organizzatori'] as const).map((s) => (
            <button
              key={s}
              role="tab"
              aria-selected={scheda === s}
              onClick={() => setScheda(s)}
              className={scheda === s ? primario : secondario}
            >
              {s === 'partite' ? 'Partite' : 'Organizzatori'}
            </button>
          ))}
        </div>
      )}
      {scheda === 'partite' ? <Partite apri={setAperta} /> : <Organizzatori />}
    </>
  );
}

function Partite({ apri }: { apri: (id: number) => void }) {
  const [righe, setRighe] = useState<Riga[] | null>(null);
  const [errore, setErrore] = useState<string | null>(null);
  const carica = () => api<Riga[]>('/api/quiz/admin/partite').then(setRighe, (e: unknown) => setErrore(messaggio(e)));
  useEffect(() => {
    void carica();
  }, []);
  const crea = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      const { id } = await api<{ id: number }>('/api/quiz/admin/partite', {
        method: 'POST',
        body: { titolo: f.get('titolo'), secondi: 25, codice: '' },
      });
      apri(id);
    } catch (x) {
      setErrore(messaggio(x));
    }
  };
  return (
    <>
      <Riquadro titolo="Nuova partita">
        <form onSubmit={(e) => void crea(e)} className="flex flex-wrap gap-2">
          <label htmlFor="titolo" className="sr-only">
            Titolo
          </label>
          <input
            id="titolo"
            name="titolo"
            required
            maxLength={80}
            placeholder="Cena sociale 2027"
            className={`${campo} flex-1`}
          />
          <button className={primario}>Crea</button>
        </form>
        {errore && (
          <p role="alert" className="text-red-800">
            {errore}
          </p>
        )}
      </Riquadro>
      <Riquadro titolo="Partite">
        {!righe ? (
          <p>Carico…</p>
        ) : righe.length === 0 ? (
          <p>Nessuna partita.</p>
        ) : (
          <ul className="grid gap-2">
            {righe.map((r) => (
              <li key={r.id}>
                <button
                  onClick={() => apri(r.id)}
                  className="flex w-full items-center gap-3 rounded-2xl border-2 border-stone-200 p-3 text-left hover:border-bordeaux"
                >
                  <span className="flex-1 font-semibold">{r.titolo}</span>
                  <span className="text-sm">{r.domande} domande</span>
                  <span
                    className={`rounded-full px-3 py-1 text-sm font-bold ${r.stato === 'aperta' ? 'bg-bosco text-white' : 'bg-stone-200'}`}
                  >
                    {r.stato}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Riquadro>
    </>
  );
}

type Messaggio = { testo: string; errore: boolean };

/** Avviso fisso in basso, nella parte di schermo che si sta guardando: le conferme spariscono da sole, gli errori restano. */
function Avviso({ m, chiudi }: { m: Messaggio | null; chiudi: () => void }) {
  useEffect(() => {
    if (!m || m.errore) return;
    const t = setTimeout(chiudi, 5000);
    return () => clearTimeout(t);
  }, [m]);
  if (!m) return null;
  return (
    <div
      role={m.errore ? 'alert' : 'status'}
      className={`fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-xl items-start gap-3 rounded-2xl p-4 font-semibold shadow-2xl ${
        m.errore ? 'bg-red-700 text-white' : 'bg-bosco text-white'
      }`}
    >
      <p className="flex-1">{m.testo}</p>
      <button type="button" onClick={chiudi} className="underline" aria-label="Chiudi l'avviso">
        Chiudi
      </button>
    </div>
  );
}

function Partita({ id, io, daSalvare, indietro }: { id: number; io: Io; daSalvare: DaSalvare; indietro: () => void }) {
  const chiedi = useConferma();
  const [p, setP] = useState<Dettaglio | null>(null);
  const [avviso, setMessaggio] = useState<Messaggio | null>(null);
  // sale quando le domande arrivano dal foglio: il modulo riparte da quelle (change quiz-senza-intoppi)
  const [dalFoglio, setDalFoglio] = useState(0);
  const setAvviso = (testo: string | null, errore = false) => setMessaggio(testo === null ? null : { testo, errore });
  const carica = () =>
    api<Dettaglio>(`/api/quiz/admin/partite/${id}`).then(
      (d) => {
        setP(d);
        return true;
      },
      (e: unknown) => {
        setAvviso(messaggio(e), true);
        return false;
      },
    );
  useEffect(() => {
    void carica();
  }, [id]);
  const azione = async (percorso: string, testo?: string) => {
    setAvviso(null);
    try {
      const r = await api<Record<string, unknown>>(`/api/quiz/admin/partite/${id}${percorso}`, { method: 'POST' });
      // l'avviso arriva con la schermata già aggiornata: chi salva appena lo legge non rimette le domande di prima
      const aggiornata = await carica();
      if (percorso === '/foglio/carica') setDalFoglio((n) => n + 1);
      if (!aggiornata) return;
      setAvviso(testo ?? 'Fatto.');
      if ('salvati' in r) setAvviso(`Risultati salvati: ${String(r.salvati)}. Foglio: ${String(r.foglio)}.`);
      if ('domande' in r) setAvviso(`Domande: ${String(r.domande)}.${r.avviso ? ` ${String(r.avviso)}` : ''}`);
    } catch (e) {
      setAvviso(messaggio(e), true);
    }
  };
  const torna = async () => {
    if (!daSalvare.current || (await chiedi(LASCIA))) indietro();
  };
  const apri = async () => {
    if (
      daSalvare.current &&
      !(await chiedi({
        titolo: 'Aprire con le domande di prima?',
        testo: 'Hai cambiato la partita senza salvarla: i giocatori troverebbero la versione salvata per ultima.',
        conferma: 'Apri senza salvare',
      }))
    )
      return;
    await azione('/apri', 'Partita aperta: i giocatori possono entrare.');
  };
  if (!p)
    return (
      <>
        <button onClick={indietro} className="justify-self-start underline">
          Tutte le partite
        </button>
        <p>{avviso?.testo ?? 'Carico…'}</p>
      </>
    );
  return (
    <>
      <button onClick={() => void torna()} className="justify-self-start underline">
        Tutte le partite
      </button>
      <Avviso m={avviso} chiudi={() => setAvviso(null)} />
      <Impostazioni key={dalFoglio} p={p} daSalvare={daSalvare} salvato={(t) => (setAvviso(t), void carica())} />
      <Riquadro titolo="Partita">
        <div className="flex flex-wrap gap-2">
          {p.stato !== 'aperta' ? (
            <button className={primario} onClick={() => void apri()}>
              Apri ai giocatori
            </button>
          ) : (
            <button
              className={secondario}
              onClick={() =>
                void chiedi({
                  titolo: 'Chiudere la partita?',
                  testo: 'I giocatori escono e non possono più rispondere.',
                  conferma: 'Chiudi la partita',
                }).then(se(() => azione('/chiudi', 'Partita chiusa.')))
              }
            >
              Chiudi la partita
            </button>
          )}
          <button className={secondario} onClick={() => void azione('/risultati')}>
            Salva i risultati
          </button>
          <button
            className={secondario}
            disabled={!io.foglio}
            onClick={() =>
              void chiedi({
                titolo: 'Sostituire le domande con quelle del foglio?',
                testo: `Le domande di questa partita vengono sostituite da quelle del foglio.${daSalvare.current ? ' Si perdono anche le modifiche non ancora salvate.' : ''}`,
                conferma: 'Sostituisci',
              }).then(se(() => azione('/foglio/carica')))
            }
          >
            Carica dal foglio
          </button>
          <button
            className={secondario}
            disabled={!io.foglio}
            onClick={() =>
              void chiedi({
                titolo: 'Riscrivere la scheda Domandev2 del foglio?',
                testo: `Il contenuto attuale della scheda viene sostituito dalle domande di questa partita.${daSalvare.current ? ' Le modifiche non ancora salvate restano fuori.' : ''}`,
                conferma: 'Riscrivi il foglio',
              }).then(se(() => azione('/foglio/salva')))
            }
          >
            Salva nel foglio
          </button>
        </div>
        {!io.foglio && (
          <p className="text-sm">
            Foglio Google non collegato: i pulsanti del foglio si accendono con i secret indicati in
            docs/quiz/LEGGIMI.md.
          </p>
        )}
      </Riquadro>
      {p.stato === 'aperta' && <Regia p={p} />}
    </>
  );
}

function Impostazioni({ p, daSalvare, salvato }: { p: Dettaglio; daSalvare: DaSalvare; salvato: (t: string) => void }) {
  const chiedi = useConferma();
  const [titolo, setTitolo] = useState(p.titolo);
  const [codice, setCodice] = useState(p.codice);
  const [secondi, setSecondi] = useState(p.secondi);
  const [domande, setDomande] = useState<Domanda[]>(p.domande);
  const [errore, setErrore] = useState<string | null>(null);
  const adesso = JSON.stringify({ titolo, codice, secondi, domande });
  const [ultima, setUltima] = useState(adesso);
  const cambiata = adesso !== ultima;
  useEffect(() => {
    daSalvare.current = cambiata;
    if (!cambiata) return;
    // chiudendo o ricaricando la pagina avvisa il browser; dopo "Esci" la domanda è già stata fatta
    const avvisa = (e: BeforeUnloadEvent) => {
      if (daSalvare.current) e.preventDefault();
    };
    addEventListener('beforeunload', avvisa);
    return () => {
      removeEventListener('beforeunload', avvisa);
      daSalvare.current = false;
    };
  }, [cambiata, daSalvare]);
  const cambia = (i: number, d: Partial<Domanda>) => setDomande((x) => x.map((y, k) => (k === i ? { ...y, ...d } : y)));
  const salva = async (e: FormEvent) => {
    e.preventDefault();
    setErrore(null);
    try {
      const r = await api<{ avviso?: string }>(`/api/quiz/admin/partite/${p.id}`, {
        method: 'PUT',
        body: { titolo, codice, secondi, domande },
      });
      setUltima(adesso);
      // a partita già iniziata le domande nuove valgono dopo "Azzera" (change quiz-sicuro)
      salvato(r.avviso ?? 'Partita salvata.');
    } catch (x) {
      setErrore(messaggio(x));
    }
  };
  return (
    <form onSubmit={(e) => void salva(e)} className="grid gap-5">
      <Riquadro titolo="Impostazioni">
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="grid gap-1">
            Titolo
            <input
              value={titolo}
              onChange={(e) => setTitolo(e.currentTarget.value)}
              required
              maxLength={80}
              className={campo}
            />
          </label>
          <label className="grid gap-1">
            Codice della serata
            <input
              value={codice}
              onChange={(e) => setCodice(e.currentTarget.value)}
              minLength={CODICE_MIN}
              maxLength={40}
              className={campo}
            />
          </label>
          <label className="grid gap-1">
            Secondi per domanda
            <input
              type="number"
              min={10}
              max={120}
              value={secondi}
              onChange={(e) => setSecondi(Number(e.currentTarget.value))}
              className={campo}
            />
          </label>
        </div>
        <p className="text-sm">
          Il codice lo date di persona in sala; cambiandolo, chi è entrato con quello vecchio deve rimetterlo.
        </p>
      </Riquadro>
      <Riquadro titolo={`Domande (${domande.length})`}>
        {domande.map((d, i) => (
          <fieldset key={i} className="grid gap-2 rounded-2xl border-2 border-stone-200 p-3">
            <legend className="px-1 font-display font-bold">Domanda {i + 1}</legend>
            <input
              aria-label="Categoria"
              placeholder="Categoria"
              value={d.categoria}
              onChange={(e) => cambia(i, { categoria: e.currentTarget.value })}
              className={campo}
            />
            <textarea
              aria-label="Testo della domanda"
              value={d.testo}
              onChange={(e) => cambia(i, { testo: e.currentTarget.value })}
              className={`${campo} min-h-16 py-2`}
            />
            {[0, 1, 2, 3].map((k) => (
              <label key={k} className="flex items-center gap-2">
                <input
                  type="radio"
                  name={`giusta-${i}`}
                  checked={d.corretta === k}
                  onChange={() => cambia(i, { corretta: k })}
                  aria-label={`Risposta ${k + 1} giusta`}
                  className="size-5"
                />
                <input
                  aria-label={`Risposta ${k + 1}`}
                  value={d.opzioni[k] ?? ''}
                  onChange={(e) => {
                    const o = [...d.opzioni, '', '', '', ''].slice(0, 4);
                    o[k] = e.currentTarget.value;
                    cambia(i, { opzioni: o });
                  }}
                  className={campo}
                />
              </label>
            ))}
            <input
              aria-label="Lo sapevi?"
              placeholder="Lo sapevi? (facoltativo)"
              value={d.nota}
              onChange={(e) => cambia(i, { nota: e.currentTarget.value })}
              className={campo}
            />
            <div className="flex gap-2">
              <button
                type="button"
                className="underline"
                disabled={i === 0}
                onClick={() =>
                  setDomande((x) =>
                    x.map((y, k) => (k === i - 1 ? (x[i] as Domanda) : k === i ? (x[i - 1] as Domanda) : y)),
                  )
                }
              >
                Sposta su
              </button>
              <button
                type="button"
                className="underline text-red-800"
                onClick={() =>
                  void chiedi({
                    titolo: 'Togliere questa domanda?',
                    testo: 'La domanda sparisce quando salvi la partita.',
                    conferma: 'Togli',
                  }).then(se(() => setDomande((x) => x.filter((_, k) => k !== i))))
                }
              >
                Togli
              </button>
            </div>
          </fieldset>
        ))}
        <button
          type="button"
          className={secondario}
          onClick={() =>
            setDomande((x) => [...x, { categoria: '', testo: '', opzioni: ['', ''], corretta: 0, nota: '' }])
          }
        >
          Aggiungi una domanda
        </button>
      </Riquadro>
      <Avviso m={errore ? { testo: errore, errore: true } : null} chiudi={() => setErrore(null)} />
      <button className={`${primario} justify-self-start`}>Salva la partita</button>
    </form>
  );
}

function Regia({ p }: { p: Dettaglio }) {
  const chiedi = useConferma();
  const c = useConnessione<VistaRegia>(`/api/quiz/admin/partite/${p.id}/ws`);
  const v = c.vista;
  const rimasti = useRimasti(v?.domanda?.restaMs, v?.domanda?.indice);
  const link = `${location.origin}${BASE || ''}/#accesso=${encodeURIComponent(p.codice)}`;
  const qr = `data:image/svg+xml;utf8,${encodeURIComponent(renderSVG(link, { border: 2 }))}`;
  if (c.fine === FINE.regia)
    return (
      <Riquadro titolo="Conduzione">
        <p role="alert">Il tuo accesso alla conduzione è stato chiuso. Entra di nuovo per continuare.</p>
        <button className={`${primario} justify-self-start`} onClick={() => location.reload()}>
          Entra di nuovo
        </button>
      </Riquadro>
    );
  if (!v) return <Riquadro titolo="Conduzione">{c.fine ? 'Partita chiusa.' : 'Mi collego alla partita…'}</Riquadro>;
  const prossima = v.indice + 1;
  return (
    <>
      <Riquadro titolo="Conduzione">
        <p role="status">
          Fase: <strong>{v.fase}</strong>, modalità {v.modalita}
          {v.indice >= 0 && `, domanda ${v.indice + 1} di ${v.totaleDomande}`}
          {rimasti !== null && `, ${rimasti} s`}
          {v.fase === 'domanda' && `, ${v.risposteDate} di ${v.giocatori} risposte`}
          {!c.collegato && ' (mi ricollego…)'}
        </p>
        <Avviso m={c.errore ? { testo: c.errore, errore: true } : null} chiudi={c.pulisciErrore} />
        <div className="flex flex-wrap gap-2">
          {v.modalita === 'diretta' && prossima < v.totaleDomande && (
            <button className={primario} onClick={() => c.manda({ tipo: 'lancia', indice: prossima })}>
              {v.indice < 0 ? 'Prima domanda' : 'Prossima domanda'}
            </button>
          )}
          <button
            className={secondario}
            disabled={v.fase !== 'domanda' || v.modalita !== 'diretta'}
            onClick={() => c.manda({ tipo: 'rivela' })}
          >
            Rivela
          </button>
          <button className={secondario} onClick={() => c.manda({ tipo: 'classifica' })}>
            Classifica
          </button>
          <button
            className={secondario}
            onClick={() =>
              void chiedi({
                titolo: 'Mostrare il podio finale?',
                testo: 'Il gioco finisce e lo schermo mostra la classifica.',
                conferma: 'Mostra il podio',
              }).then(se(() => c.manda({ tipo: 'podio' })))
            }
          >
            Podio
          </button>
          {v.fase === 'attesa' && (
            <button
              className={secondario}
              onClick={() => c.manda({ tipo: 'modalita', modalita: v.modalita === 'diretta' ? 'libera' : 'diretta' })}
            >
              {v.modalita === 'diretta' ? 'Passa a modalità libera' : 'Torna alla diretta'}
            </button>
          )}
        </div>
        {v.domanda && (
          <p className="rounded-2xl bg-stone-50 p-3">
            <strong>{v.domanda.testo}</strong> Giusta: {v.domanda.opzioni[v.domanda.corretta ?? 0]}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-4">
          <img src={qr} alt="QR per entrare nel quiz con il codice" className="size-40 rounded-xl bg-white" />
          <div className="grid gap-1 text-sm">
            <p>Il QR contiene il codice: proiettalo solo in sala.</p>
            <a className="underline" href={`${BASE}/schermo`} target="_blank" rel="noreferrer">
              Apri la vista da proiettore
            </a>
          </div>
        </div>
      </Riquadro>
      <Stanza v={v} manda={c.manda} />
    </>
  );
}

function Stanza({ v, manda }: { v: VistaRegia; manda: (m: unknown) => void }) {
  const chiedi = useConferma();
  return (
    <Riquadro titolo={`Stanza (${v.presenti.length} giocatori)`}>
      <ul className="grid gap-2">
        {v.presenti.map((g) => (
          <li key={g.id} className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-stone-200 p-2">
            <Busto valore={g.avatar} dimensione={40} />
            <span className="flex-1 font-semibold">{g.nome}</span>
            <span
              className={`rounded-full px-2 text-sm font-bold ${g.collegato ? 'bg-bosco text-white' : 'bg-stone-200'}`}
            >
              {g.collegato ? 'collegato' : 'scollegato'}
            </span>
            {v.fase === 'domanda' && (
              <span className="text-sm">{g.rispostoOra ? 'ha risposto' : 'deve rispondere'}</span>
            )}
            <span className="font-display font-bold">{g.punti}</span>
            <button
              className="underline"
              onClick={() => {
                const nome = prompt(`Nuovo nome per ${g.nome}`, g.nome);
                if (nome) manda({ tipo: 'rinomina', giocatore: g.id, nome });
              }}
            >
              Rinomina
            </button>
            <button
              className="underline text-red-800"
              onClick={() =>
                void chiedi({
                  titolo: `Togliere ${g.nome} dalla partita?`,
                  testo: 'Da questo telefono non potrà rientrare.',
                  pericolo: true,
                  conferma: 'Togli',
                }).then(se(() => manda({ tipo: 'togli', giocatore: g.id })))
              }
            >
              Togli
            </button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <button
          className={secondario}
          onClick={() =>
            void chiedi({
              titolo: 'Azzerare i punteggi?',
              testo: 'Tutti i punti tornano a zero; i giocatori restano dentro.',
              pericolo: true,
              conferma: 'Azzera',
            }).then(se(() => manda({ tipo: 'azzera' })))
          }
        >
          Azzera i punteggi
        </button>
        <button
          className={`${pulsante} border-2 border-red-800 text-red-800`}
          onClick={() =>
            void chiedi({
              titolo: 'Svuotare la stanza?',
              testo: `Escono tutti i ${v.presenti.length} giocatori.`,
              pericolo: true,
              conferma: 'Svuota la stanza',
            }).then(se(() => manda({ tipo: 'svuota' })))
          }
        >
          Svuota la stanza
        </button>
      </div>
    </Riquadro>
  );
}

function Organizzatori() {
  const chiedi = useConferma();
  const [righe, setRighe] = useState<{ id: number; nome: string; cognome: string; email: string }[] | null>(null);
  const [errore, setErrore] = useState<string | null>(null);
  const carica = () =>
    api<typeof righe>('/api/quiz/admin/organizzatori').then(setRighe, (e: unknown) => setErrore(messaggio(e)));
  useEffect(() => {
    void carica();
  }, []);
  const aggiungi = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    try {
      await api('/api/quiz/admin/organizzatori', { method: 'POST', body: { email: new FormData(form).get('email') } });
      form.reset();
      setErrore(null);
      await carica();
    } catch (x) {
      setErrore(messaggio(x));
    }
  };
  return (
    <Riquadro titolo="Organizzatori del quiz">
      <p>Gli organizzatori entrano qui con il loro account del sito, senza essere nel direttivo.</p>
      <form onSubmit={(e) => void aggiungi(e)} className="flex flex-wrap gap-2">
        <label htmlFor="org-email" className="sr-only">
          Email del socio
        </label>
        <input
          id="org-email"
          name="email"
          type="email"
          required
          placeholder="email del socio"
          className={`${campo} flex-1`}
        />
        <button className={primario}>Nomina</button>
      </form>
      {errore && (
        <p role="alert" className="text-red-800">
          {errore}
        </p>
      )}
      <ul className="grid gap-2">
        {righe?.map((r) => (
          <li key={r.id} className="flex items-center gap-3">
            <span className="flex-1">
              {r.nome} {r.cognome} ({r.email})
            </span>
            <button
              className="underline text-red-800"
              onClick={() =>
                void chiedi({
                  titolo: `Togliere ${r.nome} dagli organizzatori?`,
                  testo: 'Non potrà più entrare nell’area del quiz.',
                  pericolo: true,
                  conferma: 'Togli',
                }).then(se(() => api(`/api/quiz/admin/organizzatori/${r.id}`, { method: 'DELETE' }).then(carica)))
              }
            >
              Togli
            </button>
          </li>
        ))}
      </ul>
    </Riquadro>
  );
}
