import { useEffect, useRef, useState } from 'react';
import { AVATAR_BASE, codificaAvatar, type VistaGiocatore } from '../shared/quiz';
import { TOLLERANZA_MS } from '../shared/quiz/punti';
import {
  ApertoAltrove,
  Codice,
  CodiceCambiato,
  NessunQuiz,
  NonCaricato,
  Schermata,
  usePartita,
  type PartitaAperta,
} from './Accesso';
import { Escursionista } from './Escursionista';
import { FINE, useConnessione, useRimasti } from './connessione';
import { EditorAvatar } from './EditorAvatar';
import { Foglie, Paesaggio, Pillola, Podio, Salita, Segnavia } from './Mondo';
import { leggi, scrivi } from './memoria';
import { condividiStory, creaStory } from './story';
import { impostaMuto, muto, suona, sveglia } from './suoni';

// Telefono del giocatore (spec quiz-serata): codice, ingresso con nome e avatar, tappe, rivelazione, salita,
// podio, meta del prossimo anno e Story.

const LETTERE = ['A', 'B', 'C', 'D'];

export function Giocatore() {
  const { partita, errore, ricarica, ricontrolla } = usePartita();
  if (errore) return <NonCaricato errore={errore} riprova={() => void ricarica()} />;
  if (partita === undefined) return <Schermata>Carico il sentiero…</Schermata>;
  if (partita === null) return <NessunQuiz riprova={() => void ricarica()} />;
  if (!partita.accesso) return <Codice partita={partita} entrato={() => void ricarica()} />;
  return <Partita partita={partita} ricontrolla={() => void ricontrolla()} />;
}

function Partita({ partita, ricontrolla }: { partita: PartitaAperta; ricontrolla: () => void }) {
  const chiave = `tq-quiz-${partita.id}`;
  const gettone = useRef(leggi(chiave));
  const c = useConnessione<VistaGiocatore>(
    `/api/quiz/partite/${partita.id}/ws`,
    () => {
      // ricollegandosi con il gettone si ritrova lo stesso giocatore
      if (gettone.current) c.manda({ tipo: 'entra', nome: '', avatar: '', gettone: gettone.current });
    },
    ricontrolla,
  );

  useEffect(() => {
    if (c.benvenuto) {
      gettone.current = c.benvenuto.gettone;
      scrivi(chiave, c.benvenuto.gettone);
    }
  }, [c.benvenuto, chiave]);

  const { errore, pulisciErrore, vista } = c;
  useEffect(() => {
    // gettone non più valido (stanza svuotata): si rientra da capo, senza mostrare l'errore del rientro automatico
    if (errore === 'Scrivi il tuo nome o un soprannome.' && !vista?.io && gettone.current) {
      scrivi(chiave, null);
      gettone.current = null;
      pulisciErrore();
    }
  }, [errore, vista, pulisciErrore, chiave]);

  if (c.fine === FINE.codice) return <CodiceCambiato ricontrolla={ricontrolla} />;
  if (c.fine === FINE.altrove) return <ApertoAltrove />;
  if (c.fine === FINE.partita)
    return (
      <Schermata>
        <h1 className="font-display text-3xl font-bold">Il quiz è finito</h1>
        <p>Grazie di aver camminato con noi! Ci vediamo alla prossima serata.</p>
      </Schermata>
    );
  if (c.fine === FINE.tolto || c.errore === 'Sei stato tolto da questa partita.')
    return (
      <Schermata>
        <h1 className="font-display text-3xl font-bold">Sei fuori dalla partita</h1>
        <p>L&apos;organizzazione ti ha tolto dalla partita. Se pensi sia un errore, parlane con chi organizza.</p>
      </Schermata>
    );

  const v = c.vista;
  return (
    <div className="mx-auto min-h-dvh max-w-md md:max-w-3xl bg-white font-sans text-inchiostro">
      <Stato collegato={c.collegato} />
      {c.errore && (
        <button
          role="alert"
          onClick={c.pulisciErrore}
          className="fixed inset-x-3 bottom-3 z-20 rounded-2xl bg-inchiostro p-3 text-left font-semibold text-white shadow-lg"
        >
          {c.errore}
        </button>
      )}
      {!v ? (
        <Schermata>Mi collego al sentiero…</Schermata>
      ) : !v.io ? (
        <Ingresso manda={c.manda} titolo={v.titolo} />
      ) : (
        <Fase v={v} manda={c.manda} />
      )}
    </div>
  );
}

