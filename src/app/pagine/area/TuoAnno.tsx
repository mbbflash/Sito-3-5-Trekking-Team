// "Il tuo anno con 3/5" in cima a "I miei eventi" (change anno-con-tre-quinti, spec iscrizioni-uscite). Si vede a
// dicembre (anno in corso) e a gennaio (anno appena chiuso); i conti li fa riepilogoAnno dalla risposta di /api/mie.

import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { annoDaMostrare, riepilogoAnno, type RiepilogoAnno, type UscitaAnno } from '../../../shared/anno';
import { migliaia } from '../../../shared/traguardi';
import { Icona } from '../../componenti/Icona';
import { Modale } from '../../componenti/Pagina';
import { dataIt, oggiRoma } from '../../date';
import { apiSocio } from '../../pwa/area-offline';
import { useFunzione } from '../../query';
import type { MieiCompagni } from '../../tipi';
import { useIo } from './Area';
import { ICONA_TRAGUARDO } from './Storico';
import { Scudo } from '../../componenti/Scudo';
import { LIVELLI, sfideAnno } from '../../../shared/gioco';
import { useGioco } from './Gioco';

// la storia animata e il suo disegno si scaricano solo quando il socio la apre (change anno-storia-animata)
const StoriaAnno = lazy(() => import('./StoriaAnno'));

