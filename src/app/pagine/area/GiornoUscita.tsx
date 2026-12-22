import { useEffect, useState } from 'react';
import './uscita-senza-rete.css';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Icona } from '../../componenti/Icona';
import { linkMaps } from '../../componenti/StrumentiEvento';
import { dataIt } from '../../date';
import { useFunzione, useMie } from '../../query';
import { apiSocio } from '../../pwa/area-offline';
import { PREFISSO_ZAINO as PREFISSO } from '../../pwa/dispositivo';
import { preparaUscite, statoPronta, type StatoPronta } from '../../pwa/prepara-uscita';
import type { MiaIscrizione } from '../../tipi';
import { conIlPosto, quandoScheda, telefonoIn } from '../../../shared/giorno-uscita';
import { coordinateTesto, linkSms, testoPosizione, type Coordinate } from '../../../shared/posizione';
import { NOMI_STAGIONE, stagioneDi, type ListeZaino } from '../../../shared/zaino';

// Scheda "Il giorno dell'uscita" in cima alla Bacheca, con la lista dello zaino da spuntare (change
// giorno-uscita-zaino, spec area-soci "Il giorno dell'uscita in Bacheca" e "Lista dello zaino").

function leggiSpunte(id: number): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(PREFISSO + id) ?? '[]') as unknown;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** Via le spunte delle uscite non più nella finestra: restano solo sul telefono e solo finché servono. */
function pulisciSpunte(tenere: number[]): void {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k?.startsWith(PREFISSO) && !tenere.includes(Number(k.slice(PREFISSO.length)))) localStorage.removeItem(k);
    }
  } catch {
    /* spazio del browser non disponibile */
  }
}

export function GiornoUscita() {
  const accesa = useFunzione('giorno_uscita');
  const senzaRete = useFunzione('uscita_offline');
  const mie = useMie(accesa || senzaRete);
  // pagina, traccia e foto delle prossime uscite sul telefono, per la montagna senza segnale (change uscita-senza-rete)
  const [preparate, setPreparate] = useState(0);
  useEffect(() => {
    if (!senzaRete || !mie.data) return;
    let vivo = true;
    void preparaUscite(mie.data).then(() => {
      if (vivo) setPreparate((n) => n + 1);
    });
    return () => {
      vivo = false;
    };
  }, [senzaRete, mie.data]);
  const adesso = new Date();
  const schede = accesa
    ? (mie.data ?? [])
        .filter(conIlPosto)
        .map((i) => ({ i, quando: quandoScheda(i.data, adesso) }))
        .filter((x): x is { i: MiaIscrizione; quando: 'oggi' | 'domani' } => !!x.quando)
        .sort((a, b) => (a.i.data + (a.i.ora ?? '')).localeCompare(b.i.data + (b.i.ora ?? '')))
    : [];
  const ids = schede.map((s) => s.i.id).join(',');
  useEffect(() => {
    if (mie.data) pulisciSpunte(ids ? ids.split(',').map(Number) : []);
  }, [mie.data, ids]);
  if (!schede.length) return null;
  return (
    <>
      {schede.map(({ i, quando }) => (
        <SchedaGiorno key={i.id} i={i} quando={quando} aiuto={senzaRete} preparate={preparate} />
      ))}
    </>
  );
}