function Stato({ collegato }: { collegato: boolean }) {
  const [silenzio, setSilenzio] = useState(muto());
  return (
    <div className="fixed right-3 top-3 z-20 flex gap-2">
      <button
        onClick={() => {
          impostaMuto(!silenzio);
          setSilenzio(!silenzio);
        }}
        className="min-h-9 rounded-full bg-white/90 px-3 text-sm font-bold shadow"
        aria-pressed={!silenzio}
      >
        {silenzio ? 'Suoni spenti' : 'Suoni accesi'}
      </button>
      <span
        role="status"
        className={`min-h-9 content-center rounded-full px-3 text-sm font-bold shadow ${collegato ? 'bg-bosco text-white' : 'bg-sole'}`}
      >
        {collegato ? 'Collegato' : 'Mi ricollego…'}
      </span>
    </div>
  );
}

function Ingresso({ manda, titolo }: { manda: (m: unknown) => void; titolo: string }) {
  const [nome, setNome] = useState('');
  const [avatar, setAvatar] = useState(() => leggi('tq-quiz-avatar') ?? codificaAvatar(AVATAR_BASE));
  return (
    <form
      className="grid gap-4 px-5 pb-8 pt-16"
      onSubmit={(e) => {
        e.preventDefault();
        sveglia();
        suona('passo');
        scrivi('tq-quiz-avatar', avatar);
        manda({ tipo: 'entra', nome, avatar });
      }}
    >
      <p className="font-display text-sm font-bold uppercase tracking-widest text-bosco">{titolo}</p>
      <h1 className="font-display text-3xl font-bold">Prepara il tuo escursionista</h1>
      <label htmlFor="nome" className="font-semibold">
        Nome o soprannome
      </label>
      <input
        id="nome"
        value={nome}
        onChange={(e) => setNome(e.currentTarget.value)}
        required
        maxLength={40}
        autoComplete="nickname"
        className="min-h-12 rounded-2xl border-2 border-stone-300 px-4 text-lg focus:border-bordeaux focus:outline-none"
      />
      <EditorAvatar valore={avatar} cambia={setAvatar} />
      <button className="min-h-14 rounded-2xl bg-bordeaux font-display text-2xl font-bold text-white shadow-lg">
        Mettiti in cammino
      </button>
    </form>
  );
}

function Fase({ v, manda }: { v: VistaGiocatore; manda: (m: unknown) => void }) {
  const io = v.io;
  const fase = v.fase;
  const giusta = io?.risposta?.giusta;
  const prima = useRef<string | null>(null);
  useEffect(() => {
    const segno = `${fase}-${v.domanda?.indice ?? ''}-${giusta ?? ''}`;
    if (prima.current === segno) return;
    prima.current = segno;
    if (giusta === true) suona('giusta');
    else if (giusta === false) suona('sbagliata');
    else if (fase === 'podio') suona('podio');
    else if (fase === 'domanda') suona('passo');
  }, [fase, giusta, v.domanda?.indice]);

  if (!io) return null;
  if (fase === 'attesa') return <Attesa v={v} />;
  if (fase === 'classifica')
    return (
      <div className="entra grid gap-4 px-5 pb-8 pt-16">
        <h1 className="font-display text-3xl font-bold">La salita</h1>
        <p>
          Sei {io.posizione}° con {io.punti} punti.
        </p>
        <Salita righe={v.classifica ?? []} io={io.id} />
      </div>
    );
  if (fase === 'podio') return <Fine v={v} manda={manda} />;
  if (io.finito)
    return (
      <Schermata>
        <h1 className="font-display text-3xl font-bold">Sei arrivato in cima!</h1>
        <p>Hai finito tutte le tappe con {io.punti} punti. Aspetta il podio insieme agli altri.</p>
      </Schermata>
    );
  if (v.domanda) return <Tappa v={v} manda={manda} />;
  return <Attesa v={v} />;
}

function Attesa({ v }: { v: VistaGiocatore }) {
  return (
    <div>
      <Paesaggio altezza={260}>
        {/* tutti in fila sul sentiero: chi entra arriva camminando da sinistra, il proprio saluta */}
        <div className="absolute inset-x-0 bottom-3 flex items-end justify-center gap-1 overflow-hidden px-2">
          {v.compagni
            .filter((c) => c.id !== v.io?.id)
            .slice(-6)
            .map((c) => (
              <div key={c.id} className="arriva">
                <Escursionista valore={c.avatar} posa="fermo" altezza={78} titolo={c.nome} />
              </div>
            ))}
          {v.io && <Escursionista valore={v.io.avatar} posa="saluta" altezza={120} titolo={v.io.nome} />}
        </div>
      </Paesaggio>
      <div className="entra grid gap-3 px-5 py-5 text-center">
        <h1 className="font-display text-3xl font-bold">Ciao {v.io?.nome}!</h1>
        <p className="text-lg">Allaccia gli scarponi: si parte appena gli organizzatori danno il via.</p>
        <p className="font-semibold text-bosco">
          {v.giocatori} {v.giocatori === 1 ? 'escursionista' : 'escursionisti'} in cammino
        </p>
      </div>
    </div>
  );
}

