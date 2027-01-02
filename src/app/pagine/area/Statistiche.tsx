import { Accorcia } from '../../componenti/MostraTutto';
// Schede Statistiche e Prossima uscita del direttivo (change strumenti-direttivo, gruppo 4), come nella vecchia app
// direttivo. I fogli li legge il Worker; qui si calcolano riepiloghi e punteggi con le funzioni di src/shared.

import { GiocoDirettivo } from './GiocoDirettivo';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useConferma } from '../../componenti/Conferma';
import {
  annuncio,
  classifica,
  dataPrevista,
  NOMI_DIFFICOLTA,
  percorsi,
  type Filtri,
  type UscitaNota,
} from '../../../shared/assistente';
import { riepilogo, type FoglioStatistiche, type UscitaStatistica } from '../../../shared/statistiche';
import { oggiRoma } from '../../../shared/testo';
import type { DifferenzaWrapped, DifferenzeWrapped } from '../../../shared/tipi';
import { api, messaggioDi } from '../../api';
import { Messaggio } from '../../componenti/Pagina';
import { dataIt } from '../../date';
import type { Socio } from '../../tipi';
import { copia } from './SociDirettivo';
import { INTERRUTTORE } from '../../componenti/interruttore';

const num = (n: number) => (Math.round(n * 10) / 10).toLocaleString('it-IT', { useGrouping: 'always' });

// ---------- Gradimento delle uscite (change gradimento-uscite, spec statistiche-uscite) ----------

interface GradimentoUscita {
  id: number;
  titolo: string;
  data: string;
  media: number;
  voti: number;
  note: string[];
}