function SchedaGiorno({
  i,
  quando,
  aiuto,
  preparate,
}: {
  i: MiaIscrizione;
  quando: 'oggi' | 'domani';
  aiuto: boolean;
  preparate: number;
}) {
  const tel = i.contatto_giorno ? telefonoIn(i.contatto_giorno) : null;
  const titolo = `giorno-${i.id}`;
  return (
    <section className="card giorno-uscita" aria-labelledby={titolo} data-testid="giorno-uscita">
      <p className="giorno-quando">
        <span className="tag">{quando === 'oggi' ? 'Oggi' : 'Domani'}</span> {dataIt(i.data)}
      </p>
      {aiuto && <Pronta id={i.id} preparate={preparate} />}
      <h3 id={titolo}>{i.titolo}</h3>
      {i.partenza ? (
        <p className="giorno-ritrovo">
          <Icona nome="sentiero" />
          <span>
            <b>Vai direttamente alla partenza</b>
            {i.ora && <span className="meta"> Il gruppo si ritrova alle {i.ora}.</span>}
          </span>
        </p>
      ) : (
        <p className="giorno-ritrovo">
          {i.ora && <b className="giorno-ora">{i.ora}</b>}
          <span>
            <span className="meta">{i.ora ? 'Ritrovo' : 'Ritrovo, ora da definire'}</span>
            <br />
            <b>{i.ritrovo || 'Luogo da definire'}</b>
          </span>
        </p>
      )}
      {!!i.auto && (
        <p className="meta" style={{ margin: '0 0 var(--sp-3)' }}>
          <Icona nome="auto" />{' '}
          {`Porti l'auto, ${i.posti_auto === 1 ? '1 posto libero' : `${i.posti_auto} posti liberi`}.`}
        </p>
      )}
      {i.contatto_giorno && (
        <p className="giorno-contatto">
          <Icona nome="telefono" />
          <span>
            <span className="meta">Contatto del giorno</span>
            <br />
            {tel ? <a href={`tel:${tel}`}>{i.contatto_giorno}</a> : <b>{i.contatto_giorno}</b>}
          </span>
        </p>
      )}
      <div className="giorno-azioni">
        {i.ritrovo && !i.partenza && (
          <a className="btn pic" href={linkMaps(i.ritrovo)} target="_blank" rel="noopener noreferrer">
            <Icona nome="luogo" /> Ritrovo su Maps
          </a>
        )}
        <Link className="btn sec pic" to={`/eventi/${i.id}`}>
          Pagina dell&apos;evento
        </Link>
      </div>
      {aiuto && <Aiuto tel={tel} />}
      {i.tipo === 'escursione' && <Zaino id={i.id} data={i.data} />}
    </section>
  );
}

/** "Pronta anche senza rete" quando pagina e tracce dell'uscita sono sul telefono (spec pwa "Uscita pronta senza rete"). */
function Pronta({ id, preparate }: { id: number; preparate: number }) {
  const [s, setS] = useState<StatoPronta | null>(null);
  useEffect(() => {
    let vivo = true;
    void statoPronta(id).then((x) => {
      if (vivo) setS(x);
    });
    return () => {
      vivo = false;
    };
  }, [id, preparate]);
  if (!s?.pagina || s.tracceSalvate < s.tracce) return null;
  return (
    <p className="giorno-pronta" data-testid="uscita-pronta">
      <Icona nome="salvata" /> Pronta anche senza rete
      <span className="solo-lettori">
        : pagina dell&apos;evento{s.tracce ? ' e traccia GPX' : ''} salvate sul telefono
      </span>
    </p>
  );
}

type Posizione =
  { stato: 'cerco' } | { stato: 'trovata'; pos: Coordinate; precisione: number } | { stato: 'errore'; testo: string };

const ERRORI_GPS: Record<number, string> = {
  1: 'La posizione è bloccata: consentila al sito dalle impostazioni del browser e riprova.',
  2: 'Il GPS non trova la posizione. Spostati all’aperto e riprova.',
  3: 'Il GPS ci mette troppo. Spostati all’aperto e riprova.',
};

