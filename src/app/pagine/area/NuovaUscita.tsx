import { migliaia } from '../../../shared/formatta';
import { quandoApre, romaInUtc, utcInRoma } from '../../../shared/apertura';
import { leggiPercorso } from '../../../shared/percorso';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useConferma } from '../../componenti/Conferma';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import {
  classifica,
  dataPrevista,
  durataDa,
  NOMI_DIFFICOLTA,
  ore as oreDa,
  percorsi,
  RITROVI,
  type Percorso,
  type UscitaNota,
} from '../../../shared/assistente';
import type { Blocco } from '../../../shared/blocchi';
import { api, ErroreApi } from '../../api';
import { Blocchi } from '../../componenti/Blocchi';
import { Icona } from '../../componenti/Icona';
import { Messaggio } from '../../componenti/Pagina';
import { dataIt, oggiRoma } from '../../date';
import type { EventoPubblico } from '../../tipi';
import { CHIAVE_NUOVA_USCITA, dimenticaNuovaUscita } from './bozza-locale';
import { daCompletare, modello } from './editor-util';

// Percorso "Nuova uscita" a 4 passi (change uscite-guidate, spec gestione-direttivo): da dove parti, quando e dove,
// iscrizioni, pagina e anteprima. Lo stesso componente, aperto sul secondo passo, modifica un'uscita esistente.

type Partenza = 'scheda' | 'rifai' | 'zero';
type Coda = 'no' | 'tutti' | 'soci';

export interface Lavoro {
  partenza: Partenza | null;
  /** nome della scheda tecnica o id dell'uscita da rifare */
  scelta: string;
  tipo: 'escursione' | 'evento';
  titolo: string;
  data: string;
  ora: string;
  ritrovo: string;
  difficolta: string;
  km: string;
  dislivello: string;
  durata: string;
  quota_max: string;
  quota_min: string;
  /** località di partenza del sentiero, dalla scheda tecnica */
  inizio: string;
  /** descrizione lunga del percorso, per la pagina */
  percorso: string;
  /** descrizione breve, nel calendario */
  descrizione: string;
  posti: string;
  aperto_non_soci: boolean;
  lista_attesa: Coda;
  conferma_subentro: boolean;
  prezzo: string;
  scadenza: string;
  /** nome e telefono per il giorno dell'uscita, solo agli iscritti (change giorno-uscita-zaino) */
  contatto_giorno: string;
  /** apertura delle iscrizioni in ora italiana, "AAAA-MM-GGTHH:MM" (change avvisami-iscrizioni) */
  iscrizioni_dal: string;
  /** box del percorso (change uscita-dalle-box); la località di partenza è `inizio` */
  ora_partenza: string;
  rientro: string;
  traccia: string;
  pagina: Blocco[] | null;
  /** passo a cui si era arrivati, per riprendere da lì */
  passo?: number;
}

const VUOTO: Lavoro = {
  partenza: null,
  scelta: '',
  tipo: 'escursione',
  titolo: '',
  data: '',
  ora: '',
  ritrovo: '',
  difficolta: '',
  km: '',
  dislivello: '',
  durata: '',
  quota_max: '',
  quota_min: '',
  inizio: '',
  percorso: '',
  descrizione: '',
  posti: '',
  aperto_non_soci: false,
  lista_attesa: 'no',
  conferma_subentro: false,
  prezzo: '',
  scadenza: '',
  contatto_giorno: '',
  iscrizioni_dal: '',
  ora_partenza: '',
  rientro: '',
  traccia: '',
  pagina: null,
};

function leggiSalvato(): Lavoro | null {
  try {
    const v = JSON.parse(localStorage.getItem(CHIAVE_NUOVA_USCITA) ?? 'null') as Partial<Lavoro> | null;
    return v && typeof v === 'object' && v.partenza ? { ...VUOTO, ...v } : null;
  } catch {
    return null;
  }
}

