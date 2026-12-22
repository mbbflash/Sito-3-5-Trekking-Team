// Livelli, badge e sfide dell'anno (change livelli-badge-sfide, spec livelli-e-badge). I conti li fa calcolaGioco nel
// browser da /api/mie, dai riconoscimenti del direttivo e dai totali del gruppo, anche dalla copia offline.
// Niente classifiche: si vedono solo i numeri del socio e i totali di tutto il gruppo.

import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { Modale } from '../../componenti/Pagina';
import { Scudo } from '../../componenti/Scudo';
import { BarraGruppo, useGruppo } from '../../componenti/BarraGruppo';
import { ICONE } from '../../componenti/icone-svg';
import { dataIt, giornoRoma, oggiRoma } from '../../date';
import { apiSocio } from '../../pwa/area-offline';
import { PREFISSO_BADGE } from '../../pwa/dispositivo';
import { useFunzione, useMie } from '../../query';
import { calcolaGioco, LIVELLI, type Badge, type Gioco, type Riconoscimento } from '../../../shared/gioco';
import { migliaia } from '../../../shared/traguardi';
import { useIo } from './Area';
import { useCompagni } from './Storico';
import { useAmici } from './PortaAmico';
import { useIdee } from './Idee';

/** Giorni in cui un badge preso resta segnato "nuovo". */
const GIORNI_NUOVO = 14;
const ORDINE_FAMIGLIE = [
  'Dal direttivo',
  'Presenze',
  'Chilometri',
  'Salita',
  'Stagioni e calendario',
  'Strada condivisa',
  'Fedeltà e gruppo',
  'Difficoltà',
  'Insieme',
  'A sorpresa',
];

/** Gioco del socio collegato, oppure null finché i dati non arrivano o con la funzione spenta. */
export function useGioco(): Gioco | null {
  const acceso = useFunzione('gioco');
  const mie = useMie(acceso).data;
  const ric = useQuery({
    queryKey: ['riconoscimenti'],
    queryFn: () => apiSocio<Riconoscimento[]>('/api/mie/riconoscimenti'),
    enabled: acceso,
  });
  const gruppo = useGruppo(acceso);
  const compagni = useCompagni();
  // badge "Cicerone" e "Idea in cammino" (change area-soci-nuove-funzioni): solo con le loro funzioni accese
  const amiciAccesa = useFunzione('porta_amico');
  const ideeAccese = useFunzione('idee_soci');
  const conAmici = acceso && amiciAccesa;
  const conIdee = acceso && ideeAccese;
  const amici = useAmici(conAmici);
  const idee = useIdee(conIdee);
  // si calcola solo con tutte le risposte arrivate (o fallite): altrimenti un badge che dipende da quelle
  // sembrerebbe nuovo e aprirebbe la finestra
  const pronti =
    !ric.isPending &&
    !gruppo.isPending &&
    !compagni.isPending &&
    !(conAmici && amici.isPending) &&
    !(conIdee && idee.isPending);
  const r = ric.data;
  const g = gruppo.data;
  const diversi = compagni.data?.diversi ?? null;
  const amiciSoci = conAmici && amici.data?.acceso ? amici.data.soci : null;
  const ideeDati = conIdee && idee.data?.acceso ? idee.data.mie : null;
  const ideeFatte = useMemo(
    () => ideeDati?.filter((x) => x.stato === 'realizzata').map((x) => (x.deciso ?? x.creato).slice(0, 10)) ?? null,
    [ideeDati],
  );
  return useMemo(
    () =>
      acceso && mie && pronti
        ? calcolaGioco({
            iscrizioni: mie,
            riconoscimenti: r ?? [],
            gruppo: g ?? null,
            compagniDiversi: diversi,
            oggi: oggiRoma(),
            amiciSoci,
            ideeRealizzate: ideeFatte,
          })
        : null,
    [acceso, mie, pronti, r, g, diversi, amiciSoci, ideeFatte],
  );
}

const giorni = (da: string, a: string) => (Date.parse(a) - Date.parse(da)) / 864e5;
const eNuovo = (b: Badge, oggi: string) => !!b.preso && giorni(b.preso, oggi) <= GIORNI_NUOVO;
const plurale = (n: number, uno: string, tanti: string) => `${migliaia(n)} ${n === 1 ? uno : tanti}`;