/** Media, voti e note senza nomi delle uscite degli ultimi 12 mesi. */
function GradimentoUscite() {
  const q = useQuery({
    queryKey: ['admin', 'gradimento'],
    queryFn: () => api<GradimentoUscita[]>('/api/admin/gradimento'),
  });
  if (!q.data) return q.isError ? <Messaggio testo={q.error.message} /> : null;
  return (
    <div className="card scorri" data-testid="gradimento-uscite">
      <h3>Gradimento delle uscite</h3>
      <p className="meta">
        Voti da 1 a 5 dati da chi c&apos;era nei 14 giorni dopo l&apos;uscita, ultimi 12 mesi. Sono anonimi, ma con
        pochi voti una nota può far capire chi l&apos;ha scritta.
      </p>
      {!q.data.length ? (
        <p className="vuoto-msg">Ancora nessun voto.</p>
      ) : (
        <Accorcia n={q.data.length} cosa="uscite">
          <table>
            <thead>
              <tr>
                <th>Data</th>
                <th>Uscita</th>
                <th>Media</th>
                <th>Voti</th>
              </tr>
            </thead>
            <tbody>
              {q.data.map((g) => (
                <tr key={g.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{dataIt(g.data)}</td>
                  <td>
                    {g.titolo}
                    {g.note.length > 0 && (
                      <details>
                        <summary>
                          {g.note.length} {g.note.length === 1 ? 'nota' : 'note'}
                        </summary>
                        <ul className="gradimento-note">
                          {g.note.map((n, i) => (
                            <li key={i}>{n}</li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </td>
                  <td>
                    <b>{num(g.media)}</b> su 5
                  </td>
                  <td>{g.voti}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Accorcia>
      )}
    </div>
  );
}

// ---------- Statistiche ----------

type Ordine = 'uscite' | 'nome' | 'km' | 'disl' | 'ore';

/** Scheda Statistiche: statistiche del foglio e, sotto, livelli, badge e sfide (change livelli-badge-sfide). */
export function SchedaStatistiche() {
  return (
    <>
      <Statistiche />
      <GiocoDirettivo />
    </>
  );
}

export function Statistiche() {
  const q = useQuery({
    queryKey: ['admin', 'statistiche'],
    queryFn: () => api<FoglioStatistiche>('/api/admin/statistiche'),
  });
  const [anno, setAnno] = useState(0);
  const [cerca, setCerca] = useState('');
  const [ordine, setOrdine] = useState<Ordine>('uscite');
  const righe = q.data?.righe;
  const r = useMemo(() => riepilogo(righe ?? [], anno, cerca), [righe, anno, cerca]);
  if (!q.data) return q.isError ? <Messaggio testo={q.error.message} /> : <p className="meta">Caricamento…</p>;
  const persone = r.persone.toSorted((a, b) =>
    ordine === 'nome' ? a.nome.localeCompare(b.nome, 'it') : b[ordine] - a[ordine] || a.nome.localeCompare(b.nome),
  );
  return (
    <>
      <DifferenzeWrapped />
      <div className="card">
        <h3>Statistiche delle uscite</h3>
        <p className="meta">Presenze dei soci segnate sul sito, storico importato compreso. Gli ospiti non contano.</p>
        <div className="riga" style={{ alignItems: 'center', marginBottom: '.6rem' }}>
          <select aria-label="Anno" value={anno} onChange={(e) => setAnno(Number(e.target.value))}>
            <option value={0}>Tutti gli anni</option>
            {[...q.data.anni].reverse().map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          <input
            aria-label="Cerca escursionista o uscita"
            placeholder="Cerca escursionista o uscita…"
            data-cerca
            value={cerca}
            onChange={(e) => setCerca(e.target.value)}
          />
        </div>
        <div className="cruscotto" data-testid="totali-statistiche">
          <Totale n={r.uscite.length} testo="uscite" />
          <Totale n={r.presenze} testo="presenze" />
          <Totale n={r.persone.length} testo="escursionisti" />
          <Totale n={r.uscite.length ? num(r.presenze / r.uscite.length) : '0'} testo="media per uscita" />
          <Totale n={num(r.km)} testo="km" />
          <Totale n={num(r.disl)} testo="m di dislivello" />
          <Totale n={num(r.ore)} testo="ore" />
        </div>
        <Grafico uscite={r.uscite} />
      </div>
      <div className="card scorri">
        <h3>Escursionisti</h3>
        <Accorcia n={Math.min(persone.length, 200)} cosa="escursionisti">
          <table className="tabella-schede">
            <thead>
              <tr>
                <th>#</th>
                {(
                  [
                    ['nome', 'Nome'],
                    ['uscite', 'Uscite'],
                    ['km', 'Km'],
                    ['disl', 'Dislivello'],
                    ['ore', 'Ore'],
                  ] as [Ordine, string][]
                ).map(([o, t]) => (
                  <th key={o}>
                    <button type="button" className="ordina" aria-pressed={ordine === o} onClick={() => setOrdine(o)}>
                      {t}
                      {ordine === o ? ' ▼' : ''}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {persone.slice(0, 200).map((p, i) => (
                <tr key={p.chiave}>
                  <td>{i + 1}</td>
                  <td data-etichetta="Nome">{p.nome}</td>
                  <td data-etichetta="Uscite">{p.uscite}</td>
                  <td data-etichetta="Km">{num(p.km)}</td>
                  <td data-etichetta="Dislivello">{num(p.disl)} m</td>
                  <td data-etichetta="Ore">{num(p.ore)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Accorcia>
      </div>
      <div className="card scorri">
        <h3>Uscite ({r.uscite.length})</h3>
        <Accorcia n={r.uscite.length} cosa="uscite">
          <table className="tabella-schede">
            <thead>
              <tr>
                <th>Data</th>
                <th>Uscita</th>
                <th>Presenti</th>
                <th>Km</th>
                <th>Dislivello</th>
              </tr>
            </thead>
            <tbody>
              {[...r.uscite].reverse().map((u) => (
                <tr key={`${u.data}|${u.nome}`}>
                  <td data-etichetta="Data">{u.data ? dataIt(u.data) : '—'}</td>
                  <td data-etichetta="Uscita">{u.nome}</td>
                  <td data-etichetta="Presenti" title={u.presenti.join(', ')}>
                    {u.presenti.length}
                  </td>
                  <td data-etichetta="Km">{num(u.km)}</td>
                  <td data-etichetta="Dislivello">{num(u.disl)} m</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Accorcia>
      </div>
      <GradimentoUscite />
    </>
  );
}

function Totale({ n, testo }: { n: number | string; testo: string }) {
  return (
    <div className="contatore">
      <b>{n}</b>
      <span>{testo}</span>
    </div>
  );
}

/** Presenze per uscita: barre SVG fatte a mano, colori del sito. */
function Grafico({ uscite }: { uscite: UscitaStatistica[] }) {
  if (!uscite.length) return <p className="meta">Nessuna presenza per questa scelta.</p>;
  const max = Math.max(...uscite.map((u) => u.presenti.length));
  // sta nello schermo del telefono quando le uscite sono poche; con tante uscite la fila scorre di lato
  const largo = Math.max(270, uscite.length * 14);
  const alto = 140;
  const barra = largo / uscite.length;
  return (
    <div
      className="scorri"
      style={{ marginTop: '.8rem' }}
      tabIndex={0}
      aria-label="Grafico delle presenze, scorre di lato"
    >
      <svg
        width={largo}
        height={alto + 20}
        role="img"
        aria-label={`Presenze per uscita, massimo ${max}`}
        style={{ display: 'block' }}
      >
        {uscite.map((u, i) => {
          const h = Math.max(2, (u.presenti.length / max) * alto);
          return (
            <rect
              key={`${u.data}|${u.nome}`}
              x={i * barra + 1}
              y={alto - h}
              width={Math.max(2, barra - 2)}
              height={h}
              fill="var(--primario)"
            >
              <title>{`${u.data ? dataIt(u.data) : ''} ${u.nome}: ${u.presenti.length} presenti`}</title>
            </rect>
          );
        })}
        <line x1={0} x2={largo} y1={alto} y2={alto} stroke="var(--bordo)" />
        <text x={0} y={alto + 15} fontSize="12" fill="var(--grigio)">
          {uscite[0]?.data ? dataIt(uscite[0].data) : ''}
        </text>
        <text x={largo - 1} y={alto + 15} fontSize="12" fill="var(--grigio)" textAnchor="end">
          {uscite[uscite.length - 1]?.data ? dataIt(uscite[uscite.length - 1]?.data ?? '') : ''}
        </text>
      </svg>
    </div>
  );
}

// ---------- Foglio Wrapped modificato a mano (change wrapped-dal-sito, spec statistiche-uscite) ----------

type Azione = 'porta_sul_sito' | 'scrivi_nel_foglio' | 'segna_assente' | 'aggiorna_evento' | 'ignora';

const AZIONI: Record<DifferenzaWrapped['tipo'], [Azione, string][]> = {
  solo_foglio: [
    ['porta_sul_sito', 'Porta sul sito'],
    ['ignora', 'Ignora sempre'],
  ],
  solo_sito: [
    ['scrivi_nel_foglio', 'Scrivi nel foglio'],
    ['segna_assente', 'Segna assente sul sito'],
    ['ignora', 'Ignora sempre'],
  ],
  numeri: [
    ['aggiorna_evento', 'Aggiorna l’evento'],
    ['ignora', 'Ignora sempre'],
  ],
};

const UNITA = { ore: 'ore', km: 'km', dislivello: 'm di dislivello' } as const;

/** Frase di una differenza, come la legge il direttivo. */
function descrivi(d: DifferenzaWrapped): string {
  if (d.tipo === 'solo_foglio')
    return `${d.nome ?? ''}: nel foglio c’era, sul sito no${d.evento_id ? '' : ' (uscita che sul sito manca: verrà creata)'}`;
  if (d.tipo === 'solo_sito') return `${d.nome ?? ''}: presente sul sito, nel foglio manca`;
  const u = d.campo ? UNITA[d.campo] : '';
  return `${num(d.foglio ?? 0)} ${u} nel foglio, ${d.sito === null || d.sito === undefined ? 'mancanti' : `${num(d.sito)} ${u}`} sul sito`;
}

/**
 * Avviso in cima alle Statistiche quando il foglio Wrapped non coincide con il sito: per ogni differenza si sceglie
 * cosa fare, poi "Applica" con conferma. Senza scelta non cambia nulla.
 */
function DifferenzeWrapped() {
  const qc = useQueryClient();
  const chiedi = useConferma();
  const q = useQuery({
    queryKey: ['admin', 'wrapped', 'differenze'],
    queryFn: () => api<DifferenzeWrapped>('/api/admin/wrapped/differenze'),
  });
  const [scelte, setScelte] = useState<Record<string, { azione: Azione | ''; socio: string }>>({});
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const [occupato, setOccupato] = useState(false);
  const servonoSoci = !!q.data?.differenze.some((d) => d.tipo === 'solo_foglio' && (d.candidati?.length ?? 0) !== 1);
  const soci = useQuery({
    queryKey: ['admin', 'soci'],
    queryFn: () => api<Socio[]>('/api/admin/soci'),
    enabled: servonoSoci,
  }).data;
  if (!q.data || (!q.data.attivo && !q.data.messaggio)) return null;
  const ricontrolla = async () => {
    setMsg(null);
    try {
      // staleTime 0: "Ricontrolla adesso" va sempre al server, anche se l'ultima lettura ha meno di un minuto
      await qc.fetchQuery({
        queryKey: ['admin', 'wrapped', 'differenze'],
        queryFn: () => api<DifferenzeWrapped>('/api/admin/wrapped/differenze?aggiorna=1'),
        staleTime: 0,
      });
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    }
  };
  if (q.data.messaggio)
    return (
      <div className="card">
        <h3>Foglio Wrapped</h3>
        <Messaggio testo={q.data.messaggio} />
      </div>
    );
  const diff = q.data.differenze;
  if (!diff.length)
    return (
      <div className="card" data-testid="differenze-wrapped">
        <p className="meta">
          Il foglio Wrapped coincide con il sito.{' '}
          <button type="button" className="btn sec pic" onClick={() => void ricontrolla()}>
            Ricontrolla adesso
          </button>
        </p>
        {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
      </div>
    );
  const scelta = (d: DifferenzaWrapped) => scelte[d.chiave] ?? { azione: '', socio: '' };
  const cambia = (d: DifferenzaWrapped, x: Partial<{ azione: Azione | ''; socio: string }>) =>
    setScelte((m) => ({ ...m, [d.chiave]: { ...scelta(d), ...x } }));
  const pronte = diff.filter((d) => {
    const s = scelta(d);
    if (!s.azione) return false;
    return !(s.azione === 'porta_sul_sito' && (d.candidati?.length ?? 0) !== 1 && !s.socio);
  });
  const applica = async () => {
    const ok = await chiedi({
      titolo: `Applicare ${pronte.length} ${pronte.length === 1 ? 'scelta' : 'scelte'}?`,
      testo:
        'Le presenze portate sul sito contano subito per i soci; le righe scritte nel foglio si tolgono solo a mano. “Ignora sempre” toglie la differenza da questo elenco.',
      conferma: 'Applica',
    });
    if (!ok) return;
    setOccupato(true);
    setMsg(null);
    try {
      const r = await api<DifferenzeWrapped & { applicate: number; ignorate: number; saltate: number }>(
        '/api/admin/wrapped/differenze',
        {
          method: 'POST',
          body: {
            scelte: pronte.map((d) => ({
              chiave: d.chiave,
              azione: scelta(d).azione,
              socio: scelta(d).socio ? Number(scelta(d).socio) : undefined,
            })),
          },
        },
      );
      qc.setQueryData(['admin', 'wrapped', 'differenze'], { attivo: r.attivo, differenze: r.differenze });
      // quelle saltate restano da rifare: la loro scelta non si perde
      const restano = new Set(r.differenze.map((d) => d.chiave));
      setScelte((m) => Object.fromEntries(Object.entries(m).filter(([k]) => restano.has(k))));
      setMsg({
        testo:
          `${r.applicate} ${r.applicate === 1 ? 'applicata' : 'applicate'}, ${r.ignorate} ${r.ignorate === 1 ? 'ignorata' : 'ignorate'}.` +
          (r.saltate ? ` ${r.saltate} da rifare: premi di nuovo Applica.` : ''),
        ok: true,
      });
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['admin', 'statistiche'] }),
        qc.invalidateQueries({ queryKey: ['admin', 'wrapped', 'avviso'] }),
      ]);
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    }
    setOccupato(false);
  };
  // differenze raggruppate per uscita, in ordine di data
  const gruppi = new Map<string, DifferenzaWrapped[]>();
  for (const d of diff) gruppi.set(`${d.data}|${d.titolo}`, [...(gruppi.get(`${d.data}|${d.titolo}`) ?? []), d]);
  return (
    <div className="card differenze-wrapped" data-testid="differenze-wrapped">
      <h3>Foglio Wrapped modificato a mano</h3>
      <div className="msg attenzione">
        {diff.length === 1 ? 'C’è 1 differenza' : `Ci sono ${diff.length} differenze`} tra il foglio Wrapped e le
        presenze del sito. Per ognuna scegli cosa fare, poi premi Applica: senza una scelta non cambia nulla.
      </div>
      {[...gruppi].map(([k, ds]) => (
        <section key={k} aria-label={`${dataIt(ds[0]?.data ?? '')} ${ds[0]?.titolo ?? ''}`}>
          <h4>
            {dataIt(ds[0]?.data ?? '')} · {ds[0]?.titolo}
          </h4>
          <ul>
            {ds.map((d) => (
              <li key={d.chiave}>
                <span>{descrivi(d)}</span>
                <span className="scelte-differenza">
                  <select
                    aria-label={`Cosa fare: ${descrivi(d)}`}
                    value={scelta(d).azione}
                    onChange={(e) => cambia(d, { azione: e.target.value as Azione | '' })}
                  >
                    <option value="">Scegli…</option>
                    {AZIONI[d.tipo].map(([a, t]) => (
                      <option key={a} value={a}>
                        {t}
                      </option>
                    ))}
                  </select>
                  {d.tipo === 'solo_foglio' &&
                    scelta(d).azione === 'porta_sul_sito' &&
                    (d.candidati?.length ?? 0) !== 1 && (
                      <select
                        aria-label={`Socio per ${d.nome ?? ''}`}
                        value={scelta(d).socio}
                        onChange={(e) => cambia(d, { socio: e.target.value })}
                      >
                        <option value="">Quale socio?</option>
                        {(d.candidati ?? []).map((c) => (
                          <option key={c.id} value={String(c.id)}>
                            {c.nome}
                          </option>
                        ))}
                        {(soci ?? [])
                          .filter((x) => x.socio !== 0 && !d.candidati?.some((c) => c.id === x.id))
                          .sort((x, y) => x.cognome.localeCompare(y.cognome) || x.nome.localeCompare(y.nome))
                          .map((x) => (
                            <option key={x.id} value={String(x.id)}>
                              {x.cognome} {x.nome}
                              {x.attivo ? '' : ' · non attivo'}
                            </option>
                          ))}
                      </select>
                    )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="azioni-differenze">
        <button type="button" className="btn" disabled={!pronte.length || occupato} onClick={() => void applica()}>
          Applica {pronte.length ? `(${pronte.length})` : ''}
        </button>
        <button type="button" className="btn sec pic" disabled={occupato} onClick={() => void ricontrolla()}>
          Ricontrolla il foglio
        </button>
      </p>
      {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
    </div>
  );
}

// ---------- Prossima uscita ----------

interface DatiAssistente {
  schede: { configurato: boolean; messaggio?: string; titolo?: string; righe: Record<string, string>[] };
  statistiche: boolean;
  uscite: UscitaNota[];
}

export function ProssimaUscita() {
  const q = useQuery({
    queryKey: ['admin', 'assistente'],
    queryFn: () => api<DatiAssistente>('/api/admin/assistente'),
  });
  const oggi = oggiRoma();
  const [f, setF] = useState<Filtri>({
    data: dataPrevista(oggi),
    difficolta: 0,
    disl: 0,
    ore: 0,
    ritrovo: '',
    escludiRecenti: true,
  });
  const [tutte, setTutte] = useState(false);
  const [msg, setMsg] = useState<{ testo: string; ok: boolean } | null>(null);
  const righe = q.data?.schede.righe;
  const lista = useMemo(() => percorsi(righe ?? []), [righe]);
  const uscite = q.data?.uscite;
  const ris = useMemo(() => classifica(lista, uscite ?? [], f, oggi), [lista, uscite, f, oggi]);
  if (!q.data) return q.isError ? <Messaggio testo={q.error.message} /> : <p className="meta">Caricamento…</p>;
  if (!q.data.schede.configurato || q.data.schede.messaggio)
    return (
      <div className="card">
        <h3>Prossima uscita</h3>
        <Messaggio testo={q.data.schede.messaggio ?? 'Schede tecniche non configurate.'} />
      </div>
    );
  const ritrovi = [...new Set(lista.map((r) => r.ritrovoNome).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, 'it'),
  );
  const ok = ris.filter((r) => !r.esclusa.length);
  const mostrate = ok.slice(0, tutte ? 20 : 5);
  const cambia = (x: Partial<Filtri>) => setF((y) => ({ ...y, ...x }));
  return (
    <>
      <div className="card">
        <h3>Prossima uscita</h3>
        <p className="meta">
          Incrocia le schede tecniche con le uscite del sito
          {' e le presenze segnate sul sito'} e propone i percorsi più adatti alla data scelta. Regole fisse: stagione e
          quota, tempo dall&apos;ultima volta, partecipazione, varietà e uscite da recuperare.
        </p>
        <div className="riga filtri-soci">
          <div>
            <label htmlFor="pu-data">Data prevista</label>
            <input
              id="pu-data"
              type="date"
              value={f.data}
              onChange={(e) => cambia({ data: e.target.value || f.data })}
            />
          </div>
          <div>
            <label htmlFor="pu-diff">Difficoltà massima</label>
            <select id="pu-diff" value={f.difficolta} onChange={(e) => cambia({ difficolta: Number(e.target.value) })}>
              <option value={0}>Qualsiasi</option>
              {Object.entries(NOMI_DIFFICOLTA).map(([v, t]) => (
                <option key={v} value={v}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="pu-disl">Dislivello massimo (m)</label>
            <input
              id="pu-disl"
              type="number"
              min={0}
              value={f.disl || ''}
              onChange={(e) => cambia({ disl: Number(e.target.value) || 0 })}
            />
          </div>
          <div>
            <label htmlFor="pu-ore">Durata massima (ore)</label>
            <input
              id="pu-ore"
              type="number"
              min={0}
              step={0.5}
              value={f.ore || ''}
              onChange={(e) => cambia({ ore: Number(e.target.value) || 0 })}
            />
          </div>
          <div>
            <label htmlFor="pu-ritrovo">Ritrovo</label>
            <select id="pu-ritrovo" value={f.ritrovo} onChange={(e) => cambia({ ritrovo: e.target.value })}>
              <option value="">Qualsiasi</option>
              {ritrovi.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </div>
        </div>
        <label className="check">
          <input
            type="checkbox"
            {...INTERRUTTORE}
            checked={f.escludiRecenti}
            onChange={(e) => cambia({ escludiRecenti: e.target.checked })}
          />{' '}
          Escludi i percorsi fatti negli ultimi 12 mesi
        </label>
        <p className="meta" data-testid="riepilogo-assistente">
          {q.data.schede.titolo} · {ris.length} percorsi, {ok.length} compatibili con i filtri
        </p>
        {msg && <Messaggio testo={msg.testo} ok={msg.ok} />}
      </div>
      {mostrate.length ? (
        mostrate.map((r, i) => (
          <article key={r.nome} className="card proposta">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '.5rem' }}>
              <h3 style={{ margin: 0 }}>
                {i + 1}. {r.nome}
              </h3>
              <span className="punteggio" title="Punteggio su 100">
                {r.punteggio}
              </span>
            </div>
            <p className="meta">
              {[
                r.difficolta,
                r.lunghezza,
                r.dislivello && `dislivello ${r.dislivello}`,
                r.durata,
                r.quotaMaxTesto && `max ${r.quotaMaxTesto}`,
              ]
                .filter(Boolean)
                .join(' · ')}
              {r.ritrovoNome ? ` · ritrovo ${r.ritrovoNome}` : ''}
            </p>
            <ul className="motivi">
              {r.pro.map((t) => (
                <li key={t} className="pro">
                  {t}
                </li>
              ))}
              {r.contro.map((t) => (
                <li key={t} className="contro">
                  {t}
                </li>
              ))}
            </ul>
            <p className="meta">
              {r.ultimaData
                ? `Ultima volta il ${dataIt(r.ultimaData)}${r.mediaPresenti !== null ? `, in media ${num(r.mediaPresenti)} presenti` : ''}`
                : r.anni.length
                  ? `Proposta nel ${r.anni.join(', ')} (nessuna presenza registrata)`
                  : 'Mai registrata'}
            </p>
            {(r.descrizione || r.ritrovo || r.storia.length > 0) && (
              <details>
                <summary>Descrizione e ritrovo</summary>
                {r.descrizione && <p>{r.descrizione}</p>}
                {r.ritrovo && <p>Ritrovo; {r.ritrovo}</p>}
                {r.storia.length > 0 && (
                  <p>
                    Uscite registrate;{' '}
                    {r.storia.map((e) => dataIt(e.data) + (e.presenti ? ` (${e.presenti} presenti)` : '')).join(', ')}
                  </p>
                )}
              </details>
            )}
            <button
              type="button"
              className="btn sec pic"
              onClick={() =>
                void copia(annuncio(r, f.data)).then((x) =>
                  setMsg({
                    testo: x ? `Annuncio di ${r.nome} copiato.` : 'Il browser non permette di copiare.',
                    ok: x,
                  }),
                )
              }
            >
              Copia annuncio
            </button>
          </article>
        ))
      ) : (
        <div className="card vuoto-msg">
          Nessun percorso rispetta i filtri. Prova ad allargarli o togli &quot;Escludi i percorsi fatti negli ultimi 12
          mesi&quot;.
        </div>
      )}
      {ok.length > 5 && (
        <button type="button" className="btn sec" onClick={() => setTutte((x) => !x)}>
          {tutte ? 'Mostra solo le prime 5' : `Mostra altre ${Math.min(ok.length, 20) - 5}`}
        </button>
      )}
      <details className="card scorri" style={{ marginTop: '1rem' }}>
        <summary>Tutti i percorsi ({ris.length})</summary>
        <table className="tabella-schede">
          <thead>
            <tr>
              <th>Percorso</th>
              <th>Difficoltà</th>
              <th>Km</th>
              <th>Dislivello</th>
              <th>Quota max</th>
              <th>Ultima volta</th>
              <th>Esito</th>
            </tr>
          </thead>
          <tbody>
            {ris.map((r) => (
              <tr key={r.nome}>
                <td data-etichetta="Percorso">{r.nome}</td>
                <td data-etichetta="Difficoltà">{r.difficolta}</td>
                <td data-etichetta="Km">{r.km !== null ? num(r.km) : ''}</td>
                <td data-etichetta="Dislivello">{r.disl !== null ? `${num(r.disl)} m` : ''}</td>
                <td data-etichetta="Quota max">{r.quotaMax ? `${num(r.quotaMax)} m` : ''}</td>
                <td data-etichetta="Ultima volta">
                  {r.ultimaData ? dataIt(r.ultimaData) : r.anni.length ? `nel ${r.anni[r.anni.length - 1]}` : '—'}
                </td>
                <td data-etichetta="Esito">
                  {r.esclusa.length ? (
                    <span className="tag terra">{r.esclusa[0]}</span>
                  ) : (
                    <span className="tag">{r.punteggio}/100</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
