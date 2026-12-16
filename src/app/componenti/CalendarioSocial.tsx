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
  const lista = useMemo(() => usciteDelMese(uscite, mese), [uscite, mese]);
  const [immagini, setImmagini] = useState<Immagine[]>([]);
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
    void (async () => {
      const { disegnaCalendario } = await import('./calendario-social');
      for (const formato of ['post', 'storia'] as const) {
        const c = await disegnaCalendario(mese, righe(lista), tutteSoloSoci(lista), formato);
        const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png'));
        if (blob) fatte.push({ formato, blob, url: URL.createObjectURL(blob) });
      }
      if (vivo) setImmagini(fatte);
      else fatte.forEach((i) => URL.revokeObjectURL(i.url));
    })();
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
      {!lista.length ? (
        <p role="status" style={{ marginTop: '1rem' }}>
          Nessuna uscita pubblicata a {nomeMese(mese).toLowerCase()}: pubblica prima le uscite del mese.
        </p>
      ) : (
        <>
          <p className="meta" style={{ marginTop: '.6rem' }}>
            {lista.length === 1 ? '1 uscita' : `${lista.length} uscite`} pubblicate
            {lista.length > MASSIMO_RIGHE ? `: nelle immagini ci stanno le prime ${MASSIMO_RIGHE}.` : '.'} Le bozze non
            compaiono.
          </p>
          {!immagini.length ? (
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
