import { useCallback, useEffect, useState } from 'react';
import type { Blocco } from '../../shared/blocchi';
import { formatta, urlFoto } from '../../shared/formatta';
import type { EventoPubblico } from '../tipi';
import { Grafica, Icona, esisteIcona } from './Icona';

type FotoLuce = { url: string; didascalia?: string };
const classi = (b: { allinea?: string; dim?: string }) =>
  [b.allinea && 'al-' + b.allinea, b.dim && 'dim-' + b.dim].filter(Boolean).join(' ');
const Html = ({ html, className }: { html: string; className?: string }) => (
  <div className={className} dangerouslySetInnerHTML={{ __html: html }} />
);

/** Pagina di un'uscita: stessi blocchi e stesse regole di renderBlocchi in src/pagina.html. */
export function Blocchi({ blocchi, evento }: { blocchi: Blocco[]; evento: Partial<EventoPubblico> }) {
  const [luce, setLuce] = useState<number | null>(null);
  const foto: FotoLuce[] = [];
  const pezzi = blocchi.map((b, i) => pezzo(b, i, evento, foto, setLuce));
  // un titolo senza contenuto fino al titolo/separatore/grafica successivo non si mostra
  const visibili = pezzi.map((x, i) => {
    if (blocchi[i]?.tipo !== 'titolo') return x;
    for (
      let k = i + 1;
      k < blocchi.length && !['titolo', 'separatore', 'grafica'].includes(blocchi[k]?.tipo ?? '');
      k++
    )
      if (pezzi[k]) return x;
    return null;
  });
  // un separatore in fondo, senza nulla dopo, non si mostra
  const finali = visibili.map((x, i) =>
    blocchi[i]?.tipo === 'separatore' && !visibili.slice(i + 1).some(Boolean) ? null : x,
  );
  if (!finali.some(Boolean)) return null;
  return (
    <>
      {finali}
      {luce !== null && <Luce foto={foto} inizio={luce} chiudi={() => setLuce(null)} />}
    </>
  );
}

function pezzo(b: Blocco, i: number, ev: Partial<EventoPubblico>, foto: FotoLuce[], apri: (n: number) => void) {
  switch (b.tipo) {
    case 'dati': {
      const r = (
        [
          ['Difficoltà', ev.difficolta],
          ['Lunghezza', ev.km && ev.km + ' km'],
          ['Durata', b.durata],
          ['Dislivello', ev.dislivello && ev.dislivello + ' m'],
          ['Quota massima', b.quota_max && b.quota_max + ' m'],
          ['Quota minima', b.quota_min && b.quota_min + ' m'],
        ] as [string, unknown][]
      ).filter((x) => x[1]);
      return r.length ? (
        <dl key={i} className="scheda-dati">
          {r.map(([a, v]) => (
            <div key={a}>
              <dt>{a}</dt>
              <dd>{String(v)}</dd>
            </div>
          ))}
        </dl>
      ) : null;
    }
    case 'titolo':
      return b.testo ? (
        <h2 key={i} className={classi(b)}>
          {esisteIcona(b.icona) && <Icona nome={b.icona} />}
          {b.testo}
        </h2>
      ) : null;
    case 'testo':
      return b.testo ? <Html key={i} className={classi(b) || undefined} html={formatta(b.testo)} /> : null;
    case 'riquadro':
      return b.testo ? (
        <div key={i} className={`riq riq-${b.stile || 'info'}`}>
          {esisteIcona(b.icona) && <Icona nome={b.icona} />}
          <Html html={formatta(b.testo)} />
        </div>
      ) : null;
    case 'grafica':
      return <Grafica key={i} nome={b.nome} />;
    case 'foto': {
      const u = urlFoto(b.url);
      if (!u) return null;
      const n = foto.push(b) - 1;
      return (
        <figure key={i}>
          <img src={u} alt={b.didascalia || ''} loading="lazy" style={{ cursor: 'zoom-in' }} onClick={() => apri(n)} />
          {b.didascalia && <figcaption>{b.didascalia}</figcaption>}
        </figure>
      );
    }
    case 'galleria': {
      const lista = (b.foto || []).filter((f) => urlFoto(f.url));
      if (!(b.foto || []).length) return null;
      return (
        <div key={i} className="galleria">
          {lista.map((f, k) => {
            const n = foto.push(f) - 1;
            return (
              <button key={k} type="button" aria-label="Ingrandisci foto" onClick={() => apri(n)}>
                <img src={urlFoto(f.url)} alt={f.didascalia || ''} loading="lazy" />
              </button>
            );
          })}
        </div>
      );
    }
    case 'pulsante': {
      if (!b.url) return null;
      const esterno = /^https:/.test(b.url);
      return (
        <p key={i}>
          <a className="btn" href={urlFoto(b.url) || b.url} {...(esterno ? { target: '_blank', rel: 'noopener' } : {})}>
            {b.testo || 'Apri'}
          </a>
        </p>
      );
    }
    case 'separatore':
      return <hr key={i} className="sep" />;
  }
}

function Luce({ foto, inizio, chiudi }: { foto: FotoLuce[]; inizio: number; chiudi: () => void }) {
  const [i, setI] = useState(inizio);
  const sposta = useCallback((d: number) => setI((x) => (x + d + foto.length) % foto.length), [foto.length]);
  useEffect(() => {
    const tasti = (e: KeyboardEvent) => {
      if (e.key === 'Escape') chiudi();
      if (e.key === 'ArrowLeft' && foto.length > 1) sposta(-1);
      if (e.key === 'ArrowRight' && foto.length > 1) sposta(1);
    };
    document.addEventListener('keydown', tasti);
    return () => document.removeEventListener('keydown', tasti);
  }, [chiudi, sposta, foto.length]);
  const f = foto[i];
  if (!f) return null;
  return (
    <div className="luce" role="dialog" onClick={(e) => e.target === e.currentTarget && chiudi()}>
      <img src={urlFoto(f.url)} alt={f.didascalia || ''} />
      <button className="btn sec pic chiudi-l" onClick={chiudi}>
        Chiudi
      </button>
      {foto.length > 1 && (
        <>
          <button
            className="btn sec pic nav-l"
            style={{ left: 12 }}
            aria-label="Foto precedente"
            onClick={() => sposta(-1)}
          >
            ‹
          </button>
          <button
            className="btn sec pic nav-l"
            style={{ right: 12 }}
            aria-label="Foto successiva"
            onClick={() => sposta(1)}
          >
            ›
          </button>
        </>
      )}
    </div>
  );
}