const NOMI_PASSI = ['Da dove parti', 'Quando e dove', 'Iscrizioni', 'Pagina e anteprima'];
const LIVELLI = [...new Set(Object.values(NOMI_DIFFICOLTA))];
const testoDi = (v: string | number | null | undefined) => (v === null || v === undefined || v === 0 ? '' : String(v));
const messaggioDi = (e: unknown) => (e instanceof ErroreApi ? e.message : 'Errore di rete');
/** Due giorni prima dell'uscita: la scadenza proposta. */
const dueGiorniPrima = (data: string) => {
  const d = new Date(`${data}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 2);
  return d.toISOString().slice(0, 10);
};

/** Dati di un'uscita esistente, come li modifica il percorso. */
function daEvento(e: EventoPubblico): Lavoro {
  return {
    ...VUOTO,
    partenza: 'zero',
    tipo: e.tipo,
    titolo: e.titolo,
    data: e.data,
    ora: testoDi(e.ora),
    ritrovo: testoDi(e.ritrovo),
    difficolta: testoDi(e.difficolta),
    km: testoDi(e.km),
    dislivello: testoDi(e.dislivello),
    // la durata salvata è in ore di cammino (change wrapped-dal-sito)
    durata: e.ore ? durataDa(e.ore) : '',
    descrizione: testoDi(e.descrizione),
    posti: testoDi(e.posti),
    aperto_non_soci: !!e.aperto_non_soci,
    lista_attesa: e.lista_attesa ?? 'no',
    conferma_subentro: !!e.conferma_subentro,
    prezzo: testoDi(e.prezzo),
    scadenza: testoDi(e.scadenza),
    contatto_giorno: testoDi(e.contatto_giorno),
    iscrizioni_dal: utcInRoma(e.iscrizioni_dal),
    ...(() => {
      const p = leggiPercorso(e.percorso_dati);
      return { inizio: p.partenza, ora_partenza: p.ora_partenza, rientro: p.rientro, traccia: p.traccia };
    })(),
  };
}

/** Pagina di un'uscita già fatta, pronta per la nuova: senza racconto e foto della volta scorsa. */
function paginaDaRifare(blocchi: Blocco[]): Blocco[] {
  return structuredClone(blocchi).map((b) => {
    if (b.tipo === 'galleria' && /uscita|evento/i.test(b.nome ?? '')) return { ...b, foto: [] };
    if (b.tipo === 'testo' && /racconto/i.test(b.nome ?? '')) return { ...b, testo: '' };
    return b;
  });
}

interface DatiAssistente {
  schede: { configurato: boolean; messaggio?: string; righe: Record<string, string>[] };
  uscite: UscitaNota[];
}

export function NuovaUscita() {
  const { id } = useParams();
  const modifica = id ? Number(id) : null;
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [cerca, setCerca] = useSearchParams();
  const chiedi = useConferma();
  const [lavoro, setLavoro] = useState<Lavoro>(VUOTO);
  const [pronto, setPronto] = useState(!!modifica);
  const [daRiprendere, setDaRiprendere] = useState<Lavoro | null>(() => (modifica ? null : leggiSalvato()));
  const [provato, setProvato] = useState(false);
  const [msg, setMsg] = useState('');
  const [salvo, setSalvo] = useState(false);

  // tutte le uscite del pannello: per "Rifai", per i ritrovi recenti e per l'uscita da modificare
  const tutte = useQuery({
    queryKey: ['admin', 'eventi', true],
    queryFn: () => api<EventoPubblico[]>('/api/admin/eventi?passate=1'),
  });
  const esistente = modifica ? tutte.data?.find((e) => e.id === modifica) : undefined;
  // il modulo si riempie con i dati del server una volta sola: svuotare il titolo per riscriverlo non deve
  // riportare indietro le altre modifiche
  const riempito = useRef(false);
  useEffect(() => {
    if (!esistente || riempito.current) return;
    riempito.current = true;
    setLavoro(daEvento(esistente));
  }, [esistente]);

  // senza un lavoro da riprendere si parte subito
  useEffect(() => {
    if (!modifica && !daRiprendere) setPronto(true);
  }, [modifica, daRiprendere]);

  const minimo = modifica ? 2 : 1;
  const richiesto = Number(cerca.get('passo')) || minimo;
  const voluto = Math.min(4, Math.max(minimo, !modifica && !lavoro.partenza ? 1 : richiesto));
  // un indirizzo con ?passo=4 non salta i passi con dati mancanti: si apre il primo da completare
  let passo = voluto;
  for (let n = minimo; n < voluto; n++)
    if (erroriDel(n, lavoro, !modifica).length) {
      passo = n;
      break;
    }

  // il lavoro resta sul dispositivo a ogni modifica, finché non viene salvato
  useEffect(() => {
    if (modifica || !pronto || !lavoro.partenza) return;
    try {
      localStorage.setItem(CHIAVE_NUOVA_USCITA, JSON.stringify({ ...lavoro, passo }));
    } catch {
      // spazio pieno o navigazione privata: si continua senza copia
    }
  }, [lavoro, modifica, pronto, passo]);
  const cambia = (x: Partial<Lavoro>) => setLavoro((l) => ({ ...l, ...x }));

  const errori = erroriDel(passo, lavoro, !modifica);
  const vai = (n: number) => {
    if (n > passo && errori.length) {
      setProvato(true);
      return;
    }
    setProvato(false);
    setMsg('');
    if (n >= 3 && !lavoro.scadenza && lavoro.data) cambia({ scadenza: dueGiorniPrima(lavoro.data) });
    if (n === 4 && !modifica && !lavoro.pagina)
      cambia({
        pagina: modello(lavoro.tipo, {
          durata: lavoro.durata || undefined,
          quota_max: lavoro.quota_max || undefined,
          quota_min: lavoro.quota_min || undefined,
          // la descrizione del percorso è quella della scheda o, da zero, la descrizione scritta nelle box
          percorso: lavoro.percorso || lavoro.descrizione || undefined,
          partenza: lavoro.inizio || undefined,
          ritrovo: lavoro.ritrovo || undefined,
          ora: lavoro.ora || undefined,
          ora_partenza: lavoro.ora_partenza || undefined,
          rientro: lavoro.rientro || undefined,
          traccia: lavoro.traccia || undefined,
        }),
      });
    setCerca({ passo: String(n) });
    window.scrollTo({ top: 0 });
  };

  const salva = async (bozza: boolean, poiEditor = false) => {
    const l = lavoro;
    // data, ora o ritrovo cambiati su un'uscita pubblicata: parte un'email a iscritti e lista d'attesa, quindi si
    // chiede prima (change conferme-azioni-irreversibili)
    const persone = esistente ? esistente.iscritti + (esistente.in_attesa ?? 0) : 0;
    const cambiati =
      !!esistente &&
      (l.data !== esistente.data || l.ora !== testoDi(esistente.ora) || l.ritrovo !== testoDi(esistente.ritrovo));
    if (
      cambiati &&
      persone > 0 &&
      !bozza &&
      !esistente?.bozza &&
      l.data >= oggiRoma() &&
      !(await chiedi({
        titolo: 'Salvare e avvisare gli iscritti?',
        testo: `Hai cambiato data, ora o ritrovo: ${persone === 1 ? 'la persona iscritta riceverà' : `le ${persone} persone iscritte o in lista d'attesa riceveranno`} subito un'email con i dati nuovi. Una volta partita non si può ritirare.`,
        conferma: 'Salva e avvisa',
        spunta: true,
      }))
    )
      return;
    setSalvo(true);
    setMsg('');
    try {
      const r = await api<{ ok: boolean; id: number; avvisati?: number }>('/api/admin/eventi', {
        method: 'POST',
        body: {
          id: modifica ?? undefined,
          titolo: l.titolo,
          tipo: l.tipo,
          data: l.data,
          ora: l.ora,
          ritrovo: l.ritrovo,
          difficolta: l.tipo === 'escursione' ? l.difficolta : '',
          km: l.tipo === 'escursione' ? l.km : '',
          dislivello: l.tipo === 'escursione' ? l.dislivello : '',
          // ore di cammino per il foglio Wrapped (change wrapped-dal-sito)
          ore: l.tipo === 'escursione' && l.durata ? (oreDa(l.durata) ?? '') : '',
          descrizione: l.descrizione,
          posti: l.posti,
          aperto_non_soci: l.aperto_non_soci,
          lista_attesa: l.lista_attesa,
          conferma_subentro: l.conferma_subentro,
          prezzo: l.tipo === 'evento' ? l.prezzo : '',
          scadenza: l.scadenza,
          contatto_giorno: l.contatto_giorno,
          iscrizioni_dal: l.iscrizioni_dal,
          percorso_dati:
            l.tipo === 'escursione'
              ? { partenza: l.inizio, ora_partenza: l.ora_partenza, rientro: l.rientro, traccia: l.traccia }
              : undefined,
          bozza,
          pagina: modifica ? undefined : (l.pagina ?? undefined),
        },
      });
      if (!modifica) dimenticaNuovaUscita();
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['admin', 'eventi'] }),
        qc.invalidateQueries({ queryKey: ['eventi'] }),
        qc.invalidateQueries({ queryKey: ['bozza'] }),
      ]);
      const nuovoId = r.id || modifica;
      if (poiEditor && nuovoId) void navigate(`/area/direttivo/uscite/${nuovoId}/pagina`);
      else
        void navigate('/area/direttivo/uscite', {
          state: {
            fatto: bozza
              ? 'Uscita salvata come bozza: la vedete solo voi del direttivo.'
              : modifica
                ? // data, ora o ritrovo cambiati: email agli iscritti (change avvisi-email-iscritti)
                  r.avvisati
                  ? `Modifiche salvate. ${r.avvisati === 1 ? "L'iscritto riceverà" : `${r.avvisati} persone riceveranno`} un'email con data, ora e ritrovo aggiornati.`
                  : 'Modifiche salvate.'
                : 'Uscita pubblicata: è nel calendario e i soci possono iscriversi.',
          },
        });
    } catch (e) {
      setMsg(messaggioDi(e));
      setSalvo(false);
    }
  };

  if (modifica && !esistente)
    return tutte.isError ? (
      <Messaggio testo={tutte.error.message} />
    ) : tutte.data ? (
      <Messaggio testo="Uscita non trovata." />
    ) : (
      <p className="meta">Caricamento…</p>
    );

  if (!pronto && daRiprendere)
    return (
      <div className="card nu">
        <h2>Riprendi l&apos;uscita che stavi preparando?</h2>
        <p>
          Su questo dispositivo c&apos;è un&apos;uscita non ancora salvata
          {daRiprendere.titolo ? (
            <>
              : <b>{daRiprendere.titolo}</b>
            </>
          ) : null}
          {daRiprendere.data ? `, ${dataIt(daRiprendere.data)}` : ''}.
        </p>
        <div className="nu-piede">
          <button
            type="button"
            className="btn sec"
            onClick={() => {
              dimenticaNuovaUscita();
              setDaRiprendere(null);
              setCerca({});
            }}
          >
            Ricomincia da capo
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setLavoro(daRiprendere);
              setDaRiprendere(null);
              setPronto(true);
              setCerca({ passo: String(daRiprendere.passo ?? 1) });
            }}
          >
            Riprendi
          </button>
        </div>
      </div>
    );

  const passi = (
    <ol className="nu-passi" aria-label="Passi">
      {NOMI_PASSI.map((nome, i) => {
        const n = i + 1;
        const stato = n === passo ? 'on' : n < passo ? 'fatto' : '';
        return (
          <li key={nome} className={stato} aria-current={n === passo ? 'step' : undefined}>
            <span className="n">{n < passo ? '✓' : n}</span>
            <span className="nome">{nome}</span>
          </li>
        );
      })}
    </ol>
  );

  return (
    <div className="card nu">
      <div className="nu-testa">
        <Link className="btn sec pic" to="/area/direttivo/uscite">
          ← Uscite
        </Link>
        <h2>{modifica ? `Modifica: ${esistente?.titolo ?? ''}` : 'Nuova uscita'}</h2>
        {!modifica && lavoro.partenza && (
          <span className="meta nu-salvata">Salvata su questo dispositivo: se chiudi, riprendi da qui</span>
        )}
      </div>
      {passi}
      {passo === 1 && <Passo1 l={lavoro} cambia={cambia} uscite={tutte.data ?? []} />}
      {passo === 2 && <Passo2 l={lavoro} cambia={cambia} uscite={tutte.data ?? []} errori={provato ? errori : []} />}
      {passo === 3 && <Passo3 l={lavoro} cambia={cambia} errori={provato ? errori : []} />}
      {passo === 4 && <Passo4 l={lavoro} cambia={cambia} vai={vai} modifica={modifica} />}
      {provato && errori.length > 0 && passo < 4 && <Messaggio testo={errori[0]?.[1] ?? ''} />}
      {msg && <Messaggio testo={msg} />}
      <div className="nu-piede">
        {passo > minimo && (
          <button type="button" className="btn sec" onClick={() => vai(passo - 1)}>
            Indietro
          </button>
        )}
        <span className="nu-spazio" />
        {passo < 4 ? (
          <button type="button" className="btn" onClick={() => vai(passo + 1)}>
            Avanti: {NOMI_PASSI[passo]?.toLowerCase()}
          </button>
        ) : modifica ? (
          <>
            {!!esistente?.bozza && (
              <button type="button" className="btn sec" disabled={salvo} onClick={() => void salva(true)}>
                Salva la bozza
              </button>
            )}
            <button type="button" className="btn" disabled={salvo} onClick={() => void salva(false)}>
              {esistente?.bozza ? 'Salva e pubblica' : 'Salva le modifiche'}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn sec" disabled={salvo} onClick={() => void salva(true)}>
              Salva come bozza
            </button>
            <button type="button" className="btn" disabled={salvo} onClick={() => void salva(false)}>
              Pubblica l&apos;uscita
            </button>
          </>
        )}
      </div>
      {passo === 4 && !modifica && (
        <p className="meta nu-nota">
          Pubblicata, compare subito nel calendario e i soci possono iscriversi. In bozza la vedete solo voi del
          direttivo.{' '}
          <button type="button" className="link" disabled={salvo} onClick={() => void salva(true, true)}>
            Salva come bozza e apri l&apos;editor della pagina
          </button>
        </p>
      )}
    </div>
  );
}

