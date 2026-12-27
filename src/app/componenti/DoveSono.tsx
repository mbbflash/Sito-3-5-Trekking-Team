// "Dove sono?" sul percorso (change uscita-senza-rete, spec pagine-uscite "Dove sono sul percorso" e "Dove sono
// caricato a richiesta"). Si carica con import() al primo tocco del pulsante nel blocco Traccia GPX.
// Il file GPX arriva dalla rete o dalla copia del service worker; la posizione la dà il GPS del telefono, che funziona
// anche senza segnale, e non lascia mai il dispositivo: nessuna richiesta parte da qui con le coordinate.

import './dove-sono.css';
import { useEffect, useMemo, useState } from 'react';
import { leggiGpx } from '../gpx';
import {
  diradare,
  kmCumulati,
  mancano,
  passaggi,
  proiezione,
  scala,
  scegliPassaggio,
  type Coordinate,
} from '../../shared/posizione';
import type { PuntoTraccia } from '../../shared/traccia';
import { Icona } from './Icona';

const L = 400;
const H = 300;
const MARGINE = 24;
/** Oltre questa distanza dalla traccia il testo avvisa. */
const FUORI_M = 200;
/** Oltre questa distanza il punto non si disegna: si è altrove (a casa, in macchina). */
const LONTANO_M = 2000;
/** Precisione oltre cui il GPS si dice impreciso. */
const IMPRECISO_M = 100;

const numIt = (n: number, dec = 0) =>
  n.toLocaleString('it-IT', { useGrouping: 'always', minimumFractionDigits: dec, maximumFractionDigits: dec });
const metriOKm = (m: number) => (m < 1000 ? `${numIt(Math.round(m / 10) * 10)} m` : `${numIt(m / 1000, 1)} km`);

type Gps =
  { stato: 'cerco' } | { stato: 'ok'; pos: Coordinate; precisione: number } | { stato: 'errore'; testo: string };

const ERRORI: Record<number, string> = {
  1: 'La posizione è bloccata: consentila al sito dalle impostazioni del browser e riprova. La traccia resta qui sotto.',
  2: 'Il GPS non trova la posizione. Spostati all’aperto: a volte ci vuole qualche minuto.',
  3: 'Il GPS ci mette troppo. Spostati all’aperto e riprova.',
};

/** Ultimo km letto di ogni traccia: chiudendo e riaprendo "Dove sono?" si riparte da lì. Resta solo in memoria. */
const ultimiKm = new Map<string, number>();

