import { useEffect, useMemo, useRef, useState } from 'react';
import { disegnaPost, type FormatoPost } from '../../componenti/post-social';
import {
  FIRMA_GUIDA,
  FIRMABILI,
  didascaliaConFirma,
  firmaPredefinita,
  MODELLI,
  NOMI_TIPO,
  RUOLO_GUIDA,
  schedeDaDisegnare,
  type TestoScheda,
  type TipoPost,
} from '../../componenti/testi-social';

interface Immagine {
  url: string;
  blob: Blob;
  nome: string;
}

const VUOTA: TestoScheda = { titolo: '', testo: '', dettaglio: '' };
const slug = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'post';

/** Direttivo › Sito › Post social (change post-social). */
export function Social() {
  const [tipo, setTipo] = useState<TipoPost>('curiosita');
  const proposti = MODELLI.filter((m) => m.tipo === tipo);
  const [modello, setModello] = useState(proposti[0]?.id ?? '');
  const [testi, setTesti] = useState<TestoScheda[]>(proposti[0]?.schede ?? [VUOTA]);
  const [didascalia, setDidascalia] = useState(
    didascaliaConFirma(proposti[0]?.didascalia ?? '', firmaPredefinita(tipo)),
  );
  const [conFirma, setConFirma] = useState(firmaPredefinita(tipo));
  const [firma, setFirma] = useState(FIRMA_GUIDA);
  const [ruolo, setRuolo] = useState(RUOLO_GUIDA);
  const [formato, setFormato] = useState<FormatoPost>('post');
  const [foto, setFoto] = useState<ImageBitmap | null>(null);
  const [immagini, setImmagini] = useState<Immagine[]>([]);
  const [copiato, setCopiato] = useState(false);
  const [erroreFoto, setErroreFoto] = useState('');
  const campoFoto = useRef<HTMLInputElement>(null);

  const scegliModello = (id: string, t: TipoPost = tipo, f: boolean = conFirma) => {
    const m = MODELLI.find((x) => x.id === id && x.tipo === t);
    setModello(id);
    if (m) {
      setTesti(m.schede.map((s) => ({ ...s })));
      setDidascalia(didascaliaConFirma(m.didascalia, f && FIRMABILI.has(t)));
    } else {
      setTesti(t === 'carosello' ? [{ ...VUOTA }, { ...VUOTA }] : [{ ...VUOTA }]);
      setDidascalia('');
    }
  };
  const cambiaTipo = (t: TipoPost) => {
    setTipo(t);
    setConFirma(firmaPredefinita(t));
    scegliModello(MODELLI.find((m) => m.tipo === t)?.id ?? '', t, firmaPredefinita(t));
  };
  const scegliFoto = async (f: File | undefined) => {
    if (!f) return;
    setErroreFoto('');
    try {
      setFoto(await createImageBitmap(f));
    } catch {
      setErroreFoto('Questa foto non si riesce ad aprire: prova con un JPG o un PNG.');
    }
  };
  const cambiaTesto = (i: number, v: Partial<TestoScheda>) =>
    setTesti((l) => l.map((s, k) => (k === i ? { ...s, ...v } : s)));

  const schede = useMemo(
    () => schedeDaDisegnare(tipo, testi, firma, formato, ruolo, conFirma),
    [tipo, testi, firma, formato, ruolo, conFirma],
  );
  useEffect(() => {
    let vivo = true;
    const t = setTimeout(() => {
      void (async () => {
        const fatte: Immagine[] = [];
        for (const [i, s] of schede.entries()) {
          const c = await disegnaPost(s, formato, foto);
          const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png'));
          const base = slug(testi[0]?.titolo ?? 'post');
          if (blob)
            fatte.push({
              blob,
              url: URL.createObjectURL(blob),
              nome: `${base}-${formato}${schede.length > 1 ? `-${i + 1}` : ''}.png`,
            });
        }
        if (vivo)
          setImmagini((vecchie) => {
            vecchie.forEach((x) => URL.revokeObjectURL(x.url));
            return fatte;
          });
        else fatte.forEach((x) => URL.revokeObjectURL(x.url));
      })();
    }, 350);
    return () => {
      vivo = false;
      clearTimeout(t);
    };
  }, [schede, formato, foto, testi]);

  const scaricaTutte = () =>
    immagini.forEach((x, i) =>
      setTimeout(() => {
        const a = document.createElement('a');
        a.href = x.url;
        a.download = x.nome;
        a.click();
      }, i * 400),
    );
  const files = () => immagini.map((x) => new File([x.blob], x.nome, { type: 'image/png' }));
  const puoCondividere =
    immagini.length > 0 && typeof navigator.canShare === 'function' && navigator.canShare({ files: files() });
  const condividi = async () => {
    try {
      await navigator.share({ files: files(), text: didascalia });
    } catch {
      /* annullata */
    }
  };
  const copia = async () => {
    try {
      await navigator.clipboard.writeText(didascalia);
      setCopiato(true);
      setTimeout(() => setCopiato(false), 2500);
    } catch {
      /* appunti non disponibili */
    }
  };

  return (
    <div className="post-social">
      <div className="card">
        <h2>Post social</h2>
        <div className="interruttore tipi-post" role="tablist" aria-label="Tipo di post">
          {(Object.keys(NOMI_TIPO) as TipoPost[]).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={t === tipo}
              className={t === tipo ? 'on' : ''}
              onClick={() => cambiaTipo(t)}
            >
              {NOMI_TIPO[t]}
            </button>
          ))}
        </div>
        <label htmlFor="ps-modello">Testo proposto</label>
        <select id="ps-modello" value={modello} onChange={(e) => scegliModello(e.target.value)}>
          {proposti.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nome}
            </option>
          ))}
          <option value="">Scrivo da zero</option>
        </select>

        {testi.map((s, i) => (
          <fieldset key={i} className="scheda-post">
            <legend>
              {tipo === 'carosello' ? (i === 0 ? 'Copertina' : `Scheda ${i + 1}`) : 'Testi dell’immagine'}
            </legend>
            <label htmlFor={`ps-titolo-${i}`}>Titolo</label>
            <input
              id={`ps-titolo-${i}`}
              value={s.titolo}
              maxLength={80}
              onChange={(e) => cambiaTesto(i, { titolo: e.target.value })}
            />
            {(tipo === 'annuncio' || i === 0) && (
              <>
                <label htmlFor={`ps-dettaglio-${i}`}>Riga in evidenza (data, luogo…)</label>
                <input
                  id={`ps-dettaglio-${i}`}
                  value={s.dettaglio ?? ''}
                  maxLength={60}
                  onChange={(e) => cambiaTesto(i, { dettaglio: e.target.value })}
                />
              </>
            )}
            <label htmlFor={`ps-testo-${i}`}>Testo</label>
            <textarea
              id={`ps-testo-${i}`}
              value={s.testo}
              rows={3}
              maxLength={320}
              onChange={(e) => cambiaTesto(i, { testo: e.target.value })}
            />
            {tipo === 'carosello' && testi.length > 2 && (
              <button
                type="button"
                className="btn sec pic"
                onClick={() => setTesti((l) => l.filter((_, k) => k !== i))}
              >
                Togli questa scheda
              </button>
            )}
          </fieldset>
        ))}
        {tipo === 'carosello' && testi.length < 7 && (
          <button type="button" className="btn sec pic" onClick={() => setTesti((l) => [...l, { ...VUOTA }])}>
            + Aggiungi una scheda
          </button>
        )}
        {tipo === 'carosello' && (
          <p className="meta">In fondo si aggiunge da sola la scheda finale “Cammina con noi”.</p>
        )}

        {FIRMABILI.has(tipo) && (
          <label className="spunta">
            <input
              type="checkbox"
              checked={conFirma}
              onChange={(e) => {
                setConFirma(e.target.checked);
                setDidascalia((d) => didascaliaConFirma(d, e.target.checked));
              }}
            />{' '}
            Inserisci la firma della guida
          </label>
        )}
        {FIRMABILI.has(tipo) && conFirma && (
          <>
            <label htmlFor="ps-firma">Firma</label>
            <input
              id="ps-firma"
              value={firma}
              maxLength={70}
              placeholder="A cura di …"
              onChange={(e) => setFirma(e.target.value)}
            />
            <label htmlFor="ps-ruolo">Seconda riga della firma</label>
            <input id="ps-ruolo" value={ruolo} maxLength={60} onChange={(e) => setRuolo(e.target.value)} />
            <p className="meta">
              Con la firma compaiono il logo della guida sulle schede e la sua menzione nella didascalia.
            </p>
          </>
        )}
        <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap', marginTop: '1rem' }}>
          <button type="button" className="btn" onClick={() => campoFoto.current?.click()}>
            {foto ? 'Cambia foto' : 'Scegli foto'}
          </button>
          {foto && (
            <button type="button" className="btn sec" onClick={() => setFoto(null)}>
              Senza foto
            </button>
          )}
          <input
            ref={campoFoto}
            type="file"
            accept="image/*"
            hidden
            aria-label="Scegli la foto del post"
            onChange={(e) => {
              void scegliFoto(e.target.files?.[0]);
              // dopo "Senza foto" si può riprendere la stessa
              e.target.value = '';
            }}
          />
        </div>
        {erroreFoto && (
          <p className="msg err" role="alert">
            {erroreFoto}
          </p>
        )}
      </div>

      <div className="card">
        <div className="interruttore" role="tablist" aria-label="Formato">
          {(['post', 'storia'] as const).map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={f === formato}
              className={f === formato ? 'on' : ''}
              onClick={() => setFormato(f)}
            >
              {f === 'post' ? 'Post 4:5' : 'Storia'}
            </button>
          ))}
        </div>
        <div className={`anteprime-post ${formato}`} aria-live="polite">
          {immagini.map((x, i) => (
            <figure key={x.url}>
              <img src={x.url} alt={`Anteprima ${i + 1} di ${immagini.length}`} />
              <a className="btn sec pic" href={x.url} download={x.nome}>
                Scarica
              </a>
            </figure>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap', marginTop: '.8rem' }}>
          {immagini.length > 1 && (
            <button type="button" className="btn" onClick={scaricaTutte}>
              Scarica tutte ({immagini.length})
            </button>
          )}
          {puoCondividere && (
            <button type="button" className="btn sec" onClick={() => void condividi()}>
              Condividi
            </button>
          )}
        </div>
        <label htmlFor="ps-didascalia" style={{ marginTop: '1.2rem', display: 'block', fontWeight: 600 }}>
          Didascalia per Instagram e Telegram
        </label>
        <textarea
          id="ps-didascalia"
          value={didascalia}
          rows={6}
          style={{ width: '100%' }}
          onChange={(e) => setDidascalia(e.target.value)}
        />
        <div style={{ display: 'flex', gap: '.6rem', alignItems: 'center', marginTop: '.5rem' }}>
          <button type="button" className="btn" onClick={() => void copia()}>
            Copia testo
          </button>
          <span aria-live="polite">{copiato ? 'Copiato' : ''}</span>
        </div>
      </div>
    </div>
  );
}
