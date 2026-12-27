import { useEffect, useMemo, useState } from 'react';
import { Modale } from './Pagina';
import type { EventoPubblico } from '../tipi';
import {
  MASSIMO_RIGHE,
  meseProssimo,
  nomeFileCalendario,
  nomeMese,
  righe,
  testoTelegramCalendario,
  tutteSoloSoci,
  usciteDelMese,
  type UscitaCalendario,
} from './calendario-dati';

interface Immagine {
  formato: 'post' | 'storia';
  url: string;
  blob: Blob;
}
const NOMI = { post: 'Post (1080 × 1350)', storia: 'Storia Instagram (1080 × 1920)' } as const;

/** Anteprima del calendario del mese per i social, con testo per Telegram (change calendario-social). */
export function CalendarioSocial({ uscite, chiudi }: { uscite: EventoPubblico[]; chiudi: () => void }) {
  const [mese, setMese] = useState(meseProssimo);
  // si sceglie quali uscite mettere e si aggiungono voci a mano (change post-social)
  const delMese = useMemo(() => usciteDelMese(uscite, mese), [uscite, mese]);
  const [esclusi, setEsclusi] = useState<Set<number>>(new Set());
  const [aggiunte, setAggiunte] = useState<UscitaCalendario[]>([]);
  const [nuova, setNuova] = useState({ data: '', titolo: '', luogo: '', difficolta: '' });
  const lista = useMemo(
    () =>
      [...delMese.filter((e) => !esclusi.has(e.id)), ...aggiunte.filter((e) => e.data.startsWith(`${mese}-`))].sort(
        (a, b) => a.data.localeCompare(b.data),
      ),
    [delMese, esclusi, aggiunte, mese],
  );
  const [manca, setManca] = useState('');
  const aggiungi = () => {
    if (!nuova.titolo.trim()) return setManca('Scrivi il titolo.');
    if (!nuova.data.startsWith(`${mese}-`)) return setManca(`Scegli un giorno di ${nomeMese(mese).toLowerCase()}.`);
    setManca('');
    setAggiunte((l) => [
      ...l,
      {
        id: -Date.now(),
        titolo: nuova.titolo.trim(),
        data: nuova.data,
        difficolta: nuova.difficolta.trim() || null,
        aperto_non_soci: 0,
        percorso_dati: JSON.stringify({ partenza: nuova.luogo.trim() }),
      },
    ]);
    setNuova({ data: '', titolo: '', luogo: '', difficolta: '' });
  };
  const [immagini, setImmagini] = useState<Immagine[]>([]);
  const [fallito, setFallito] = useState(false);
  const [testo, setTesto] = useState('');
  const [copiato, setCopiato] = useState(false);

  useEffect(() => {
    setTesto(testoTelegramCalendario(lista, mese, `${location.origin}/eventi`));
    let vivo = true;
    const fatte: Immagine[] = [];
    if (!lista.length) {
      setImmagini([]);
      return;
    }
    setFallito(false);
    void (async () => {
      const { disegnaCalendario } = await import('./calendario-social');
      for (const formato of ['post', 'storia'] as const) {
        const c = await disegnaCalendario(mese, righe(lista), tutteSoloSoci(lista), formato);
        const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png'));
        if (blob) fatte.push({ formato, blob, url: URL.createObjectURL(blob) });
      }
      if (vivo) setImmagini(fatte);
      else fatte.forEach((i) => URL.revokeObjectURL(i.url));
    })().catch(() => {
      fatte.forEach((i) => URL.revokeObjectURL(i.url));
      if (!vivo) return;
      setImmagini([]);
      setFallito(true);
    });
    return () => {
      vivo = false;
    };
  }, [lista, mese]);
  useEffect(() => () => immagini.forEach((i) => URL.revokeObjectURL(i.url)), [immagini]);

  const condividi = async (i: Immagine) => {
    try {
      await navigator.share({
        files: [new File([i.blob], nomeFileCalendario(mese, i.formato), { type: 'image/png' })],
        title: `Le uscite di ${nomeMese(mese).toLowerCase()}`,
      });
    } catch {
      /* condivisione annullata */
    }
  };
  const puoCondividere = (i: Immagine) =>
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [new File([i.blob], 'x.png', { type: 'image/png' })] });
  const copia = async () => {
    try {
      await navigator.clipboard.writeText(testo);
      setCopiato(true);
      setTimeout(() => setCopiato(false), 2500);
    } catch {
      /* appunti non disponibili */
    }
  };

  return (
    <Modale chiudi={chiudi} larga>
      <h2>Calendario del mese</h2>
      <label htmlFor="cal-mese" style={{ display: 'block', fontWeight: 600 }}>
        Mese
      </label>
      <input id="cal-mese" type="month" value={mese} onChange={(e) => e.target.value && setMese(e.target.value)} />
      <fieldset className="scheda-post">
        <legend>Uscite da mettere</legend>
        {!delMese.length && <p className="meta">Nessuna uscita pubblicata in questo mese.</p>}
        {delMese.map((e) => (
          <label key={e.id} className="check">
            <input
              type="checkbox"
              checked={!esclusi.has(e.id)}
              onChange={() =>
                setEsclusi((v) => {
                  const n = new Set(v);
                  if (n.has(e.id)) n.delete(e.id);
                  else n.add(e.id);
                  return n;
                })
              }
            />{' '}
            {e.data.slice(8)}/{e.data.slice(5, 7)} {e.titolo}
          </label>
        ))}
        {aggiunte
          .filter((e) => e.data.startsWith(`${mese}-`))
          .map((e) => (
            <p key={e.id} style={{ margin: '.3rem 0' }}>
              {e.data.slice(8)}/{e.data.slice(5, 7)} {e.titolo}{' '}
              <button
                type="button"
                className="btn sec pic"
                onClick={() => setAggiunte((l) => l.filter((x) => x.id !== e.id))}
              >
                Togli
              </button>
            </p>
          ))}
        <details>
          <summary>+ Aggiungi a mano</summary>
          <div className="riga">
            <input
              type="date"
              aria-label="Data"
              value={nuova.data}
              min={`${mese}-01`}
              max={`${mese}-31`}
              onChange={(e) => setNuova({ ...nuova, data: e.target.value })}
            />
            <input
              aria-label="Titolo"
              placeholder="Titolo"
              value={nuova.titolo}
              maxLength={80}
              onChange={(e) => setNuova({ ...nuova, titolo: e.target.value })}
            />
          </div>
          <div className="riga">
            <input
              aria-label="Località"
              placeholder="Località (facoltativa)"
              value={nuova.luogo}
              maxLength={60}
              onChange={(e) => setNuova({ ...nuova, luogo: e.target.value })}
            />
            <input
              aria-label="Difficoltà"
              placeholder="Difficoltà (facoltativa)"
              value={nuova.difficolta}
              maxLength={30}
              onChange={(e) => setNuova({ ...nuova, difficolta: e.target.value })}
            />
          </div>
          <button type="button" className="btn sec pic" onClick={aggiungi}>
            Aggiungi al calendario
          </button>
          {manca && (
            <p className="msg err" role="alert">
              {manca}
            </p>
          )}
        </details>
      </fieldset>
      {!lista.length ? (
        <p role="status" style={{ marginTop: '1rem' }}>
          Nessuna voce scelta per {nomeMese(mese).toLowerCase()}: spunta un'uscita o aggiungine una a mano.
        </p>
      ) : (
        <>
          <p className="meta" style={{ marginTop: '.6rem' }}>
            {lista.length === 1 ? '1 voce' : `${lista.length} voci`} nel calendario
            {lista.length > MASSIMO_RIGHE ? `: nelle immagini ci stanno le prime ${MASSIMO_RIGHE}.` : '.'} Le bozze non
            compaiono.
          </p>
          {fallito ? (
            <p className="msg err" role="alert">
              Non sono riuscito a preparare le immagini. Controlla la connessione, chiudi e riapri il calendario.
            </p>
          ) : !immagini.length ? (
            <p aria-live="polite">Preparo il calendario…</p>
          ) : (
            <div className="copertine-social">
              {immagini.map((i) => (
                <figure key={i.formato} className={'copertina-' + i.formato}>
                  <figcaption>{NOMI[i.formato]}</figcaption>
                  <img src={i.url} alt={`${NOMI[i.formato]}: uscite di ${nomeMese(mese).toLowerCase()}`} />
                  <div style={{ display: 'flex', gap: '.4rem', flexWrap: 'wrap', marginTop: '.5rem' }}>
                    <a className="btn" href={i.url} download={nomeFileCalendario(mese, i.formato)}>
                      Scarica
                    </a>
                    {puoCondividere(i) && (
                      <button className="btn sec" onClick={() => void condividi(i)}>
                        Condividi
                      </button>
                    )}
                  </div>
                </figure>
              ))}
            </div>
          )}
          <label htmlFor="cal-telegram" style={{ display: 'block', fontWeight: 600, marginTop: '1.5rem' }}>
            Testo per Telegram
          </label>
          <textarea
            id="cal-telegram"
            value={testo}
            onChange={(e) => setTesto(e.target.value)}
            rows={10}
            style={{ width: '100%' }}
          />
          <div style={{ display: 'flex', gap: '.6rem', alignItems: 'center', marginTop: '.5rem' }}>
            <button className="btn" onClick={() => void copia()}>
              Copia testo
            </button>
            <span aria-live="polite">{copiato ? 'Copiato' : ''}</span>
          </div>
        </>
      )}
      <div style={{ marginTop: '1rem', textAlign: 'right' }}>
        <button className="btn sec" onClick={chiudi}>
          Chiudi
        </button>
      </div>
    </Modale>
  );
}