/** Profilo della montagna con le tappe dei livelli e "sei qui". */
function ProfiloLivelli({ indice }: { indice: number }) {
  const punti: [number, number][] = [
    [20, 132],
    [95, 118],
    [170, 104],
    [245, 86],
    [330, 66],
    [410, 48],
    [490, 32],
    [575, 12],
  ];
  const linea = (fino: number) =>
    'M0 150 L0 138 ' +
    punti
      .slice(0, fino + 1)
      .map(([x, y]) => `L${x} ${y}`)
      .join(' ');
  const qui = punti[indice] ?? [20, 132];
  return (
    <svg className="gioco-profilo" viewBox="0 0 600 150" aria-hidden="true">
      <path d={`${linea(7)} L600 20 L600 150Z`} fill="var(--tenue)" />
      <path d={`${linea(indice)} L${qui[0]} 150Z`} fill="var(--primario)" opacity=".9" />
      {punti.map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={i === indice ? 9 : 5}
          fill="var(--superficie, #fff)"
          stroke="var(--primario)"
          strokeWidth={i === indice ? 4 : 2}
        />
      ))}
      <text
        x={Math.min(Math.max(qui[0], 40), 560)}
        y={qui[1] - 17}
        textAnchor="middle"
        className="gioco-qui"
        fill="var(--primario)"
      >
        sei qui
      </text>
    </svg>
  );
}

