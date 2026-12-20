import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { Blocco } from '../../shared/blocchi';
import { formatta, formattaRiga, urlFoto } from '../../shared/formatta';
import type { EventoPubblico } from '../tipi';
import { useBloccaScorrimento } from './bloccaScorrimento';
import { useFinestraNativa } from './finestra';
import { Grafica, Icona, esisteIcona } from './Icona';
import { immagine } from '../img';
import { htmlFidato } from '../fidato';

// Il blocco Traccia GPX (profilo altimetrico) si scarica solo nelle pagine che lo hanno (change primo-caricamento-170).
const Traccia = lazy(() => import('./Traccia').then((m) => ({ default: m.Traccia })));

type FotoLuce = { url: string; didascalia?: string };
const classi = (b: { allinea?: string; dim?: string }) =>
  [b.allinea && 'al-' + b.allinea, b.dim && 'dim-' + b.dim].filter(Boolean).join(' ');
const Html = ({ html, className }: { html: string; className?: string }) => (
  <div className={className} dangerouslySetInnerHTML={{ __html: htmlFidato(html) }} />
);

export { immagine };

/**
 * Pagina di un'uscita: stessi blocchi e stesse regole di renderBlocchi del sito storico. Nelle pagine del sito
 * (`sito`) un titolo resta anche se dopo c'è un blocco del sito, che questo componente non disegna.
 */
export function Blocchi({
  blocchi,
  evento,
  sito,
  segna,
}: {
  blocchi: Blocco[];
  evento: Partial<EventoPubblico>;
  sito?: boolean;
  /** blocchi da evidenziare come "Da completare" (anteprima della nuova uscita) */
  segna?: (b: Blocco) => boolean;
}) {
  const [luce, setLuce] = useState<number | null>(null);
  const foto: FotoLuce[] = [];
  const pezzi = blocchi.map((b, i) => pezzo(b, i, evento, foto, setLuce));
  // un titolo senza contenuto fino al titolo/separatore/grafica successivo non si mostra
  const visibili = pezzi.map((x, i) => {
    if (blocchi[i]?.tipo !== 'titolo' || sito) return x;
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
  const segnati = segna
    ? finali.map((x, i) =>
        x && blocchi[i] && segna(blocchi[i]) ? (
          <div key={i} className="da-completare">
            <span className="da-completare-etichetta">Da completare</span>
            {x}
          </div>
        ) : (
          x
        ),
      )
    : finali;
  return (
    <>
      {segnati}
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
      const u = immagine(b.url);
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
      const lista = (b.foto || []).filter((f) => immagine(f.url));
      // nessuna foto valida: niente riquadro vuoto
      if (!lista.length) return null;
      return (
        <div key={i} className="galleria">
          {lista.map((f, k) => {
            const n = foto.push(f) - 1;
            return (
              <button key={k} type="button" aria-label="Ingrandisci foto" onClick={() => apri(n)}>
                <img src={immagine(f.url)} alt={f.didascalia || ''} loading="lazy" />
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
    case 'traccia':
      return b.file ? (
        <Suspense key={i} fallback={null}>
          <Traccia b={b} />
        </Suspense>
      ) : null;
    case 'punti':
      return b.punti.length ? (
        <div key={i} className="punti">
          {b.punti.map((p, k) => (
            <div key={k} className="punto">
              {esisteIcona(p.icona) && <Icona nome={p.icona} />}
              <div>
                {p.titolo && <h2>{p.titolo}</h2>}
                {p.testo && <p dangerouslySetInnerHTML={{ __html: htmlFidato(formattaRiga(p.testo)) }} />}
              </div>
            </div>
          ))}
        </div>
      ) : null;
    case 'affiancati': {
      const u = immagine(b.foto);
      if (!u && !b.testo && !b.titolo) return null;
      const n = u ? foto.push({ url: b.foto, didascalia: b.didascalia }) - 1 : -1;
      return (
        <div key={i} className={'affiancati' + (b.lato === 'destra' ? ' foto-destra' : '')}>
          {u && (
            <figure>
              <img
                src={u}
                alt={b.didascalia || ''}
                loading="lazy"
                style={{ cursor: 'zoom-in' }}
                onClick={() => apri(n)}
              />
              {b.didascalia && <figcaption>{b.didascalia}</figcaption>}
            </figure>
          )}
          <div>
            {b.titolo && <h2>{b.titolo}</h2>}
            {b.testo && <Html html={formatta(b.testo)} />}
          </div>
        </div>
      );
    }
    default:
      // blocchi delle pagine del sito: li disegna BlocchiSito
      return null;
  }
}

function Luce({ foto, inizio, chiudi }: { foto: FotoLuce[]; inizio: number; chiudi: () => void }) {
  const [i, setI] = useState(inizio);
  const rif = useRef<HTMLDialogElement>(null);
  useBloccaScorrimento();
  useFinestraNativa(rif, chiudi);
  const sposta = useCallback((d: number) => setI((x) => (x + d + foto.length) % foto.length), [foto.length]);
  useEffect(() => {
    // Esc lo gestisce il <dialog> (change finestre-native)
    const tasti = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && foto.length > 1) sposta(-1);
      if (e.key === 'ArrowRight' && foto.length > 1) sposta(1);
    };
    document.addEventListener('keydown', tasti);
    return () => document.removeEventListener('keydown', tasti);
  }, [sposta, foto.length]);
  const f = foto[i];
  if (!f) return null;
  return (
    <dialog
      ref={rif}
      className="finestra luce"
      aria-label={f.didascalia || 'Foto ingrandita'}
      onClick={(e) => e.target === e.currentTarget && chiudi()}
    >
      <img src={immagine(f.url)} alt={f.didascalia || ''} />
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
    </dialog>
  );
}
