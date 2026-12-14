import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { ERRORE_RICEVUTA, MAX_RICEVUTA, TIPI_RICEVUTA, linkPaypal } from '../../shared/ricevute';
import type { Tessera } from '../../shared/tipi';

// Pezzi comuni a modulo di adesione e rinnovo dal Profilo (change rinnovo-con-ricevuta): riquadro della ricevuta,
// pulsante "Copia" e pagamento con PayPal.

const TIPI = Object.keys(TIPI_RICEVUTA);
const peso = (n: number) =>
  n < 1024 * 1024 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576).toFixed(1).replace('.', ',') + ' MB';

/** Errore della ricevuta scelta, oppure null se va bene o non c'è (gli stessi controlli del server sul tipo). */
export const erroreRicevuta = (f: File | null | undefined): string | null =>
  f && (f.size > MAX_RICEVUTA || !TIPI.includes(f.type)) ? ERRORE_RICEVUTA : null;

export function Copia({ testo, etichetta = 'Copia' }: { testo: string; etichetta?: string }) {
  const [fatto, setFatto] = useState(false);
  return (
    <button
      type="button"
      className="btn sec pic"
      onClick={() =>
        void navigator.clipboard
          ?.writeText(testo)
          .then(() => setFatto(true))
          .catch(() => undefined)
      }
    >
      {fatto ? 'Copiato' : etichetta}
    </button>
  );
}

/**
 * Riquadro della ricevuta: scelta, trascinamento, anteprima, Togli e controlli immediati
 * (change modulo-iscrizione-in-evidenza, poi rinnovo-con-ricevuta). Il file resta nel campo `ricevuta` del form.
 */
export function CaricaRicevuta({
  id,
  avvisa,
  onFile,
}: {
  id: string;
  avvisa: (testo: string) => void;
  onFile?: (f: File | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [sopra, setSopra] = useState(false);
  const [anteprima, setAnteprima] = useState<string | null>(null);
  useEffect(() => {
    if (!file?.type.startsWith('image/')) return setAnteprima(null);
    const url = URL.createObjectURL(file);
    setAnteprima(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const tieni = (f: File | null) => {
    setFile(f);
    onFile?.(f);
  };
  const scegli = (f: File | undefined) => {
    const el = input.current;
    if (!el) return;
    if (f && erroreRicevuta(f)) {
      el.value = '';
      tieni(null);
      avvisa(
        f.size > MAX_RICEVUTA
          ? 'La ricevuta supera 5 MB: prova con una foto più piccola o un PDF.'
          : 'La ricevuta deve essere un PDF, JPG, PNG o WebP.',
      );
      return;
    }
    tieni(f ?? null);
    if (f) avvisa('');
  };
  const trascinato = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setSopra(false);
    const f = e.dataTransfer.files[0];
    if (!f || !input.current) return;
    const dt = new DataTransfer();
    dt.items.add(f);
    input.current.files = dt.files;
    scegli(f);
  };
  return (
    <label
      className={'drop' + (sopra ? ' sopra' : '') + (file ? ' pieno' : '')}
      htmlFor={id}
      onDragEnter={(e) => (e.preventDefault(), setSopra(true))}
      onDragOver={(e) => (e.preventDefault(), setSopra(true))}
      onDragLeave={() => setSopra(false)}
      onDrop={trascinato}
    >
      <input
        ref={input}
        id={id}
        name="ricevuta"
        type="file"
        accept={TIPI.join(',')}
        className="file-nascosto"
        onChange={(e: ChangeEvent<HTMLInputElement>) => scegli(e.target.files?.[0])}
      />
      {file ? (
        <span className="drop-pieno">
          {anteprima && <img alt="" className="drop-img" src={anteprima} />}
          <span className="drop-nome">
            {file.name} ({peso(file.size)})
          </span>
          <button
            type="button"
            className="btn sec pic"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (input.current) input.current.value = '';
              tieni(null);
            }}
          >
            Togli
          </button>
        </span>
      ) : (
        <span className="drop-vuoto">
          <b>Carica la ricevuta</b>
          <br />
          <span className="meta">
            Tocca per scegliere un file, una foto o uno screenshot, oppure trascinalo qui. PDF, JPG, PNG o WebP fino a 5
            MB.
          </span>
        </span>
      )}
    </label>
  );
}

/** Pulsante paypal.me con l'importo della tessera e la nota da scrivere ("Amici e familiari"). */
export function PagaConPaypal({ nome, tessera, causale }: { nome: string; tessera: Tessera; causale: string }) {
  return (
    <>
      <p>
        <a className="btn sec" href={linkPaypal(nome, tessera)} target="_blank" rel="noopener">
          Paga con PayPal
        </a>
      </p>
      <p className="meta">
        Su PayPal scegli <b>Amici e familiari</b> e scrivi nella nota <b>{causale}</b>{' '}
        <Copia testo={causale} etichetta="Copia nota" />
      </p>
    </>
  );
}
