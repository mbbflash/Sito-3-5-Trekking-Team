import { lazy, Suspense, useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import type { Blocco } from '../../shared/blocchi';
import { useFunzione } from '../query';
import { Icona } from './Icona';

// Blocco "Traccia GPX" della pagina di un'uscita: numeri del percorso, profilo altimetrico e file da scaricare
// (change traccia-gpx). Profilo e numeri sono già nel blocco, calcolati dall'editor al caricamento del file.

type BloccoTraccia = Extract<Blocco, { tipo: 'traccia' }>;

// "Dove sono?" (change uscita-senza-rete): il codice di mappa e GPS si scarica solo al primo tocco del pulsante
const DoveSono = lazy(() => import('./DoveSono'));

// il grafico usa la larghezza vera del contenitore come unità, così le scritte restano di 12 px anche da telefono
const L_BASE = 640;
const H = 200;
const M = { s: 44, d: 10, a: 12, b: 26 };
const numIt = (n: number, dec = 0) =>
  n.toLocaleString('it-IT', { useGrouping: 'always', minimumFractionDigits: dec, maximumFractionDigits: dec });

/** Passi "tondi" per la griglia delle quote e dei km. */
function passi(min: number, max: number, quanti: number): number[] {
  const grezzo = (max - min) / quanti || 1;
  const pot = 10 ** Math.floor(Math.log10(grezzo));
  const passo = [1, 2, 5, 10].map((x) => x * pot).find((x) => x >= grezzo) ?? 10 * pot;
  const out: number[] = [];
  for (let v = Math.ceil(min / passo) * passo; v <= max + 1e-9; v += passo) out.push(+v.toFixed(6));
  return out;
}

export function Traccia({ b }: { b: BloccoTraccia }) {
  const acceso = useFunzione('traccia_gpx');
  const senzaRete = useFunzione('uscita_offline');
  const [dove, setDove] = useState(false);
  const [qui, setQui] = useState<number | null>(null);
  const suKm = useCallback((k: number | null) => setQui(k), []);
  if (!acceso || !b.file) return null;
  const gps = senzaRete && typeof navigator !== 'undefined' && 'geolocation' in navigator;
  const numeri = (
    [
      ['Distanza', b.km != null && numIt(b.km, 1) + ' km'],
      ['Salita', b.salita != null && numIt(b.salita) + ' m'],
      ['Discesa', b.discesa != null && numIt(b.discesa) + ' m'],
      ['Quota massima', b.quota_max != null && numIt(b.quota_max) + ' m'],
      ['Quota minima', b.quota_min != null && numIt(b.quota_min) + ' m'],
    ] as [string, string | false][]
  ).filter((x): x is [string, string] => !!x[1]);
  return (
    <section className="traccia" aria-label="Traccia del percorso">
      <h2>
        <Icona nome="sentiero" /> Il percorso
      </h2>
      {numeri.length > 0 && (
        <dl className="scheda-dati traccia-numeri">
          {numeri.map(([a, v]) => (
            <div key={a}>
              <dt>{a}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {dove && (
        <Suspense fallback={<p className="meta">Preparo la mappa…</p>}>
          <DoveSono file={b.file} profilo={b.profilo} suKm={suKm} chiudi={() => setDove(false)} />
        </Suspense>
      )}
      {b.profilo.length >= 2 ? (
        <Profilo punti={b.profilo} qui={dove ? qui : null} />
      ) : (
        <p className="meta">Il file della traccia non ha le quote: niente profilo altimetrico.</p>
      )}
      <p className="traccia-azioni">
        {gps && !dove && (
          <button type="button" className="btn" onClick={() => setDove(true)}>
            <Icona nome="mirino" /> Dove sono?
          </button>
        )}
        <a className="btn sec" href={b.file} download={b.nome_file || 'traccia.gpx'}>
          Scarica la traccia GPX
        </a>
      </p>
    </section>
  );
}

/** Quota del profilo al km indicato, tra i due punti attorno. */
function quotaAl(punti: [number, number][], km: number): number {
  const i = punti.findIndex(([k]) => k >= km);
  if (i <= 0) return (punti[Math.max(0, i)] ?? punti[punti.length - 1] ?? [0, 0])[1];
  const [k0, q0] = punti[i - 1] as [number, number];
  const [k1, q1] = punti[i] as [number, number];
  return q0 + ((km - k0) / (k1 - k0 || 1)) * (q1 - q0);
}

function Profilo({ punti, qui = null }: { punti: [number, number][]; qui?: number | null }) {
  const rif = useRef<SVGSVGElement>(null);
  const contenitore = useRef<HTMLElement>(null);
  const [sel, setSel] = useState<number | null>(null);
  const [L, setL] = useState(L_BASE);
  useEffect(() => {
    const el = contenitore.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([v]) => {
      const w = Math.round(v?.contentRect.width ?? 0);
      if (w > 0) setL(Math.max(260, w));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const kmFine = (punti[punti.length - 1] as [number, number])[0] || 1;
  const quote = punti.map((p) => p[1]);
  const qMin = Math.min(...quote);
  const qMax = Math.max(...quote);
  // un po' di respiro sopra e sotto, mai meno di 100 m di scala
  const scala = Math.max(100, qMax - qMin);
  const basso = Math.floor((qMin - scala * 0.1) / 10) * 10;
  const alto = Math.ceil((qMax + scala * 0.1) / 10) * 10;
  const x = (k: number) => M.s + (k / kmFine) * (L - M.s - M.d);
  const y = (q: number) => M.a + (1 - (q - basso) / (alto - basso)) * (H - M.a - M.b);
  const linea = punti.map(([k, q], i) => `${i ? 'L' : 'M'}${x(k).toFixed(1)},${y(q).toFixed(1)}`).join('');
  const area = `${linea}L${x(kmFine).toFixed(1)},${H - M.b}L${x(0).toFixed(1)},${H - M.b}Z`;
  const griglia = passi(basso, alto, 4).filter((q) => q > basso && q < alto);
  // le tacche troppo vicine al bordo destro tagliano la scritta
  const tacche = passi(0, kmFine, L < 480 ? 3 : 5).filter((k) => x(k) <= L - 24);

  const muovi = (e: PointerEvent<SVGSVGElement>) => {
    const r = rif.current?.getBoundingClientRect();
    if (!r) return;
    const km = ((((e.clientX - r.left) / r.width) * L - M.s) / (L - M.s - M.d)) * kmFine;
    let migliore = 0;
    punti.forEach(([k], i) => {
      if (Math.abs(k - km) < Math.abs((punti[migliore] as [number, number])[0] - km)) migliore = i;
    });
    setSel(migliore);
  };
  const p = sel !== null ? punti[sel] : undefined;
  return (
    <figure className="traccia-profilo" ref={contenitore}>
      <svg
        ref={rif}
        viewBox={`0 0 ${L} ${H}`}
        role="img"
        aria-label={`Profilo altimetrico: ${numIt(kmFine, 1)} km, quota da ${numIt(qMin)} a ${numIt(qMax)} metri`}
        onPointerMove={muovi}
        onPointerDown={muovi}
        onPointerLeave={() => setSel(null)}
      >
        {griglia.map((q) => (
          <g key={q} className="traccia-griglia">
            <line x1={M.s} x2={L - M.d} y1={y(q)} y2={y(q)} />
            <text x={M.s - 6} y={y(q) + 4} textAnchor="end">
              {numIt(q)}
            </text>
          </g>
        ))}
        <line className="traccia-base" x1={M.s} x2={L - M.d} y1={H - M.b} y2={H - M.b} />
        {tacche.map((k) => (
          <text key={k} className="traccia-km" x={x(k)} y={H - 8} textAnchor="middle">
            {numIt(k, k % 1 ? 1 : 0)} km
          </text>
        ))}
        <path className="traccia-area" d={area} />
        <path className="traccia-linea" d={linea} />
        {qui !== null && (
          <g className="traccia-qui" data-testid="sei-qui">
            <line x1={x(qui)} x2={x(qui)} y1={M.a} y2={H - M.b} />
            <circle cx={x(qui)} cy={y(quotaAl(punti, qui))} r={6} />
            <text x={x(qui) + (x(qui) > L - 70 ? -8 : 8)} y={M.a + 12} textAnchor={x(qui) > L - 70 ? 'end' : 'start'}>
              Sei qui
            </text>
          </g>
        )}
        {p && (
          <g className="traccia-sel">
            <line x1={x(p[0])} x2={x(p[0])} y1={M.a} y2={H - M.b} />
            <circle cx={x(p[0])} cy={y(p[1])} r={5} />
          </g>
        )}
      </svg>
      <figcaption className="meta" aria-live="polite">
        {p
          ? `Al km ${numIt(p[0], 1)}: ${numIt(p[1])} m di quota`
          : 'Passa o tocca il grafico per leggere la quota in ogni punto.'}
      </figcaption>
    </figure>
  );
}
