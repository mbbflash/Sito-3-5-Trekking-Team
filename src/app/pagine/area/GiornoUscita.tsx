import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Icona } from '../../componenti/Icona';
import { linkMaps } from '../../componenti/StrumentiEvento';
import { dataIt } from '../../date';
import { useFunzione, useMie } from '../../query';
import { apiSocio } from '../../pwa/area-offline';
import type { MiaIscrizione } from '../../tipi';
import { conIlPosto, quandoScheda, telefonoIn } from '../../../shared/giorno-uscita';
import { NOMI_STAGIONE, stagioneDi, type ListeZaino } from '../../../shared/zaino';

// Scheda "Il giorno dell'uscita" in cima alla Bacheca, con la lista dello zaino da spuntare (change
// giorno-uscita-zaino, spec area-soci "Il giorno dell'uscita in Bacheca" e "Lista dello zaino").

const PREFISSO = 'zaino:';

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
  const mie = useMie(accesa);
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
        <SchedaGiorno key={i.id} i={i} quando={quando} />
      ))}
    </>
  );
}

function SchedaGiorno({ i, quando }: { i: MiaIscrizione; quando: 'oggi' | 'domani' }) {
  const tel = i.contatto_giorno ? telefonoIn(i.contatto_giorno) : null;
  const titolo = `giorno-${i.id}`;
  return (
    <section className="card giorno-uscita" aria-labelledby={titolo} data-testid="giorno-uscita">
      <p className="giorno-quando">
        <span className="tag">{quando === 'oggi' ? 'Oggi' : 'Domani'}</span> {dataIt(i.data)}
      </p>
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
      {i.tipo === 'escursione' && <Zaino id={i.id} data={i.data} />}
    </section>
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