/** Errori che impediscono di andare avanti: [campo, messaggio]. */
export function erroriDel(passo: number, l: Lavoro, nuova: boolean): [string, string][] {
  const e: [string, string][] = [];
  if (passo === 1) {
    if (!l.partenza) e.push(['partenza', 'Scegli da dove partire.']);
    else if (l.partenza === 'scheda' && !l.scelta) e.push(['scelta', 'Scegli una scheda tecnica.']);
    else if (l.partenza === 'rifai' && !l.scelta) e.push(['scelta', "Scegli l'uscita da rifare."]);
  }
  if (passo === 2) {
    if (!l.titolo.trim()) e.push(['titolo', 'Manca il titolo.']);
    if (!l.data) e.push(['data', 'Manca la data.']);
    else if (nuova && l.data < oggiRoma()) e.push(['data', 'La data è già passata.']);
  }
  if (passo === 3) {
    if (l.scadenza && l.data && l.scadenza > l.data)
      e.push(['scadenza', "Le iscrizioni devono chiudersi entro il giorno dell'uscita."]);
    // l'apertura deve venire prima della chiusura (change avvisami-iscrizioni)
    const apre = l.iscrizioni_dal.slice(0, 10);
    if (apre && l.data && apre > l.data)
      e.push(['iscrizioni_dal', "Le iscrizioni devono aprirsi prima del giorno dell'uscita."]);
    else if (apre && l.scadenza && apre > l.scadenza)
      e.push(['iscrizioni_dal', 'Le iscrizioni devono aprirsi prima della scadenza.']);
  }
  return e;
}

