import { useEffect, useState } from 'react';
import { Modale } from './Pagina';
import { disegna, nomeFile, type DatiCopertina, type Formato } from './copertine';

interface Immagine {
  formato: Formato;
  url: string;
  blob: Blob;
}

const NOMI: Record<Formato, string> = { post: 'Post (1280 × 720)', storia: 'Storia Instagram (1080 × 1920)' };

/** Anteprima delle copertine social di un'uscita, con foto scelta dal dispositivo (change copertine-social). */
export function CopertineSocial({ e, chiudi }: { e: DatiCopertina; chiudi: () => void }) {
  const [foto, setFoto] = useState<ImageBitmap | null>(null);
  const [immagini, setImmagini] = useState<Immagine[]>([]);
  const [errore, setErrore] = useState('');

  useEffect(() => {
    let vivo = true;
    const fatte: Immagine[] = [];
    void (async () => {
      for (const formato of ['post', 'storia'] as const) {
        const c = await disegna(e, formato, foto);
        const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png'));
        if (blob) fatte.push({ formato, blob, url: URL.createObjectURL(blob) });
      }
      if (vivo) setImmagini(fatte);
      else fatte.forEach((i) => URL.revokeObjectURL(i.url));
    })();
    return () => {
      vivo = false;
    };
  }, [e, foto]);
  useEffect(() => () => immagini.forEach((i) => URL.revokeObjectURL(i.url)), [immagini]);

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
      <label className="btn" style={{ display: 'inline-block', marginBottom: '1rem' }}>
        {foto ? 'Cambia foto' : 'Scegli foto'}
        <input
          type="file"
          accept="image/*"
          className="campo-file-nascosto"
          onChange={(ev) => void scegli(ev.target.files?.[0])}
          aria-label="Scegli la foto della copertina"
        />
      </label>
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
      <div style={{ marginTop: '1rem', textAlign: 'right' }}>
        <button className="btn sec" onClick={chiudi}>
          Chiudi
        </button>
      </div>
    </Modale>
  );
}