function Tappa({ v, manda }: { v: VistaGiocatore; manda: (m: unknown) => void }) {
  const d = v.domanda;
  const rimasti = useRimasti(d?.restaMs, d?.indice);
  // in libera nessuno chiude la domanda agli altri: a tempo finito si chiede la schermata aggiornata, con la risposta e
  // "Prossima tappa". Rimandare la stessa meta non cambia niente e il server risponde con la vista (change quiz-senza-intoppi)
  const attesa = v.modalita === 'libera' && !v.io?.risposta ? d?.restaMs : null;
  const meta = v.io?.meta ?? '';
  useEffect(() => {
    if (attesa == null) return;
    const t = setTimeout(() => manda({ tipo: 'meta', testo: meta }), attesa + TOLLERANZA_MS + 200);
    return () => clearTimeout(t);
  }, [attesa, d?.indice]);
  // ultimo punto raggiunto sulla barra: dopo la risposta il tempo può non arrivare più, l'escursionista resta lì
  const ultimo = useRef({ indice: -1, avanti: 0 });
  if (d && rimasti !== null) ultimo.current = { indice: d.indice, avanti: 1 - rimasti / v.secondi };
  if (!d || !v.io) return null;
  const mia = v.io.risposta;
  const svelata = d.corretta !== undefined;
  const sole = rimasti === null ? (svelata ? 0 : null) : rimasti / v.secondi;
  const libera = v.modalita === 'libera';
  // posa dell'escursionista sulla barra del tempo: cammina, accelera negli ultimi 5 secondi, si siede dopo la risposta;
  // alla rivelazione salta se ha indovinato, si gratta la testa se ha sbagliato
  const posa = svelata
    ? mia?.giusta
      ? 'salta'
      : 'gratta'
    : mia
      ? 'siede'
      : rimasti !== null && rimasti <= 5
        ? 'veloce'
        : 'cammina';
  const avanti =
    rimasti !== null ? 1 - rimasti / v.secondi : ultimo.current.indice === d.indice ? ultimo.current.avanti : 0;
  return (
    <div className="relative">
      {svelata && mia?.giusta && <Foglie />}
      <Paesaggio sole={sole} altezza={210}>
        <div className="flex items-center justify-between p-4 pr-44">
          <Pillola>
            <Segnavia />
            Tappa {d.indice + 1} di {v.totaleDomande}
          </Pillola>
        </div>
        {rimasti !== null && (
          <div className="absolute bottom-24 left-4">
            <Pillola scura>{rimasti} s</Pillola>
          </div>
        )}
        {/* tempo passato: il proprio escursionista cammina lungo il sentiero */}
        <div className="absolute inset-x-8 bottom-4 h-2 rounded-full bg-white/50" aria-hidden="true">
          <div
            className="h-2 rounded-full bg-sole"
            style={{ width: `${avanti * 100}%`, transition: 'width 1s linear' }}
          />
          <div
            className="absolute bottom-0"
            style={{ left: `calc(${avanti * 100}% - 24px)`, transition: 'left 1s linear' }}
          >
            <Escursionista valore={v.io.avatar} posa={posa} altezza={82} />
          </div>
        </div>
      </Paesaggio>
      <div className="grid gap-3 px-5 py-5">
        {d.categoria && (
          <p className="font-display text-sm font-bold uppercase tracking-widest text-bosco">{d.categoria}</p>
        )}
        <h1 className="font-display text-2xl font-bold leading-tight">{d.testo}</h1>
        <div className="grid gap-2.5 md:grid-cols-2">
          {d.opzioni.map((o, i) => {
            const scelta = mia?.scelta === i;
            const esatta = svelata && d.corretta === i;
            const colore = esatta
              ? 'border-bosco bg-bosco text-white'
              : svelata && scelta
                ? 'border-red-700 bg-red-700 text-white'
                : scelta
                  ? 'border-bordeaux bg-bordeaux text-white'
                  : 'border-stone-200 bg-white';
            return (
              <button
                key={i}
                disabled={mia !== null || svelata}
                aria-pressed={scelta}
                onClick={() => {
                  sveglia();
                  manda({ tipo: 'rispondi', domanda: d.indice, scelta: i });
                }}
                className={`flex min-h-14 items-center gap-3 rounded-2xl border-2 py-2 pl-2 pr-3 text-left text-lg font-semibold transition active:scale-[.97] ${colore} ${
                  mia !== null && !scelta && !esatta ? 'opacity-60' : ''
                }`}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white font-display text-lg font-bold text-bordeaux">
                  {LETTERE[i]}
                </span>
                <span className="flex-1">{o}</span>
                {esatta && <span className="font-display text-sm font-bold">giusta</span>}
                {d.distribuzione && (
                  // senza schermo comune ognuno vede quante persone hanno scelto ogni risposta
                  <span className="rounded-full bg-white/90 px-2 font-display text-sm font-bold text-inchiostro">
                    {d.distribuzione[i] ?? 0}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {svelata ? (
          <div className="entra grid gap-2 rounded-2xl bg-stone-50 p-4">
            <p className="font-display text-2xl font-bold">
              {mia?.giusta ? `Bravo! +${mia.punti} punti` : mia ? 'Sentiero sbagliato!' : 'Tempo scaduto!'}
            </p>
            {d.nota && (
              <p>
                <strong>Lo sapevi?</strong> {d.nota}
              </p>
            )}
            <p className="text-sm text-stone-600">
              Totale {v.io.punti} punti, sei {v.io.posizione}°
            </p>
            {libera && (
              <button
                onClick={() => manda({ tipo: 'prossima' })}
                className="min-h-12 rounded-2xl bg-bordeaux font-display text-xl font-bold text-white"
              >
                Prossima tappa
              </button>
            )}
          </div>
        ) : (
          mia && <p className="text-center text-stone-700">Risposta inviata! Aspetta la rivelazione in cima.</p>
        )}
      </div>
    </div>
  );
}

function Fine({ v, manda }: { v: VistaGiocatore; manda: (m: unknown) => void }) {
  const io = v.io;
  const [meta, setMeta] = useState(io?.meta ?? '');
  const [storyFallita, setStoryFallita] = useState(false);
  const [story, setStory] = useState<string | null>(null);
  const avatar = useRef<HTMLDivElement>(null);
  if (!io) return null;
  // lo dice il server: a connessione chiusa la meta non è ancora salvata
  const salvata = io.meta !== '' && io.meta === meta.trim();
  const mio = v.riconoscimenti?.find((r) => r.giocatore === io.id);
  return (
    <div className="relative grid gap-4 px-5 pb-8 pt-16">
      <Foglie />
      <h1 className="font-display text-3xl font-bold">Siamo in vetta!</h1>
      <Podio righe={v.classifica ?? []} riconoscimenti={v.riconoscimenti ?? []} />
      <div className="flex items-center gap-3 rounded-2xl bg-sole/25 p-3" ref={avatar}>
        <Escursionista valore={io.avatar} posa="mappa" altezza={120} sfondo />
        <p className="text-lg">
          <strong>{io.nome}</strong>: {io.posizione}° con {io.punti} punti
          {mio ? `, ${mio.titolo}` : ''}
        </p>
      </div>
      <form
        className="grid gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          manda({ tipo: 'meta', testo: meta });
        }}
      >
        <label htmlFor="meta" className="font-semibold">
          Dove vorresti camminare il prossimo anno?
        </label>
        <textarea
          id="meta"
          value={meta}
          maxLength={300}
          onChange={(e) => setMeta(e.currentTarget.value)}
          className="min-h-20 rounded-2xl border-2 border-stone-300 p-3 focus:border-bordeaux focus:outline-none"
        />
        <button className="min-h-12 rounded-2xl bg-bosco font-display text-xl font-bold text-white">
          {salvata ? 'Meta salvata' : 'Salva la meta'}
        </button>
      </form>
      <button
        onClick={() => {
          setStoryFallita(false);
          void (async () => {
            const b = await creaStory({
              titolo: v.titolo,
              nome: io.nome,
              posizione: io.posizione,
              punti: io.punti,
              riconoscimento: mio?.titolo,
              avatar: avatar.current?.querySelector('svg') ?? null,
            });
            setStory(URL.createObjectURL(b));
            await condividiStory(b);
          })().catch(() => setStoryFallita(true));
        }}
        className="min-h-12 rounded-2xl bg-bordeaux font-display text-xl font-bold text-white"
      >
        Scarica la tua Story
      </button>
      {storyFallita && (
        <p role="alert" className="font-semibold text-red-800">
          Non sono riuscito a creare la Story. Riprova, oppure fai uno screenshot di questa pagina.
        </p>
      )}
      {story && <img src={story} alt="La tua Story del quiz" className="mx-auto w-40 rounded-xl shadow" />}
    </div>
  );
}