const erroreDi = (errori: [string, string][], campo: string) => errori.find(([c]) => c === campo)?.[1];

function Campo({
  id,
  etichetta,
  aiuto,
  errore,
  children,
}: {
  id: string;
  etichetta: string;
  aiuto?: string;
  errore?: string;
  children: ReactNode;
}) {
  return (
    <div className={'nu-campo' + (errore ? ' con-errore' : '')}>
      <label htmlFor={id}>{etichetta}</label>
      {children}
      {errore ? (
        <span className="nu-errore" id={`${id}-errore`}>
          {errore}
        </span>
      ) : (
        aiuto && <span className="meta nu-aiuto">{aiuto}</span>
      )}
    </div>
  );
}

// ---------- passo 1: da dove parti ----------

function Passo1({ l, cambia, uscite }: { l: Lavoro; cambia: (x: Partial<Lavoro>) => void; uscite: EventoPubblico[] }) {
  const [testo, setTesto] = useState('');
  const [errore, setErrore] = useState('');
  const ultimaScelta = useRef(0);
  const assistente = useQuery({
    queryKey: ['admin', 'assistente'],
    queryFn: () => api<DatiAssistente>('/api/admin/assistente'),
  });
  const schede = assistente.data?.schede;
  const conSchede = !!schede?.configurato && !schede.messaggio;
  const oggi = oggiRoma();
  const righe = schede?.righe;
  const lista = useMemo(() => percorsi(righe ?? []), [righe]);
  const usciteNote = assistente.data?.uscite;
  const proposte = useMemo(
    () =>
      classifica(
        lista,
        usciteNote ?? [],
        { data: l.data || dataPrevista(oggi), difficolta: 0, disl: 0, ore: 0, ritrovo: '', escludiRecenti: false },
        oggi,
      ),
    [lista, usciteNote, l.data, oggi],
  );
  const passate = useMemo(() => {
    const viste = new Set<string>();
    return uscite
      .filter((e) => e.data < oggi && !e.bozza)
      .filter((e) => {
        const k = e.titolo.trim().toLowerCase();
        if (viste.has(k)) return false;
        viste.add(k);
        return true;
      });
  }, [uscite, oggi]);
  const cerca = testo.trim().toLowerCase();

  const scegliScheda = (p: Percorso) =>
    cambia({
      scelta: p.nome,
      tipo: 'escursione',
      titolo: p.nome,
      difficolta: (p.livello && NOMI_DIFFICOLTA[p.livello]) || p.difficolta.slice(0, 20),
      km: testoDi(p.km),
      dislivello: testoDi(p.disl),
      durata: p.durata,
      quota_max: testoDi(p.quotaMax),
      quota_min: '',
      ritrovo: p.ritrovoNome || p.ritrovo,
      inizio: p.partenza,
      percorso: p.descrizione,
      descrizione: p.descrizione.split(/(?<=[.!?])\s/)[0]?.slice(0, 300) ?? '',
      pagina: null,
    });
  const scegliUscita = async (e: EventoPubblico) => {
    setErrore('');
    // con due clic rapidi vale l'ultima uscita scelta, anche se la sua risposta arriva prima dell'altra
    const mio = ++ultimaScelta.current;
    try {
      const { blocchi } = await api<{ blocchi: Blocco[] }>(`/api/admin/eventi/${e.id}/bozza`);
      if (mio !== ultimaScelta.current) return;
      const dati = blocchi.find((b) => b.tipo === 'dati');
      cambia({
        ...daEvento(e),
        partenza: 'rifai',
        scelta: String(e.id),
        data: '',
        scadenza: '',
        iscrizioni_dal: '',
        contatto_giorno: '',
        durata: dati?.tipo === 'dati' ? dati.durata : '',
        quota_max: dati?.tipo === 'dati' ? dati.quota_max : '',
        quota_min: dati?.tipo === 'dati' ? dati.quota_min : '',
        pagina: blocchi.length ? paginaDaRifare(blocchi) : null,
      });
    } catch (err) {
      if (mio === ultimaScelta.current) setErrore(messaggioDi(err));
    }
  };
  const scegli = (p: Partenza) => {
    if (p === l.partenza) return;
    cambia(p === 'zero' ? { ...VUOTO, partenza: 'zero', tipo: l.tipo } : { partenza: p, scelta: '' });
  };

  return (
    <>
      <h3 className="nu-domanda">Da dove partiamo?</h3>
      <p className="meta">
        Scegli una base: il sito compila per te tutto quello che sa già. Potrai cambiare ogni cosa nei passi successivi.
      </p>
      <div className="nu-scelte" role="radiogroup" aria-label="Da dove parti">
        {conSchede && (
          <Scelta
            on={l.partenza === 'scheda'}
            icona="montagna"
            titolo="Da una scheda tecnica"
            testo="Difficoltà, dislivello, durata e descrizione presi dal foglio delle schede tecniche."
            scegli={() => scegli('scheda')}
          />
        )}
        <Scelta
          on={l.partenza === 'rifai'}
          icona="calendario"
          titolo="Rifai un'uscita già fatta"
          testo="Copia dati e pagina di un'uscita passata. Data e iscritti partono da zero."
          scegli={() => scegli('rifai')}
        />
        <Scelta
          on={l.partenza === 'zero'}
          icona="idea"
          titolo="Da zero"
          testo="Una pagina con il modello di sempre: foto, dati, necessario, percorso."
          scegli={() => scegli('zero')}
        />
      </div>
      {l.partenza === 'zero' && (
        <div className="interruttore" role="radiogroup" aria-label="Tipo di uscita">
          {(['escursione', 'evento'] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={l.tipo === t}
              className={l.tipo === t ? 'on' : ''}
              onClick={() => cambia({ tipo: t, pagina: null })}
            >
              {t === 'escursione' ? 'Escursione' : 'Evento (cena, serata…)'}
            </button>
          ))}
        </div>
      )}
      {(l.partenza === 'scheda' || l.partenza === 'rifai') && (
        <>
          <label htmlFor="nu-cerca" className="nu-nascosta">
            Cerca
          </label>
          <input
            id="nu-cerca"
            type="search"
            className="nu-cerca"
            placeholder={l.partenza === 'scheda' ? 'Cerca un percorso…' : "Cerca un'uscita passata…"}
            value={testo}
            onChange={(e) => setTesto(e.target.value)}
          />
          {errore && <Messaggio testo={errore} />}
          <ul className="nu-elenco" role="listbox" aria-label={l.partenza === 'scheda' ? 'Schede tecniche' : 'Uscite'}>
            {l.partenza === 'scheda'
              ? proposte
                  .filter((p) => !cerca || p.nome.toLowerCase().includes(cerca))
                  .slice(0, cerca ? 30 : 8)
                  .map((p) => (
                    <Voce
                      key={p.nome}
                      on={l.scelta === p.nome}
                      titolo={p.nome}
                      dati={[p.difficolta, p.lunghezza, p.dislivello && `${p.dislivello} D+`, p.durata, p.ritrovoNome]}
                      punti={p.punteggio}
                      nota={
                        p.inProgramma
                          ? `già in programma il ${dataIt(p.inProgramma)}`
                          : (p.pro[0] ?? (p.ultimaData ? `ultima volta il ${dataIt(p.ultimaData)}` : ''))
                      }
                      scegli={() => scegliScheda(p)}
                    />
                  ))
              : passate
                  .filter((e) => !cerca || e.titolo.toLowerCase().includes(cerca))
                  .slice(0, cerca ? 30 : 8)
                  .map((e) => (
                    <Voce
                      key={e.id}
                      on={l.scelta === String(e.id)}
                      titolo={e.titolo}
                      dati={[
                        e.difficolta,
                        e.km ? `${e.km} km` : '',
                        e.dislivello ? `${migliaia(e.dislivello)} m D+` : '',
                        e.ha_pagina ? 'con pagina' : '',
                      ]}
                      nota={`fatta il ${dataIt(e.data)}`}
                      scegli={() => void scegliUscita(e)}
                    />
                  ))}
          </ul>
          {l.partenza === 'scheda' && (
            <p className="meta">Il punteggio è quello dell&apos;assistente Prossima uscita.</p>
          )}
          {l.partenza === 'rifai' && !passate.length && <p className="meta">Non ci sono ancora uscite passate.</p>}
        </>
      )}
    </>
  );
}

