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
import { api, ErroreApi } from '../../api';
import { Messaggio, Modale } from '../../componenti/Pagina';
import { dataIt } from '../../date';
import { copia } from './SociDirettivo';

const messaggioDi = (e: unknown) => (e instanceof ErroreApi ? e.message : 'Errore di rete');
const num = (n: number) => (Math.round(n * 10) / 10).toLocaleString('it-IT');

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
                <td>{dataIt(g.data)}</td>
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
      )}
    </div>
  );
}

// ---------- Statistiche ----------

interface Mancante {
  id: number;
  titolo: string;
  data: string;
  km: number;
  dislivello: number;
  scheda: boolean;
  persone: string[];
}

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
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['admin', 'statistiche'],
    queryFn: () => api<FoglioStatistiche>('/api/admin/statistiche'),
  });
  const [anno, setAnno] = useState(0);
  const [cerca, setCerca] = useState('');
  const [ordine, setOrdine] = useState<Ordine>('uscite');
  const aggiorna = async () => {
    await qc.fetchQuery({
      queryKey: ['admin', 'statistiche'],
      queryFn: () => api<FoglioStatistiche>('/api/admin/statistiche?aggiorna=1'),
    });
    await qc.invalidateQueries({ queryKey: ['admin', 'statistiche', 'mancanti'] });
  };
  const righe = q.data?.righe;
  const r = useMemo(() => riepilogo(righe ?? [], anno, cerca), [righe, anno, cerca]);
  if (!q.data) return q.isError ? <Messaggio testo={q.error.message} /> : <p className="meta">Caricamento…</p>;
  if (!q.data.configurato || q.data.messaggio)
    return (
      <>
        <div className="card">
          <h3>Statistiche</h3>
          <Messaggio testo={q.data.messaggio ?? 'Foglio statistiche non configurato.'} />
        </div>
        <GradimentoUscite />
      </>
    );
  const persone = [...r.persone].sort((a, b) =>
    ordine === 'nome' ? a.nome.localeCompare(b.nome, 'it') : b[ordine] - a[ordine] || a.nome.localeCompare(b.nome),
  );
  return (
    <>
      <div className="card">
        <h3>Statistiche delle uscite</h3>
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
          <button type="button" className="btn sec pic" onClick={() => void aggiorna()}>
            Aggiorna dal foglio
          </button>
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
      </div>
      <div className="card scorri">
        <h3>Uscite ({r.uscite.length})</h3>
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
      </div>
      <UsciteMancanti />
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

function UsciteMancanti() {
  const q = useQuery({
    queryKey: ['admin', 'statistiche', 'mancanti'],
    queryFn: () =>
      api<{ configurato: boolean; uscite: Mancante[]; nomi?: string[] }>('/api/admin/statistiche/mancanti'),
  });
  const [aperta, setAperta] = useState<Mancante | null>(null);
  if (!q.data?.uscite.length) return null;
  return (
    <div className="card" data-testid="uscite-mancanti">
      <h3>Uscite non ancora nel foglio ({q.data.uscite.length})</h3>
      <ul>
        {q.data.uscite.map((u) => (
          <li key={u.id}>
            {dataIt(u.data)} {u.titolo} · {u.persone.length} presenti{' '}
            <button type="button" className="btn sec pic" onClick={() => setAperta(u)}>
              Aggiungi al foglio
            </button>
          </li>
        ))}
      </ul>
      {aperta && <AggiungiAlFoglio u={aperta} nomi={q.data.nomi ?? []} chiudi={() => setAperta(null)} />}
    </div>
  );
}

/** Anteprima delle righe da scrivere: si tolgono o aggiungono persone e si correggono ore, km e dislivello. */
function AggiungiAlFoglio({ u, nomi, chiudi }: { u: Mancante; nomi: string[]; chiudi: () => void }) {
  const qc = useQueryClient();
  const chiedi = useConferma();
  const [persone, setPersone] = useState(u.persone.map((nome) => ({ nome, si: true })));
  const [nuovo, setNuovo] = useState('');
  const [ore, setOre] = useState('');
  const [km, setKm] = useState(String(u.km || ''));
  const [disl, setDisl] = useState(String(u.dislivello || ''));
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const scelte = persone.filter((p) => p.si);
  const scrivi = async () => {
    const ok = await chiedi({
      titolo: `Scrivere ${scelte.length} righe nella scheda DatiEscursioni${u.data.slice(0, 4)}?`,
      testo:
        'Le righe vengono aggiunte al foglio Google delle statistiche; per toglierle bisogna farlo a mano nel foglio.',
      conferma: 'Scrivi nel foglio',
    });
    if (!ok) return;
    try {
      const r = await api<{ scritte: number }>('/api/admin/statistiche/aggiungi', {
        method: 'POST',
        body: { evento_id: u.id, righe: scelte.map((p) => ({ socio: p.nome, ore, km, disl })) },
      });
      setMsg({ testo: `${r.scritte} righe scritte nel foglio.`, ok: true });
      await qc.invalidateQueries({ queryKey: ['admin', 'statistiche'] });
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    }
  };
  return (
    <Modale chiudi={chiudi}>
      <h2>Aggiungi al foglio</h2>
      <p className="meta">
        {dataIt(u.data)} · {u.titolo}
      </p>
      {!u.scheda && (
        <div className="msg attenzione">
          Nel foglio manca la scheda DatiEscursioni{u.data.slice(0, 4)}: creala prima di scrivere.
        </div>
      )}
      <div className="riga">
        <div>
          <label htmlFor="sa-ore">Ore</label>
          <input id="sa-ore" value={ore} onChange={(e) => setOre(e.target.value)} inputMode="decimal" />
        </div>
        <div>
          <label htmlFor="sa-km">Km</label>
          <input id="sa-km" value={km} onChange={(e) => setKm(e.target.value)} inputMode="decimal" />
        </div>
        <div>
          <label htmlFor="sa-disl">Dislivello</label>
          <input id="sa-disl" value={disl} onChange={(e) => setDisl(e.target.value)} inputMode="numeric" />
        </div>
      </div>
      <fieldset className="scelta">
        <legend>Presenti ({scelte.length})</legend>
        {persone.map((p, i) => (
          <label key={`${p.nome}-${i}`} className="check">
            <input
              type="checkbox"
              checked={p.si}
              onChange={(e) => setPersone((x) => x.map((y, j) => (j === i ? { ...y, si: e.target.checked } : y)))}
            />{' '}
            {p.nome}
          </label>
        ))}
      </fieldset>
      <div className="riga" style={{ alignItems: 'end' }}>
        <div>
          <label htmlFor="sa-nuovo">Presente senza iscrizione</label>
          <input id="sa-nuovo" list="sa-nomi" value={nuovo} onChange={(e) => setNuovo(e.target.value)} />
          <datalist id="sa-nomi">
            {nomi.slice(0, 500).map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
        </div>
        <button
          type="button"
          className="btn sec pic"
          onClick={() => {
            if (nuovo.trim()) setPersone((x) => [...x, { nome: nuovo.trim(), si: true }]);
            setNuovo('');
          }}
        >
          Aggiungi
        </button>
      </div>
      {msg && <Messaggio testo={msg.testo} ok={msg.ok} />}
      <div style={{ display: 'flex', gap: '.5rem', marginTop: '1rem' }}>
        <button className="btn" disabled={!scelte.length || !u.scheda} onClick={() => void scrivi()}>
          Scrivi nel foglio
        </button>
        <button className="btn sec" onClick={chiudi}>
          Chiudi
        </button>
      </div>
    </Modale>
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
  const [msg, setMsg] = useState('');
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
          {q.data.statistiche ? ' e le presenze del foglio statistiche' : ' (foglio statistiche non configurato)'} e
          propone i percorsi più adatti alla data scelta. Regole fisse: stagione e quota, tempo dall&apos;ultima volta,
          partecipazione, varietà e uscite da recuperare.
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
            role="switch"
            checked={f.escludiRecenti}
            onChange={(e) => cambia({ escludiRecenti: e.target.checked })}
          />{' '}
          Escludi i percorsi fatti negli ultimi 12 mesi
        </label>
        <p className="meta" data-testid="riepilogo-assistente">
          {q.data.schede.titolo} · {ris.length} percorsi, {ok.length} compatibili con i filtri
        </p>
        {msg && <Messaggio testo={msg} ok />}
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
                  setMsg(x ? `Annuncio di ${r.nome} copiato.` : 'Il browser non permette di copiare.'),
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
                <td data-etichetta="Dislivello">{r.disl !== null ? `${r.disl} m` : ''}</td>
                <td data-etichetta="Quota max">{r.quotaMax ? `${r.quotaMax} m` : ''}</td>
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