export function CardLivello({ g }: { g: Gioco }) {
  const l = g.livello;
  return (
    <section className="card gioco-livello" data-testid="gioco-livello" aria-labelledby="gioco-livello-titolo">
      <div className="gioco-livello-testa">
        <span className="gioco-livello-n" aria-hidden="true">
          {l.indice + 1}
        </span>
        <div>
          <span className="meta">Il tuo livello</span>
          <h3 id="gioco-livello-titolo">
            {l.nome}
            {l.stelle > 0 && (
              <span className="gioco-stelle" aria-label={plurale(l.stelle, 'stella', 'stelle')}>
                {' '}
                {'★'.repeat(Math.min(l.stelle, 10))}
                {l.stelle > 10 && ` ×${l.stelle}`}
              </span>
            )}
          </h3>
          <span className="meta">
            quota {migliaia(l.quota)} m · {plurale(g.punti, 'punto', 'punti')}
          </span>
        </div>
      </div>
      <ProfiloLivelli indice={l.indice} />
      <div
        className="gioco-barra"
        role="progressbar"
        aria-label="Verso il prossimo livello"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(l.avanzamento * 100)}
      >
        <i style={{ width: `${l.avanzamento * 100}%` }} />
      </div>
      {l.prossimo && (
        <p className="meta gioco-prossimo">
          Ancora <b>{plurale(l.prossimo.escursioni, 'escursione', 'escursioni')}</b>{' '}
          {l.indice + 1 < LIVELLI.length ? `per arrivare a ${l.prossimo.nome}` : `per ${l.prossimo.nome}`}
        </p>
      )}
      <details className="gioco-regole">
        <summary>Come si fanno i punti</summary>
        <ul>
          <li>Escursione fatta: 10 punti; evento (cena, festa, serata): 5</li>
          <li>Auto messa a disposizione con posti per altri: 3 in più</li>
          <li>Prima uscita in una stagione nuova dell&apos;anno: 5 in più</li>
          <li>Punti dati dal direttivo, con il motivo qui sotto</li>
        </ul>
        <p className="meta">Conta esserci: chi va piano sale come gli altri. Il livello non scende mai.</p>
        <ol className="gioco-scala">
          {LIVELLI.map((x, i) => (
            <li key={x.nome} className={i === l.indice ? 'qui' : i < l.indice ? 'fatto' : ''}>
              <b>{x.nome}</b> <span className="meta">da {x.soglia} punti</span>
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}

function TesseraBadge({ b, oggi }: { b: Badge; oggi: string }) {
  const preso = b.grado > 0;
  return (
    <li className={preso ? 'preso' : 'da-prendere'} data-badge={b.chiave.split(':')[0]} title={b.regola}>
      <Scudo icona={b.icona} grado={b.grado} gradi={b.gradi} anno={b.anno} speciale={b.tipo === 'speciale'} />
      <b>{b.nome}</b>
      <span className="meta">
        {b.tipo === 'speciale' ? b.regola : preso && !b.manca ? `preso il ${dataIt(b.preso ?? oggi)}` : b.manca}
        {b.tipo === 'speciale' && b.da && ` · da ${b.da}`}
      </span>
      {preso && eNuovo(b, oggi) && <span className="tag gioco-nuovo">nuovo</span>}
    </li>
  );
}

export function CollezioneBadge({ g }: { g: Gioco }) {
  const oggi = oggiRoma();
  const presi = g.badge.filter((b) => b.grado > 0).length;
  // in vista solo i badge presi, gli altri dietro un pulsante (change area-soci-compatta)
  const [tutti, setTutti] = useState(presi === 0);
  const mostrati = tutti ? g.badge : g.badge.filter((b) => b.grado > 0);
  const famiglie = new Map<string, Badge[]>();
  for (const b of mostrati) famiglie.set(b.famiglia, [...(famiglie.get(b.famiglia) ?? []), b]);
  const ordine = [...famiglie.keys()].sort((a, b) => {
    const ia = ORDINE_FAMIGLIE.indexOf(a);
    const ib = ORDINE_FAMIGLIE.indexOf(b);
    // le sfide degli anni passati in fondo, dalla più recente
    if (ia < 0 && ib < 0) return b.localeCompare(a);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  return (
    <section className="card" data-testid="gioco-badge" aria-labelledby="gioco-badge-titolo">
      <h3 id="gioco-badge-titolo">I tuoi badge</h3>
      <p className="meta">
        {presi} presi. Quelli da prendere dicono quanto manca; alcuni si scoprono solo prendendoli.
      </p>
      {/* con i soli badge presi niente gruppi: stanno tutti in una griglia sola, più corta */}
      {!tutti ? (
        <ul className="gioco-badge">
          {mostrati.map((b) => (
            <TesseraBadge key={b.chiave} b={b} oggi={oggi} />
          ))}
        </ul>
      ) : (
        <div className="gioco-famiglie">
          {ordine.map((f) => (
            <div key={f} className="gioco-famiglia">
              <h4>{f}</h4>
              <ul className="gioco-badge">
                {(famiglie.get(f) ?? []).map((b) => (
                  <TesseraBadge key={b.chiave} b={b} oggi={oggi} />
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      {presi > 0 && presi < g.badge.length && (
        <button type="button" className="btn sec pic mostra-tutto" onClick={() => setTutti((v) => !v)}>
          {tutti ? 'Mostra solo quelli presi' : `Mostra tutti i badge (${g.badge.length})`}
        </button>
      )}
      {g.puntiDirettivo.length > 0 && (
        <div className="gioco-famiglia" data-testid="gioco-punti-direttivo">
          <h4>Punti dal direttivo</h4>
          <ul className="storico-auto">
            {g.puntiDirettivo.map((r) => (
              <li key={r.id}>
                <span>
                  {r.motivo}
                  <span className="meta">
                    {' '}
                    · {dataIt(giornoRoma(r.creato))}
                    {r.da && `, da ${r.da}`}
                  </span>
                </span>
                <b>+{r.punti}</b>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/** Timbro del passaporto: cerchio tratteggiato con la montagna e il mese. */
function Timbro({ mese, i }: { mese: string; i: number }) {
  const r = [-10, 6, -4, 9, -7, 4][i % 6];
  return (
    <svg viewBox="0 0 60 60" className="gioco-timbro" style={{ transform: `rotate(${r}deg)` }} aria-hidden="true">
      <circle cx="30" cy="30" r="26" fill="none" stroke="var(--primario)" strokeWidth="2.5" strokeDasharray="3 2" />
      <circle cx="30" cy="30" r="20" fill="none" stroke="var(--primario)" strokeWidth="1.5" />
      <path d="M17 39l8-12 5 6 4-5 9 11z" fill="var(--primario)" />
      <text x="30" y="21" textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--primario)">
        {mese.slice(0, 3).toUpperCase()}
      </text>
    </svg>
  );
}

export function Passaporto({ g }: { g: Gioco }) {
  const timbri = g.passaporto.filter((m) => m.uscita).length;
  const ultimi = g.passaporto
    .flatMap((m) => (m.uscita ? [{ ...m, uscita: m.uscita }] : []))
    .slice(-3)
    .reverse();
  return (
    <section className="card" data-testid="gioco-passaporto" aria-labelledby="gioco-pass-titolo">
      <div className="gioco-testa">
        <h3 id="gioco-pass-titolo">Passaporto {g.anno}</h3>
        <span className="tag terra">{timbri} timbri su 12</span>
      </div>
      <ol className="gioco-pass">
        {g.passaporto.map((m, i) => (
          <li
            key={m.mese}
            className={m.uscita ? 'ok' : ''}
            title={m.uscita ? `${m.uscita.titolo}, ${dataIt(m.uscita.data)}` : undefined}
          >
            {m.uscita ? <Timbro mese={m.nome} i={i} /> : null}
            {m.uscita ? (
              <span className="solo-lettori">
                {m.nome}: {m.uscita.titolo}
              </span>
            ) : (
              <span className="gioco-mese">
                {m.nome.slice(0, 3)}
                <span className="solo-lettori">{m.nome.slice(3)}, nessuna uscita</span>
              </span>
            )}
          </li>
        ))}
      </ol>
      {ultimi.length > 0 && (
        <ul className="storico-auto gioco-ultimi">
          {ultimi.map((m) => (
            <li key={m.mese}>
              <span>
                {m.nome.charAt(0).toUpperCase() + m.nome.slice(1)} · {m.uscita.titolo}
              </span>
              <span className="meta">{dataIt(m.uscita.data)}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="meta">Con un timbro in ogni mese, a fine anno arriva la sfida “Passaporto pieno”.</p>
    </section>
  );
}

export function SfideAnno({ g }: { g: Gioco }) {
  const fatte = g.sfide.filter((s) => s.preso).length;
  return (
    <section className="card" data-testid="gioco-sfide" aria-labelledby="gioco-sfide-titolo">
      <div className="gioco-testa">
        <h3 id="gioco-sfide-titolo">Sfide {g.anno}</h3>
        <span className="tag terra">
          {fatte} {fatte === 1 ? 'completata' : 'completate'}
        </span>
      </div>
      <ul className="gioco-sfide">
        {g.sfide.map((s) => (
          <li key={s.id} data-sfida={s.id}>
            <Scudo icona={s.icona} grado={s.preso ? 1 : 0} gradi={1} anno={g.anno} />
            <div>
              <b>{s.nome}</b> <span className="meta">{s.regola}</span>
              <div
                className="gioco-barra accento"
                role="progressbar"
                aria-label={s.nome}
                aria-valuemin={0}
                aria-valuemax={s.soglia}
                aria-valuenow={Math.min(s.valore, s.soglia)}
              >
                <i style={{ width: `${Math.min(1, s.valore / s.soglia) * 100}%` }} />
              </div>
              <span className="meta">{s.preso ? `fatta il ${dataIt(s.preso)}` : s.testo}</span>
            </div>
          </li>
        ))}
      </ul>
      <p className="meta">Il 1° gennaio si riparte; le sfide completate restano nella collezione con il loro anno.</p>
    </section>
  );
}

// ---------- badge nuovo ----------

const chiaveVisti = (id: number) => PREFISSO_BADGE + id;
function leggiVisti(id: number): Set<string> | null {
  try {
    const v = localStorage.getItem(chiaveVisti(id));
    return v ? new Set(JSON.parse(v) as string[]) : null;
  } catch {
    return null;
  }
}
function salvaVisti(id: number, chiavi: Iterable<string>) {
  try {
    localStorage.setItem(chiaveVisti(id), JSON.stringify([...chiavi]));
  } catch {
    /* senza localStorage la finestra non si apre: resta la collezione */
  }
}

/** Finestra "Badge nuovo": alla prima visita segna tutto come visto, poi mostra i badge presi dopo. */
export function BadgeNuovi({ g }: { g: Gioco }) {
  const io = useIo();
  const [coda, setCoda] = useState<Badge[]>([]);
  useEffect(() => {
    const presi = g.badge.filter((b) => b.grado > 0);
    const visti = leggiVisti(io.id);
    if (!visti) {
      salvaVisti(
        io.id,
        presi.map((b) => b.chiave),
      );
      return;
    }
    setCoda(presi.filter((b) => !visti.has(b.chiave)));
  }, [g, io.id]);
  const b = coda[0];
  if (!b) return null;
  const chiudi = () => {
    const visti = leggiVisti(io.id) ?? new Set<string>();
    visti.add(b.chiave);
    salvaVisti(io.id, visti);
    setCoda((c) => c.slice(1));
  };
  return <FinestraBadge b={b} chiudi={chiudi} nome={`${io.nome} ${io.cognome}`.trim()} />;
}

/** SVG dello scudo con i colori del tema chiaro, per l'immagine da condividere. */
function svgScudo(b: Badge): string {
  const anno = b.anno ? '#7a4f0c' : '#730b2d';
  const icona = ICONE[b.icona] ?? ICONE.stella ?? '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 88"><path d="M40 3l33 12v28c0 20-15 34-33 42C22 77 7 63 7 43V15z" fill="${anno}" stroke="${anno}" stroke-width="2.5"/><path d="M15 13h50" stroke="#fff" stroke-width="3" opacity=".9"/><rect x="31" y="10.5" width="18" height="5" fill="${b.anno ? '#fff' : '#c23a62'}"/><svg x="22" y="${b.anno ? 24 : 27}" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${icona}</svg>${b.anno ? `<text x="40" y="74" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="12" fill="#fff">${b.anno}</text>` : ''}</svg>`;
}

/** Immagine 1080 × 1350 del badge, disegnata nel browser. */
async function immagineBadge(b: Badge, nome: string): Promise<Blob | null> {
  const c = document.createElement('canvas');
  c.width = 1080;
  c.height = 1350;
  const x = c.getContext('2d');
  if (!x) return null;
  x.fillStyle = '#730b2d';
  x.fillRect(0, 0, 1080, 1350);
  // segnavia in alto
  x.fillStyle = '#fff';
  x.fillRect(90, 110, 80, 24);
  x.fillStyle = '#c23a62';
  x.fillRect(170, 110, 80, 24);
  x.fillStyle = '#fff';
  x.fillRect(250, 110, 80, 24);
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgScudo(b).replace(/#730b2d/g, '#5a0822'))}`;
  await img.decode().catch(() => undefined);
  x.fillStyle = '#f6e7ec';
  x.beginPath();
  x.arc(540, 560, 300, 0, Math.PI * 2);
  x.fill();
  x.drawImage(img, 330, 330, 420, 462);
  x.fillStyle = '#fff';
  x.textAlign = 'center';
  x.font = "700 92px 'Barlow Semi Condensed', 'Arial Narrow', sans-serif";
  x.fillText(b.nome, 540, 1000, 960);
  x.font = '500 44px Barlow, system-ui, sans-serif';
  x.fillStyle = '#f6e7ec';
  x.fillText(nome, 540, 1075, 960);
  x.font = "600 40px 'Barlow Semi Condensed', 'Arial Narrow', sans-serif";
  x.fillText('Tre Quinti Trekking', 540, 1240);
  return new Promise((ok) => c.toBlob(ok, 'image/png'));
}

function FinestraBadge({ b, chiudi, nome }: { b: Badge; chiudi: () => void; nome: string }) {
  const [esito, setEsito] = useState('');
  const condividi = async () => {
    const blob = await immagineBadge(b, nome);
    if (!blob) return setEsito('Non sono riuscito a preparare l’immagine.');
    const file = new File([blob], `badge-${b.chiave.replace(/[^a-z0-9]+/gi, '-')}.png`, { type: 'image/png' });
    if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: b.nome });
      } catch {
        /* condivisione annullata */
      }
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    setEsito('Immagine scaricata.');
  };
  return (
    <Modale chiudi={chiudi}>
      <div className="gioco-finestra" data-testid="badge-nuovo">
        <span className="tag">{b.tipo === 'speciale' ? 'Badge dal direttivo' : 'Badge nuovo'}</span>
        <Scudo
          icona={b.icona}
          grado={b.gradi}
          gradi={b.gradi}
          anno={b.anno}
          speciale={b.tipo === 'speciale'}
          classe="gioco-scudo-grande"
        />
        <h2>{b.nome}</h2>
        <p>{b.regola}</p>
        {b.da && <p className="meta">Da {b.da}</p>}
        {esito && (
          <p className="meta" role="status">
            {esito}
          </p>
        )}
        <div className="azioni-finestra">
          <button type="button" className="btn" onClick={() => void condividi()}>
            Condividi
          </button>
          <button type="button" className="btn sec" onClick={chiudi}>
            Chiudi
          </button>
        </div>
      </div>
    </Modale>
  );
}

// ---------- dove compare ----------

/** In "I miei eventi": livello, badge, sfide e passaporto, barra del gruppo. */
export function GiocoMieiEventi({ g }: { g: Gioco }) {
  // l'obiettivo di gruppo resta solo in Bacheca (change area-soci-compatta)
  return (
    <>
      <BadgeNuovi g={g} />
      <CardLivello g={g} />
      <CollezioneBadge g={g} />
      <div className="storico-griglia gioco-griglia">
        <SfideAnno g={g} />
        <Passaporto g={g} />
      </div>
    </>
  );
}

/** In Bacheca: il prossimo obiettivo e la barra del gruppo. */
export function GiocoBacheca() {
  const g = useGioco();
  const gruppo = useGruppo(!!g).data;
  if (!g) return null;
  return (
    <>
      <BadgeNuovi g={g} />
      <Link className="card gioco-bacheca" to="/area/traguardi" data-testid="gioco-bacheca">
        <span className="gioco-livello-n" aria-hidden="true">
          {g.livello.indice + 1}
        </span>
        <div>
          <b>
            Livello {g.livello.nome} · {plurale(g.punti, 'punto', 'punti')}
          </b>
          {g.prossimo && <div className="meta">Prossimo obiettivo: {g.prossimo}</div>}
        </div>
      </Link>
      {gruppo?.obiettivo ? <BarraGruppo gruppo={gruppo} contributo={g.contributo} mese={g.meseInCorso} /> : null}
    </>
  );
}