function Scelta({
  on,
  icona,
  titolo,
  testo,
  scegli,
}: {
  on: boolean;
  icona: string;
  titolo: string;
  testo: string;
  scegli: () => void;
}) {
  return (
    <button type="button" role="radio" aria-checked={on} className={'nu-scelta' + (on ? ' on' : '')} onClick={scegli}>
      <span className="tondo">
        <Icona nome={icona} />
      </span>
      <span>
        <b>{titolo}</b>
        <span className="meta">{testo}</span>
      </span>
    </button>
  );
}

function Voce({
  on,
  titolo,
  dati,
  punti,
  nota,
  scegli,
}: {
  on: boolean;
  titolo: string;
  dati: (string | null | undefined | false)[];
  punti?: number;
  nota?: string;
  scegli: () => void;
}) {
  return (
    <li role="option" aria-selected={on}>
      <button type="button" className={'nu-voce' + (on ? ' on' : '')} onClick={scegli}>
        <span className="radio" aria-hidden="true" />
        <span className="corpo">
          <b>{titolo}</b>
          <span className="meta">{dati.filter(Boolean).join(', ')}</span>
        </span>
        <span className="punti">
          {punti !== undefined && <b>{punti}</b>}
          {nota && <span className="meta">{nota}</span>}
        </span>
      </button>
    </li>
  );
}