export default function DoveSono({
  file,
  profilo,
  suKm,
  chiudi,
}: {
  file: string;
  profilo: [number, number][];
  /** km del punto in cui si è, per il segno "Sei qui" sul profilo (null per toglierlo) */
  suKm: (km: number | null) => void;
  chiudi: () => void;
}) {
  const [punti, setPunti] = useState<PuntoTraccia[] | null>(null);
  const [erroreFile, setErroreFile] = useState<string | null>(null);
  const [gps, setGps] = useState<Gps>({ stato: 'cerco' });

  useEffect(() => {
    let vivo = true;
    fetch(file)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.text();
      })
      .then((t) => {
        if (vivo) setPunti(leggiGpx(t));
      })
      .catch(() => {
        if (vivo)
          setErroreFile(
            'Non riesco a leggere la traccia. Apri questa pagina una volta con la rete: poi resta sul telefono.',
          );
      });
    return () => {
      vivo = false;
    };
  }, [file]);

  useEffect(() => {
    if (!('geolocation' in navigator)) {
      setGps({ stato: 'errore', testo: 'Questo browser non dà la posizione.' });
      return;
    }
    const id = navigator.geolocation.watchPosition(
      (x) =>
        setGps({
          stato: 'ok',
          pos: { lat: x.coords.latitude, lon: x.coords.longitude },
          precisione: x.coords.accuracy,
        }),
      (e) =>
        setGps((g) => (g.stato === 'ok' ? g : { stato: 'errore', testo: ERRORI[e.code] ?? (ERRORI[2] as string) })),
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 60_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, []);

  const km = useMemo(() => (punti ? kmCumulati(punti) : null), [punti]);
  const vicini = useMemo(
    () => (punti && km && gps.stato === 'ok' ? passaggi(punti, km, gps.pos) : []),
    [punti, km, gps],
  );
  // dove la traccia passa due volte (andata e ritorno, arrivo di un anello) il km si sceglie da quello di prima, e chi
  // cammina può correggerlo
  const [kmScelto, setKmScelto] = useState<number | null>(() => ultimiKm.get(file) ?? null);
  const qui = useMemo(() => scegliPassaggio(vicini, kmScelto), [vicini, kmScelto]);
  const altro = qui && vicini.find((x) => x.km !== qui.km);
  const vicino = !!qui && qui.distanza <= LONTANO_M;

  useEffect(() => suKm(vicino && qui ? qui.km : null), [vicino, qui, suKm]);
  useEffect(() => {
    if (!vicino || !qui) return;
    ultimiKm.set(file, qui.km);
    setKmScelto(qui.km);
  }, [vicino, qui, file]);
  useEffect(() => () => suKm(null), [suKm]);

  const kmFine = km?.[km.length - 1] ?? 0;
  const resto = qui && vicino ? mancano(profilo, kmFine, qui.km) : null;

  return (
    <section className="dove-sono" aria-labelledby="titolo-dove-sono" data-testid="dove-sono">
      <div className="dove-sono-testa">
        <h3 id="titolo-dove-sono">
          <Icona nome="mirino" /> Dove sono
        </h3>
        <button type="button" className="btn sec pic" onClick={chiudi}>
          Smetti
        </button>
      </div>
      {erroreFile && <p className="meta">{erroreFile}</p>}
      {punti && km && (
        <Mappa punti={punti} km={km} gps={gps.stato === 'ok' && vicino ? gps : null} kmQui={vicino ? qui?.km : null} />
      )}
      <div aria-live="polite">
        {gps.stato === 'cerco' && <p className="meta">Cerco il segnale GPS: all’aperto ci vuole qualche secondo.</p>}
        {gps.stato === 'errore' && <p className="dove-sono-avviso">{gps.testo}</p>}
        {qui && !vicino && (
          <p className="dove-sono-avviso">
            Sei a {metriOKm(qui.distanza)} dalla traccia: il punto non si vede sulla mappa.
          </p>
        )}
        {qui && vicino && resto && (
          <>
            {qui.distanza > FUORI_M && (
              <p className="dove-sono-avviso" data-testid="fuori-traccia">
                Sei a {metriOKm(qui.distanza)} dalla traccia.
              </p>
            )}
            <dl className="scheda-dati traccia-numeri dove-sono-numeri">
              <div>
                <dt>Fatti</dt>
                <dd>{numIt(qui.km, 1)} km</dd>
              </div>
              <div>
                <dt>Mancano</dt>
                <dd>{numIt(resto.km, 1)} km</dd>
              </div>
              {resto.salita !== null && (
                <div>
                  <dt>Salita che manca</dt>
                  <dd>{numIt(resto.salita)} m</dd>
                </div>
              )}
              {qui.quota !== null && (
                <div>
                  <dt>Quota qui</dt>
                  <dd>{numIt(Math.round(qui.quota))} m</dd>
                </div>
              )}
            </dl>
            {altro && (
              <p className="dove-sono-avviso" data-testid="due-passaggi">
                Qui la traccia passa due volte.{' '}
                <button type="button" className="btn sec pic" onClick={() => setKmScelto(altro.km)}>
                  Sono al km {numIt(altro.km, 1)}
                </button>
              </p>
            )}
          </>
        )}
        {gps.stato === 'ok' && gps.precisione > IMPRECISO_M && (
          <p className="meta">Il GPS è impreciso (circa {metriOKm(gps.precisione)}): il punto può essere spostato.</p>
        )}
      </div>
      <p className="meta" style={{ margin: 0 }}>
        P è la partenza, A l’arrivo. Funziona anche senza rete e la posizione resta sul tuo telefono.
      </p>
    </section>
  );
}

function Mappa({
  punti,
  km,
  gps,
  kmQui,
}: {
  punti: PuntoTraccia[];
  km: number[];
  gps: { pos: Coordinate; precisione: number } | null;
  kmQui: number | null | undefined;
}) {
  const disegno = useMemo(() => {
    const tutti: Coordinate[] = gps ? [...punti, gps.pos] : punti;
    const { xy, metriPerUnita } = proiezione(tutti, { larghezza: L, altezza: H, margine: MARGINE });
    const linea = (ps: PuntoTraccia[]) =>
      diradare(ps, 800)
        .map((p, i) => {
          const [x, y] = xy(p);
          return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join('');
    return { xy, metriPerUnita, tutta: linea(punti) };
  }, [punti, gps]);
  const { xy, metriPerUnita } = disegno;
  // tratto già fatto, fino al punto della traccia più vicino
  const fatta = useMemo(() => {
    if (kmQui == null) return '';
    const n = km.findIndex((k) => k > kmQui);
    const ps = punti.slice(0, n < 0 ? punti.length : Math.max(1, n));
    return diradare(ps, 800)
      .map((p, i) => {
        const [x, y] = xy(p);
        return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join('');
  }, [kmQui, km, punti, xy]);
  const inizio = punti[0] as PuntoTraccia;
  const fine = punti[punti.length - 1] as PuntoTraccia;
  const [xi, yi] = xy(inizio);
  const [xf, yf] = xy(fine);
  // anello: partenza e arrivo nello stesso punto, un solo segno
  const anello = Math.hypot(xf - xi, yf - yi) < 14;
  const s = scala(metriPerUnita, 100);
  const io = gps ? xy(gps.pos) : null;
  const raggio = gps ? Math.min(140, gps.precisione / metriPerUnita) : 0;
  return (
    <svg
      className="dove-sono-mappa"
      viewBox={`0 0 ${L} ${H}`}
      role="img"
      aria-label={
        io
          ? 'Mappa della traccia con la tua posizione, nord in alto'
          : 'Mappa della traccia, nord in alto. La tua posizione compare quando il GPS la trova.'
      }
    >
      <path className="dove-sono-linea" d={disegno.tutta} />
      {fatta && <path className="dove-sono-fatta" d={fatta} />}
      <g className="dove-sono-capo">
        <circle cx={xi} cy={yi} r={9} />
        <text x={xi} y={yi + 4} textAnchor="middle">
          P
        </text>
        {!anello && (
          <>
            <circle cx={xf} cy={yf} r={9} />
            <text x={xf} y={yf + 4} textAnchor="middle">
              A
            </text>
          </>
        )}
      </g>
      {io && (
        <g>
          {raggio > 10 && <circle className="dove-sono-precisione" cx={io[0]} cy={io[1]} r={raggio} />}
          <circle className="dove-sono-onda" cx={io[0]} cy={io[1]} r={7} />
          <circle className="dove-sono-io" cx={io[0]} cy={io[1]} r={7} />
        </g>
      )}
      <g className="dove-sono-nord" transform={`translate(${L - 22} 14)`}>
        <path d="M0 18 L0 2 M-5 8 L0 2 L5 8" />
        <text x={0} y={32} textAnchor="middle">
          N
        </text>
      </g>
      <g className="dove-sono-scala" transform={`translate(12 ${H - 14})`}>
        <path d={`M0 -5 V0 H${s.unita.toFixed(1)} V-5`} />
        <text x={s.unita / 2} y={-8} textAnchor="middle">
          {s.testo}
        </text>
      </g>
    </svg>
  );
}
