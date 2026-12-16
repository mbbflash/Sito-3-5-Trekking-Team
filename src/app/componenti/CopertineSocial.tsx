import { useEffect, useRef, useState } from 'react';
import { Modale } from './Pagina';
import { disegna, nomeFile, type DatiCopertina, type Formato } from './copertine';
import { testoTelegram } from './copertine-dati';

interface Immagine {
  formato: Formato;
  url: string;
  blob: Blob;
}

const NOMI: Record<Formato, string> = { post: 'Post (1280 × 720)', storia: 'Storia Instagram (1080 × 1920)' };

/** Anteprima delle copertine social di un'uscita, con foto scelta dal dispositivo (change copertine-social). */
export function CopertineSocial({
  e,
  chiudi,
}: {
  e: DatiCopertina & { id: number; descrizione?: string | null };
  chiudi: () => void;
}) {
  const [testo, setTesto] = useState(() => testoTelegram(e, `${location.origin}/eventi/${e.id}`));
  const [copiato, setCopiato] = useState(false);
  const copia = async () => {
    try {
      await navigator.clipboard.writeText(testo);
      setCopiato(true);
      setTimeout(() => setCopiato(false), 2500);
    } catch {
      /* appunti non disponibili: il testo resta selezionabile a mano */
    }
  };
  const [foto, setFoto] = useState<ImageBitmap | null>(null);
  const [immagini, setImmagini] = useState<Immagine[]>([]);
  const [errore, setErrore] = useState('');
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let vivo = true;
    const fatte: Immagine[] = [];
    void (async () => {
      try {
        for (const formato of ['post', 'storia'] as const) {
          const c = await disegna(e, formato, foto);
          const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png'));
          if (blob) fatte.push({ formato, blob, url: URL.createObjectURL(blob) });
        }
      } catch {
        if (vivo) setErrore('Non è stato possibile disegnare le copertine. Prova con un’altra foto.');
      }
      if (vivo) setImmagini(fatte);
      else fatte.forEach((i) => URL.revokeObjectURL(i.url));
    })();
    return () => {
      vivo = false;
    };
  }, [e, foto]);
  useEffect(() => () => immagini.forEach((i) => URL.revokeObjectURL(i.url)), [immagini]);
  // la foto decodificata occupa memoria finché non si chiude: quando se ne sceglie un'altra o si esce
  useEffect(() => () => foto?.close(), [foto]);

  const scegli = async (file: File | undefined) => {
    setErrore('');
    if (!file) return;
    try {
      setFoto(await createImageBitmap(file));
    } catch {
      setErrore('Questa foto non si riesce ad aprire: prova con un JPG o un PNG.');
    }
  };

  const condividi = async (i: Immagine) => {
    const file = new File([i.blob], nomeFile(e.titolo, i.formato), { type: 'image/png' });
    try {
      await navigator.share({ files: [file], title: e.titolo });
    } catch {
      /* condivisione annullata */
    }
  };
  const puoCondividere = (i: Immagine) =>
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [new File([i.blob], 'x.png', { type: 'image/png' })] });

  return (
    <Modale chiudi={chiudi} larga>
      <h2>Copertina social</h2>
      <p>
        Scegli una foto dell'uscita: resta sul tuo dispositivo e non viene caricata sul sito. Nella storia, lo spazio in
        basso è per lo sticker link di Instagram.
      </p>
      <button className="btn" style={{ marginBottom: '1rem' }} onClick={() => campo.current?.click()}>
        {foto ? 'Cambia foto' : 'Scegli foto'}
      </button>
      <input
        ref={campo}
        type="file"
        accept="image/*"
        hidden
        onChange={(ev) => void scegli(ev.target.files?.[0])}
        aria-label="Scegli la foto della copertina"
      />
      {errore && <p role="alert">{errore}</p>}
      {!immagini.length ? (
        <p aria-live="polite">Preparo le copertine…</p>
      ) : (
        <div className="copertine-social">
          {immagini.map((i) => (
            <figure key={i.formato} className={'copertina-' + i.formato}>
              <figcaption>{NOMI[i.formato]}</figcaption>
              <img src={i.url} alt={`Anteprima ${NOMI[i.formato].toLowerCase()} di ${e.titolo}`} />
              <div style={{ display: 'flex', gap: '.4rem', flexWrap: 'wrap', marginTop: '.5rem' }}>
                <a className="btn" href={i.url} download={nomeFile(e.titolo, i.formato)}>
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
      <label htmlFor="testo-telegram" style={{ display: 'block', fontWeight: 600, marginTop: '1.5rem' }}>
        Testo per Telegram
      </label>
      <p style={{ marginTop: '.2rem' }}>Da pubblicare insieme alla copertina: puoi modificarlo prima di copiarlo.</p>
      <textarea
        id="testo-telegram"
        value={testo}
        onChange={(ev) => setTesto(ev.target.value)}
        rows={12}
        style={{ width: '100%' }}
      />
      <div style={{ display: 'flex', gap: '.6rem', alignItems: 'center', marginTop: '.5rem' }}>
        <button className="btn" onClick={() => void copia()}>
          Copia testo
        </button>
        <span aria-live="polite">{copiato ? 'Copiato' : ''}</span>
      </div>
      <div style={{ marginTop: '1rem', textAlign: 'right' }}>
        <button className="btn sec" onClick={chiudi}>
          Chiudi
        </button>
      </div>
    </Modale>
  );
}