// ---------- passo 2: quando e dove ----------

function Passo2({
  l,
  cambia,
  uscite,
  errori,
}: {
  l: Lavoro;
  cambia: (x: Partial<Lavoro>) => void;
  uscite: EventoPubblico[];
  errori: [string, string][];
}) {
  const recenti = useMemo(() => {
    const visti = new Set<string>();
    const tutti = [...uscite.map((e) => e.ritrovo ?? ''), ...RITROVI.map((r) => r.nome)];
    return tutti
      .map((r) => r.trim())
      .filter((r) => {
        const k = r.toLowerCase();
        if (!r || visti.has(k)) return false;
        visti.add(k);
        return true;
      })
      .slice(0, 6);
  }, [uscite]);
  const escursione = l.tipo === 'escursione';
  const e = (c: string) => erroreDi(errori, c);
  return (
    <>
      <h3 className="nu-domanda">Quando e dove</h3>
      <Campo
        id="nu-titolo"
        etichetta="Titolo *"
        errore={e('titolo')}
        aiuto="Il nome della meta, come lo vedranno i soci."
      >
        <input
          id="nu-titolo"
          value={l.titolo}
          maxLength={150}
          aria-invalid={!!e('titolo')}
          onChange={(x) => cambia({ titolo: x.target.value })}
        />
      </Campo>
      <div className="riga">
        <Campo id="nu-data" etichetta="Data *" errore={e('data')}>
          <input
            id="nu-data"
            type="date"
            value={l.data}
            aria-invalid={!!e('data')}
            onChange={(x) => cambia({ data: x.target.value })}
          />
        </Campo>
        <Campo id="nu-ora" etichetta="Ora del ritrovo">
          <input id="nu-ora" type="time" value={l.ora} onChange={(x) => cambia({ ora: x.target.value })} />
        </Campo>
      </div>
      <Campo id="nu-ritrovo" etichetta="Luogo di ritrovo" aiuto="Dove ci si trova per partire insieme.">
        <input
          id="nu-ritrovo"
          value={l.ritrovo}
          maxLength={200}
          onChange={(x) => cambia({ ritrovo: x.target.value })}
        />
      </Campo>
      {recenti.length > 0 && (
        <div className="nu-chips" aria-label="Ritrovi usati di recente">
          {recenti.map((r) => (
            <button
              key={r}
              type="button"
              className={'btn sec pic' + (l.ritrovo === r ? ' attivo-pic' : '')}
              onClick={() => cambia({ ritrovo: r })}
            >
              {r}
            </button>
          ))}
        </div>
      )}
      <Campo
        id="nu-contatto"
        etichetta="Contatto per il giorno dell'uscita"
        aiuto="Facoltativo: nome e telefono di chi accompagna. Lo vedono solo gli iscritti, in Bacheca dal pomeriggio prima."
      >
        <input
          id="nu-contatto"
          value={l.contatto_giorno}
          maxLength={120}
          autoComplete="off"
          placeholder="Marco 333 123 4567"
          onChange={(x) => cambia({ contatto_giorno: x.target.value })}
        />
      </Campo>
      {escursione && (
        <div className="riga">
          <Campo id="nu-diff" etichetta="Difficoltà">
            <select id="nu-diff" value={l.difficolta} onChange={(x) => cambia({ difficolta: x.target.value })}>
              <option value="">Non indicata</option>
              {[...LIVELLI, ...(l.difficolta && !LIVELLI.includes(l.difficolta) ? [l.difficolta] : [])].map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </Campo>
          <Campo id="nu-km" etichetta="Lunghezza (km)">
            <input
              id="nu-km"
              type="number"
              min={0}
              step="0.1"
              value={l.km}
              onChange={(x) => cambia({ km: x.target.value })}
            />
          </Campo>
          <Campo id="nu-disl" etichetta="Dislivello (m)">
            <input
              id="nu-disl"
              type="number"
              min={0}
              value={l.dislivello}
              onChange={(x) => cambia({ dislivello: x.target.value })}
            />
          </Campo>
          <Campo
            id="nu-durata"
            etichetta="Durata"
            aiuto="Ore di cammino, per esempio 4,30 h. Vanno anche nel foglio Wrapped."
          >
            <input
              id="nu-durata"
              value={l.durata}
              maxLength={30}
              onChange={(x) => cambia({ durata: x.target.value })}
            />
          </Campo>
        </div>
      )}
      {escursione && (
        <>
          {/* box del percorso: la pagina esce già completa, senza testi da scrivere a mano (change uscita-dalle-box) */}
          <div className="riga">
            <Campo id="nu-inizio" etichetta="Località di partenza" aiuto="Da dove si parte a piedi.">
              <input
                id="nu-inizio"
                value={l.inizio}
                maxLength={120}
                placeholder="Piglionico"
                onChange={(x) => cambia({ inizio: x.target.value })}
              />
            </Campo>
            <Campo id="nu-ora-partenza" etichetta="Partenza a piedi">
              <input
                id="nu-ora-partenza"
                type="time"
                value={l.ora_partenza}
                onChange={(x) => cambia({ ora_partenza: x.target.value })}
              />
            </Campo>
            <Campo id="nu-rientro" etichetta="Rientro previsto">
              <input
                id="nu-rientro"
                type="time"
                value={l.rientro}
                onChange={(x) => cambia({ rientro: x.target.value })}
              />
            </Campo>
          </div>
          <Campo
            id="nu-traccia"
            etichetta="Link della traccia"
            aiuto="Facoltativo: Wikiloc, Komoot o simili. Diventa il pulsante Apri la traccia nella pagina."
          >
            <input
              id="nu-traccia"
              type="url"
              inputMode="url"
              value={l.traccia}
              maxLength={500}
              placeholder="https://"
              onChange={(x) => cambia({ traccia: x.target.value })}
            />
          </Campo>
        </>
      )}
      <Campo
        id="nu-desc"
        etichetta="Descrizione breve"
        aiuto="Compare nel calendario sotto il titolo e, per le escursioni, nella pagina come descrizione del percorso."
      >
        <textarea
          id="nu-desc"
          value={l.descrizione}
          maxLength={3000}
          onChange={(x) => cambia({ descrizione: x.target.value })}
        />
      </Campo>
    </>
  );
}

// ---------- passo 3: iscrizioni ----------

function Passo3({
  l,
  cambia,
  errori,
}: {
  l: Lavoro;
  cambia: (x: Partial<Lavoro>) => void;
  errori: [string, string][];
}) {
  return (
    <>
      <h3 className="nu-domanda">Iscrizioni</h3>
      <div className="riga">
        <Campo id="nu-posti" etichetta="Posti" aiuto="Lascia vuoto se non c'è un limite.">
          <input
            id="nu-posti"
            type="number"
            min={0}
            value={l.posti}
            onChange={(x) => cambia({ posti: x.target.value })}
          />
        </Campo>
        <Campo
          id="nu-scad"
          etichetta="Iscrizioni entro"
          errore={erroreDi(errori, 'scadenza')}
          aiuto="Ultimo giorno per iscriversi: di solito due giorni prima."
        >
          <input id="nu-scad" type="date" value={l.scadenza} onChange={(x) => cambia({ scadenza: x.target.value })} />
        </Campo>
        <Campo
          id="nu-apre"
          etichetta="Iscrizioni aperte dal"
          errore={erroreDi(errori, 'iscrizioni_dal')}
          aiuto="Facoltativo: giorno e ora da cui ci si può iscrivere. I soci possono chiedere un'email l'ora prima. Vuoto = aperte subito."
        >
          <input
            id="nu-apre"
            type="datetime-local"
            value={l.iscrizioni_dal}
            aria-invalid={!!erroreDi(errori, 'iscrizioni_dal')}
            onChange={(x) => cambia({ iscrizioni_dal: x.target.value })}
          />
        </Campo>
        {l.tipo === 'evento' && (
          <Campo id="nu-prezzo" etichetta="Prezzo (€)" aiuto="Vuoto se è gratis.">
            <input
              id="nu-prezzo"
              type="number"
              min={0}
              step="0.5"
              value={l.prezzo}
              onChange={(x) => cambia({ prezzo: x.target.value })}
            />
          </Campo>
        )}
      </div>
      <fieldset className="nu-gruppo">
        <legend>Chi può iscriversi</legend>
        <label className="check">
          <input
            type="radio"
            name="nu-aperta"
            checked={!l.aperto_non_soci}
            onChange={() => cambia({ aperto_non_soci: false })}
          />
          Solo i soci, dall&apos;area soci
        </label>
        <label className="check">
          <input
            type="radio"
            name="nu-aperta"
            checked={l.aperto_non_soci}
            onChange={() => cambia({ aperto_non_soci: true })}
          />
          Tutti: anche i non soci, dal sito pubblico
        </label>
      </fieldset>
      <fieldset className="nu-gruppo">
        <legend>Quando i posti finiscono</legend>
        {(
          [
            ['no', 'Le iscrizioni si chiudono'],
            ['soci', "Lista d'attesa solo per i soci"],
            ['tutti', "Lista d'attesa per tutti"],
          ] as [Coda, string][]
        ).map(([v, t]) => (
          <label key={v} className="check">
            <input
              type="radio"
              name="nu-coda"
              checked={l.lista_attesa === v}
              onChange={() => cambia({ lista_attesa: v })}
            />
            {t}
          </label>
        ))}
        {l.lista_attesa !== 'no' && (
          <label className="check">
            <input
              type="checkbox"
              role="switch"
              checked={l.conferma_subentro}
              onChange={(x) => cambia({ conferma_subentro: x.target.checked })}
            />
            Chi subentra dalla lista deve confermare entro 24 ore
          </label>
        )}
      </fieldset>
    </>
  );
}

// ---------- passo 4: pagina e anteprima ----------

function Passo4({
  l,
  cambia,
  vai,
  modifica,
}: {
  l: Lavoro;
  cambia: (x: Partial<Lavoro>) => void;
  vai: (n: number) => void;
  modifica: number | null;
}) {
  const [vista, setVista] = useState<'telefono' | 'computer'>('telefono');
  const esistente = useQuery({
    queryKey: ['bozza', modifica],
    queryFn: () => api<{ blocchi: Blocco[] }>(`/api/admin/eventi/${modifica}/bozza`),
    enabled: !!modifica,
  });
  const blocchi = (modifica ? esistente.data?.blocchi : l.pagina) ?? [];
  const mancano = blocchi.filter(daCompletare);
  // i testi da scrivere qui si fissano all'ingresso nel passo: un campo non sparisce mentre lo si completa
  const [daScrivere, setDaScrivere] = useState<number[] | null>(null);
  useEffect(() => {
    if (modifica || daScrivere || !l.pagina?.length) return;
    setDaScrivere(l.pagina.flatMap((b, i) => (daCompletare(b) ? [i] : [])));
  }, [modifica, daScrivere, l.pagina]);
  const scrivi = (i: number, testo: string) =>
    cambia({ pagina: (l.pagina ?? []).map((b, j) => (j === i ? ({ ...b, testo } as Blocco) : b)) });
  const escursione = l.tipo === 'escursione';
  const posti = l.posti ? `${l.posti} posti` : 'posti senza limite';
  const chi = l.aperto_non_soci ? 'aperta a tutti' : 'solo soci';
  const coda = { no: '', soci: ", lista d'attesa per i soci", tutti: ", lista d'attesa per tutti" }[l.lista_attesa];
  const righe: [string, string, string, number][] = [
    ['montagna', 'Uscita', l.titolo + (escursione ? '' : ' (evento)'), 2],
    ['calendario', 'Quando', dataIt(l.data) + (l.ora ? `, ore ${l.ora}` : ''), 2],
    ['luogo', 'Ritrovo', l.ritrovo || 'non indicato', 2],
    ['persone', 'Iscrizioni', `${posti}, ${chi}${coda}`, 3],
    ['orologio', 'Entro', l.scadenza ? dataIt(l.scadenza) : 'fino al giorno prima', 3],
  ];
  // apertura delle iscrizioni (change avvisami-iscrizioni)
  const apre = romaInUtc(l.iscrizioni_dal);
  if (apre) righe.push(['orologio', 'Aprono', quandoApre(apre), 3]);
  if (!escursione && l.prezzo) righe.push(['info', 'Prezzo', `${l.prezzo} €`, 3]);
  const evento: Partial<EventoPubblico> = {
    titolo: l.titolo,
    tipo: l.tipo,
    data: l.data,
    difficolta: l.difficolta || null,
    km: Number(l.km) || null,
    dislivello: Number(l.dislivello) || null,
  };
  return (
    <div className="nu-finale">
      <div>
        <h3 className="nu-domanda">{modifica ? 'Controlla e salva' : 'Quasi fatto: controlla e pubblica'}</h3>
        <p className="meta">
          {modifica
            ? 'Qui sotto i dati che hai cambiato. La pagina si modifica con il suo editor.'
            : "La pagina dell'uscita è già scritta con i dati che hai inserito. Accanto la vedi come la vedranno i soci."}
        </p>
        <dl className="nu-riepilogo">
          {righe.map(([icona, k, v, n]) => (
            <div key={k}>
              <dt>
                <Icona nome={icona} />
                {k}
              </dt>
              <dd>
                <span>{v}</span>
                <button type="button" className="link" aria-label={`Cambia: ${k}`} onClick={() => vai(n)}>
                  Cambia
                </button>
              </dd>
            </div>
          ))}
        </dl>
        {!modifica && !!daScrivere?.length && (
          <div className="nu-completa">
            <h4>
              {mancano.length === 0
                ? 'Testi della pagina completati'
                : mancano.length === 1
                  ? '1 testo da completare nella pagina'
                  : `${mancano.length} testi da completare nella pagina`}
            </h4>
            <p className="meta">
              Scrivi qui sotto al posto dei puntini «…»: la pagina accanto si aggiorna mentre scrivi. Per un elenco,
              inizia la riga con «- ». Puoi anche pubblicare e completarli dopo dall&apos;editor della pagina.
            </p>
            {daScrivere.map((i) => {
              const b = l.pagina?.[i];
              if (!b || (b.tipo !== 'testo' && b.tipo !== 'riquadro')) return null;
              const manca = daCompletare(b);
              const id = `nu-completa-${i}`;
              return (
                <div key={i} className={'nu-campo nu-testo-pagina' + (manca ? ' da-fare' : ' fatto')}>
                  <label htmlFor={id}>
                    {b.nome || 'Testo'}
                    <span className="nu-stato">{manca ? 'da completare' : 'fatto'}</span>
                  </label>
                  <textarea
                    id={id}
                    rows={Math.min(10, Math.max(4, b.testo.split('\n').length + 1))}
                    maxLength={b.tipo === 'testo' ? 6000 : 3000}
                    value={b.testo}
                    onChange={(x) => scrivi(i, x.target.value)}
                  />
                </div>
              );
            })}
          </div>
        )}
        {modifica && mancano.length > 0 && (
          <div className="nu-avviso">
            <b>
              {mancano.length === 1 ? '1 testo da completare' : `${mancano.length} testi da completare`} nella pagina
            </b>
            <ul>
              {blocchi.map((b, i) =>
                daCompletare(b) ? (
                  <li key={i}>
                    <Link to={`/area/direttivo/uscite/${modifica}/pagina?blocco=${i}`}>{b.nome || 'Testo'}</Link>
                  </li>
                ) : null,
              )}
            </ul>
            <span className="meta">Tocca una voce: si apre l&apos;editor della pagina proprio su quel testo.</span>
          </div>
        )}
        {modifica && (
          <Link className="btn sec pic" to={`/area/direttivo/uscite/${modifica}/pagina`}>
            {blocchi.length ? 'Modifica la pagina' : 'Crea la pagina'}
          </Link>
        )}
      </div>
      <div className="nu-anteprima">
        <div className="interruttore" role="radiogroup" aria-label="Vista">
          {(['telefono', 'computer'] as const).map((v) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={vista === v}
              className={vista === v ? 'on' : ''}
              onClick={() => setVista(v)}
            >
              {v === 'telefono' ? 'Telefono' : 'Computer'}
            </button>
          ))}
        </div>
        <div className={'nu-schermo ' + vista} role="region" tabIndex={0} aria-label="Anteprima della pagina">
          <div className="nu-schermo-testa">
            <b>{l.titolo}</b>
            <span>
              {dataIt(l.data)}
              {l.ora ? `, ore ${l.ora}` : ''}
              {l.ritrovo ? `, ritrovo: ${l.ritrovo}` : ''}
            </span>
          </div>
          <div className="nu-schermo-corpo">
            {blocchi.length ? (
              <Blocchi blocchi={blocchi} evento={evento} segna={daCompletare} />
            ) : (
              <p className="meta">Questa uscita non ha ancora una pagina.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