/** Sfide completate e timbri dell'anno (change livelli-badge-sfide). */
function SfideDellAnno({ iscrizioni, anno }: { iscrizioni: UscitaAnno[]; anno: number }) {
  const fatte = iscrizioni.filter((x) => x.fatta === 1).sort((a, b) => a.data.localeCompare(b.data));
  const sfide = sfideAnno(fatte, anno);
  const prese = sfide.filter((s) => s.preso);
  const timbri = sfide.find((s) => s.id === 'passaporto')?.valore ?? 0;
  return (
    <>
      <h4 className="sotto-titolo">Sfide {anno}</h4>
      <p className="meta">
        {timbri} {timbri === 1 ? 'timbro' : 'timbri'} su 12 nel passaporto
        {prese.length ? '' : ', nessuna sfida completata'}
      </p>
      {prese.length > 0 && (
        <ul className="traguardi">
          {prese.map((s) => (
            <li key={s.id} className="preso" title={s.regola}>
              <Scudo icona={s.icona} grado={1} gradi={1} anno={anno} classe="scudo-piccolo" />
              <b>{s.nome}</b>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

const volte = (n: number) => `${n} ${n === 1 ? 'volta' : 'volte'}`;

export function TuoAnno({ iscrizioni, oggi = oggiRoma() }: { iscrizioni: UscitaAnno[]; oggi?: string }) {
  // il direttivo può spegnerla dalla card "Funzioni del sito" (change funzioni-attivabili)
  const accesa = useFunzione('anno_socio');
  const gioco = useFunzione('gioco');
  const anno = accesa ? annoDaMostrare(oggi) : null;
  // stesso oggetto tra un render e l'altro: l'immagine "Il tuo anno" non si ridisegna a ogni aggiornamento della pagina
  const r = useMemo(() => (anno ? riepilogoAnno(iscrizioni, anno) : null), [iscrizioni, anno]);
  const compagni = useQuery({
    queryKey: ['compagni', anno],
    queryFn: () => apiSocio<MieiCompagni>(`/api/mie/compagni?anno=${anno}`),
    enabled: !!r,
  }).data?.compagni;
  const [immagine, setImmagine] = useState(false);
  const [storia, setStoria] = useState(false);
  const io = useIo();
  const g = useGioco();
  const dati = useMemo(() => {
    if (!r) return null;
    const l = g?.livello;
    const p = l?.prossimo;
    return {
      r,
      nome: `${io.nome} ${io.cognome}`.trim(),
      livello: l
        ? {
            nome: l.nome,
            avanzamento: l.avanzamento,
            prossimo: p
              ? `Ancora ${p.escursioni} ${p.escursioni === 1 ? 'escursione' : 'escursioni'} ${l.indice + 1 < LIVELLI.length ? `per arrivare a ${p.nome}` : `per ${p.nome}`}`
              : null,
          }
        : null,
      compagni: compagni ?? [],
    };
  }, [r, g, io.nome, io.cognome, compagni]);
  if (!r || !dati) return null;
  return (
    <section className="card" data-testid="tuo-anno" aria-labelledby="anno-titolo">
      {/* un solo titolo, letto per intero: "Il tuo anno con 3/5, 2026" */}
      <h3 id="anno-titolo" className="anno-testa">
        <span className="anno-occhiello">Il tuo anno con 3/5</span>
        <span className="solo-lettori">, </span>
        <span className="anno-titolo">{r.anno}</span>
      </h3>
      <ul className="storico-numeri">
        <li>
          <b>{migliaia(r.fatte)}</b>
          <span>{r.fatte === 1 ? 'evento fatto' : 'eventi fatti'}</span>
        </li>
        <li>
          <b>{migliaia(r.km)}</b>
          <span>km a piedi</span>
        </li>
        <li>
          <b>{migliaia(r.salita)}</b>
          <span>metri di salita</span>
        </li>
      </ul>
      {/* la storia è l'invito principale: subito sotto i numeri, prima dei dettagli (change anno-storia-animata) */}
      <button type="button" className="btn anno-crea" onClick={() => setStoria(true)}>
        <Icona nome="play" /> Guarda il tuo anno
      </button>
      <dl className="anno-righe">
        {r.piuSalita && (
          <div>
            <dt>La salita più grande</dt>
            <dd>
              {r.piuSalita.titolo}, {migliaia(r.piuSalita.dislivello)} m
              <span className="meta anno-data">{dataIt(r.piuSalita.data)}</span>
            </dd>
          </div>
        )}
        {r.mese && (
          <div>
            <dt>Il mese più attivo</dt>
            <dd>
              {r.mese.nome.charAt(0).toUpperCase() + r.mese.nome.slice(1)}, con {r.mese.uscite} eventi
            </dd>
          </div>
        )}
        {!!compagni?.length && (
          <div>
            <dt>Con chi hai viaggiato di più</dt>
            <dd>
              {compagni.map((c, i) => (
                <span key={i} className="anno-compagno">
                  {c.nome ?? <i>Un&apos;altra persona</i>} ({volte(c.volte)})
                </span>
              ))}
            </dd>
          </div>
        )}
      </dl>
      {r.traguardi.length > 0 && (
        <>
          <h4 className="sotto-titolo">Traguardi di quest&apos;anno</h4>
          <ul className="traguardi">
            {r.traguardi.map((t) => (
              <li key={t.id} className="preso" title={t.regola}>
                <span className="traguardo-segno">
                  <Icona nome={ICONA_TRAGUARDO[t.id]} />
                </span>
                <b>{t.nome}</b>
              </li>
            ))}
          </ul>
        </>
      )}
      {gioco && <SfideDellAnno iscrizioni={iscrizioni} anno={r.anno} />}
      <div className="anno-azioni">
        <button type="button" className="btn sec" onClick={() => setImmagine(true)}>
          Crea l&apos;immagine da condividere
        </button>
      </div>
      {storia && (
        <Suspense fallback={null}>
          <StoriaAnno dati={dati} chiudi={() => setStoria(false)} immagine={() => setImmagine(true)} />
        </Suspense>
      )}
      {immagine && <ImmagineAnno r={r} chiudi={() => setImmagine(false)} />}
    </section>
  );
}

function ImmagineAnno({ r, chiudi }: { r: RiepilogoAnno; chiudi: () => void }) {
  const io = useIo();
  const [img, setImg] = useState<{ url: string; blob: Blob; nome: string } | null>(null);
  const [errore, setErrore] = useState(false);
  useEffect(() => {
    let vivo = true;
    let url = '';
    // il disegno si scarica solo quando serve: non pesa sull'area soci
    void import('../../componenti/copertina-anno')
      .then(async ({ disegnaAnno, nomeFileAnno }) => {
        const c = await disegnaAnno(r, `${io.nome} ${io.cognome}`.trim());
        const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png'));
        if (!blob) throw new Error('immagine');
        url = URL.createObjectURL(blob);
        if (vivo) setImg({ url, blob, nome: nomeFileAnno(r.anno) });
        else URL.revokeObjectURL(url);
      })
      .catch(() => vivo && setErrore(true));
    return () => {
      vivo = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [r, io.nome, io.cognome]);

  const file = img ? new File([img.blob], img.nome, { type: 'image/png' }) : null;
  const puoCondividere = !!file && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
  const condividi = async () => {
    if (!file) return;
    try {
      await navigator.share({ files: [file], title: `Il mio ${r.anno} con 3/5` });
    } catch {
      /* condivisione annullata */
    }
  };

  return (
    <Modale chiudi={chiudi}>
      <h2>Il tuo {r.anno} in un&apos;immagine</h2>
      <p>
        L&apos;immagine nasce sul tuo dispositivo e non viene caricata sul sito. Ci sono solo il tuo nome e i tuoi
        numeri, nessun altro socio.
      </p>
      {errore ? (
        <p role="alert">Non sono riuscito a preparare l&apos;immagine. Riprova tra poco.</p>
      ) : !img ? (
        <p aria-live="polite">Preparo l&apos;immagine…</p>
      ) : (
        <figure className="anno-immagine">
          <img
            src={img.url}
            alt={`Il mio ${r.anno} con 3/5: ${r.fatte} eventi, ${migliaia(r.km)} km, ${migliaia(r.salita)} metri di salita`}
          />
        </figure>
      )}
      <div className="azioni-finestra">
        {img && (
          <a className="btn" href={img.url} download={img.nome}>
            Scarica
          </a>
        )}
        {puoCondividere && (
          <button type="button" className="btn sec" onClick={() => void condividi()}>
            Condividi
          </button>
        )}
        <button type="button" className="btn sec" onClick={chiudi}>
          Chiudi
        </button>
      </div>
    </Modale>
  );
}