/** "Se serve aiuto": 112 e SMS con la posizione, che funzionano senza internet (spec area-soci). */
function Aiuto({ tel }: { tel: string | null }) {
  const [p, setP] = useState<Posizione | null>(null);
  const [copiato, setCopiato] = useState(false);
  const cerca = () => {
    if (!('geolocation' in navigator)) {
      setP({ stato: 'errore', testo: 'Questo browser non dà la posizione.' });
      return;
    }
    setP({ stato: 'cerco' });
    setCopiato(false);
    navigator.geolocation.getCurrentPosition(
      (x) =>
        setP({
          stato: 'trovata',
          pos: { lat: x.coords.latitude, lon: x.coords.longitude },
          precisione: x.coords.accuracy,
        }),
      (e) => setP({ stato: 'errore', testo: ERRORI_GPS[e.code] ?? (ERRORI_GPS[2] as string) }),
      { enableHighAccuracy: true, timeout: 30_000, maximumAge: 60_000 },
    );
  };
  const copia = async (testo: string) => {
    try {
      await navigator.clipboard.writeText(testo);
      setCopiato(true);
    } catch {
      setCopiato(false);
    }
  };
  return (
    <div className="giorno-aiuto" role="group" aria-labelledby="titolo-aiuto">
      <p className="giorno-aiuto-titolo" id="titolo-aiuto">
        Se serve aiuto
      </p>
      <div className="giorno-azioni">
        <a className="btn sec" href="tel:112">
          <Icona nome="telefono" /> Chiama il 112
        </a>
        <button type="button" className="btn sec" onClick={cerca} disabled={p?.stato === 'cerco'}>
          <Icona nome="mirino" /> {p?.stato === 'cerco' ? 'Cerco la posizione…' : 'Manda la mia posizione'}
        </button>
      </div>
      <div aria-live="polite">
        {p?.stato === 'errore' && <p className="meta giorno-aiuto-esito">{p.testo}</p>}
        {p?.stato === 'trovata' && (
          <div className="giorno-aiuto-esito" data-testid="posizione-trovata">
            <p className="meta" style={{ margin: 0 }}>
              Sei a <b className="coordinate">{coordinateTesto(p.pos)}</b>, precisione circa {Math.round(p.precisione)}{' '}
              m.
              {tel ? ' L’SMS va al contatto del giorno.' : ' Scegli tu a chi mandarlo.'}
            </p>
            <div className="giorno-azioni">
              <a className="btn" href={linkSms(tel, testoPosizione(p.pos, p.precisione))}>
                Scrivi l&apos;SMS
              </a>
              <button type="button" className="btn sec" onClick={() => void copia(testoPosizione(p.pos, p.precisione))}>
                {copiato ? 'Copiato' : 'Copia'}
              </button>
            </div>
          </div>
        )}
      </div>
      <p className="meta" style={{ margin: 0 }}>
        Telefono e SMS funzionano anche senza internet. La posizione resta sul tuo telefono.
      </p>
    </div>
  );
}

function Zaino({ id, data }: { id: number; data: string }) {
  const accesa = useFunzione('zaino');
  const q = useQuery({
    queryKey: ['zaino'],
    queryFn: () => apiSocio<{ attivo: boolean; liste: ListeZaino }>('/api/zaino'),
    enabled: accesa,
    staleTime: 10 * 60_000,
  });
  const [spunte, setSpunte] = useState(() => leggiSpunte(id));
  const stagione = stagioneDi(data);
  const voci = q.data?.liste[stagione] ?? [];
  if (!accesa || !q.data?.attivo || !voci.length) return null;
  const fatte = voci.filter((v) => spunte.includes(v)).length;
  const cambia = (v: string, si: boolean) => {
    const nuove = si ? [...spunte.filter((x) => x !== v), v] : spunte.filter((x) => x !== v);
    setSpunte(nuove);
    try {
      localStorage.setItem(PREFISSO + id, JSON.stringify(nuove));
    } catch {
      /* spunte solo fino al prossimo caricamento */
    }
  };
  return (
    <details className="giorno-zaino">
      <summary>
        <Icona nome="zaino" /> Il tuo zaino
        <span className="meta">
          {' '}
          {NOMI_STAGIONE[stagione].toLowerCase()}, {fatte} di {voci.length}
        </span>
      </summary>
      <ul>
        {voci.map((v) => (
          <li key={v}>
            <label className="check">
              <input type="checkbox" checked={spunte.includes(v)} onChange={(e) => cambia(v, e.target.checked)} /> {v}
            </label>
          </li>
        ))}
      </ul>
      <p className="meta" style={{ margin: 0 }}>
        Le spunte restano solo su questo telefono.
      </p>
    </details>
  );
}
