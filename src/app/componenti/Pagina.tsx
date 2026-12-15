import { img, inquadratura } from '../img';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useHref } from 'react-router';
import { useBloccaScorrimento } from './bloccaScorrimento';
import { Stagione } from './Stagione';

/** Blocco in alto con titolo, testo, pulsanti e foto facoltativa (grafica di riserva se la foto manca). */
export function Hero({
  titolo,
  testo,
  foto,
  children,
  laterale,
  classe,
  fuoco,
}: {
  titolo: string;
  testo: ReactNode;
  foto?: string;
  children?: ReactNode;
  laterale?: ReactNode;
  classe?: string;
  /** punto da tenere al centro della foto; senza, quello di INQUADRATURA */
  fuoco?: string;
}) {
  const [conFoto, setConFoto] = useState(false);
  useEffect(() => {
    document.body.classList.add('con-hero');
    return () => document.body.classList.remove('con-hero');
  }, []);
  useEffect(() => {
    if (!foto) return;
    const img = new Image();
    img.onload = () => setConFoto(true);
    img.src = foto;
  }, [foto]);
  const testa = (
    <>
      <h1>{titolo}</h1>
      <p>{testo}</p>
      {children}
    </>
  );
  return (
    <section
      className={'hero' + (conFoto ? ' foto' : '') + (classe ? ' ' + classe : '')}
      style={
        conFoto && foto
          ? { backgroundImage: `url(${foto})`, backgroundPosition: fuoco || inquadratura(foto) }
          : undefined
      }
    >
      <img className="filigrana" src={img('marchio-bianco.png')} alt="" />
      <div className="dentro">
        {laterale ? (
          <div className="griglia-hero">
            <div>{testa}</div>
            {laterale}
          </div>
        ) : (
          testa
        )}
      </div>
      <svg className="monti" viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 120V70l120-50 90 40 130-55 110 60 90-35 140 55 120-45 200 80v0z" opacity=".3" />
        <path d="M0 120V95l150-40 120 35 160-50 140 50 130-25 300 55z" />
      </svg>
      {/* decorazione di stagione sopra il profilo delle montagne e sotto il testo (change tema-stagionale) */}
      <Stagione />
    </section>
  );
}

/** Fascia fotografica a tutta larghezza tra le sezioni (change fasce-fotografiche): foto 800/1600 px, caricata solo
 * quando serve; se il file manca resta la fascia bordeaux. */
export function Fascia({ nome }: { nome: string }) {
  const [errore, setErrore] = useState(false);
  return (
    <div className="fascia">
      {!errore && (
        <img
          src={img(nome + '.jpg')}
          srcSet={`${img(nome + '-800.jpg')} 800w, ${img(nome + '.jpg')} 1600w`}
          sizes="100vw"
          alt=""
          style={{ objectPosition: inquadratura(nome + '.jpg') }}
          loading="lazy"
          decoding="async"
          onError={() => setErrore(true)}
        />
      )}
    </div>
  );
}

/** Contenuto principale; `classe` va sul body come nel sito storico (area, pag-associazione). */
export function Principale({ children, classe }: { children: ReactNode; classe?: string }) {
  useEffect(() => {
    if (!classe) return;
    document.body.classList.add(classe);
    return () => document.body.classList.remove(classe);
  }, [classe]);
  // tabIndex -1: il link "Vai al contenuto" e il cambio di pagina ci portano il focus (change anteprima-link-e-ricerca)
  return (
    <main id="app" tabIndex={-1}>
      {children}
    </main>
  );
}

/**
 * Segnaposto mentre arrivano i dati: schede grigie che ricordano la forma del contenuto (uscite o righe di testo)
 * al posto della sola scritta. Il testo resta per i lettori di schermo; l'animazione si spegne con "riduci movimento".
 */
export function Segnaposto({
  testo = 'Caricamento…',
  forma = 'uscite',
  quante = 3,
}: {
  testo?: string;
  forma?: 'uscite' | 'testo';
  quante?: number;
}) {
  return (
    <div className={`segnaposto ${forma}`} role="status" aria-busy="true">
      <span className="solo-lettori">{testo}</span>
      {Array.from({ length: quante }, (_, k) =>
        forma === 'uscite' ? (
          <div key={k} className="card evento sp-scheda" aria-hidden="true">
            <div className="sp sp-data" />
            <div style={{ flex: 1 }}>
              <div className="sp sp-titolo" />
              <div className="sp sp-riga" />
              <div className="sp sp-riga corta" />
            </div>
          </div>
        ) : (
          <div key={k} className="sp sp-riga" aria-hidden="true" />
        ),
      )}
    </div>
  );
}

export function Messaggio({ testo, ok }: { testo: string; ok?: boolean }) {
  return <div className={`msg ${ok ? 'ok' : 'err'}`}>{testo}</div>;
}

/** Elementi che possono prendere il focus, per portarci dentro chi usa la tastiera. */
const FOCALIZZABILI =
  'input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled), button:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])';

// Finestre aperte, dalla più vecchia alla più recente: Esc chiude solo quella in cima (change
// conferme-azioni-irreversibili), per esempio la conferma sopra la finestra degli iscritti.
const pila: object[] = [];

/**
 * Finestra sopra la pagina. Prende il nome dal suo primo titolo (anche quando il contenuto arriva dopo, come l'editor
 * dell'avatar caricato a richiesta), porta il focus al primo elemento e alla chiusura lo rimette dov'era. Finché è
 * aperta la pagina sotto non scorre.
 */
export function Modale({
  children,
  chiudi,
  larga = false,
  fuoco,
  classi,
  descrizione,
}: {
  children: ReactNode;
  chiudi: () => void;
  /** finestra più larga per le tabelle (elenco iscritti) */
  larga?: boolean;
  /** selettore dell'elemento che prende il focus all'apertura, al posto del primo focalizzabile */
  fuoco?: string;
  /** classi al posto di velo e modale, per le app con un altro foglio di stile (quiz) */
  classi?: { velo: string; finestra: string };
  /** id del testo che descrive la finestra, letto dai lettori di schermo dopo il titolo */
  descrizione?: string;
}) {
  const rif = useRef<HTMLDivElement>(null);
  const idTitolo = useId();
  // la pagina sotto resta ferma finché la finestra è aperta (change pagina-ferma-con-finestre)
  useBloccaScorrimento();
  const io = useRef({});
  useEffect(() => {
    const segno = io.current;
    pila.push(segno);
    return () => {
      const i = pila.lastIndexOf(segno);
      if (i >= 0) pila.splice(i, 1);
    };
  }, []);
  useEffect(() => {
    const tasti = (e: KeyboardEvent) => e.key === 'Escape' && pila[pila.length - 1] === io.current && chiudi();
    document.addEventListener('keydown', tasti);
    return () => document.removeEventListener('keydown', tasti);
  }, [chiudi]);
  useEffect(() => {
    const finestra = rif.current;
    const daRidare = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!finestra) return;
    finestra.focus();
    const collega = () => {
      const titolo = finestra.querySelector('h1, h2, h3, h4');
      if (!titolo) return false;
      titolo.id ||= idTitolo;
      finestra.setAttribute('aria-labelledby', titolo.id);
      if (finestra.contains(document.activeElement) && document.activeElement !== finestra) return true;
      (
        (fuoco && finestra.querySelector<HTMLElement>(fuoco)) ||
        finestra.querySelector<HTMLElement>(FOCALIZZABILI)
      )?.focus();
      return true;
    };
    const osserva = new MutationObserver(() => collega() && osserva.disconnect());
    if (!collega()) osserva.observe(finestra, { childList: true, subtree: true });
    return () => {
      osserva.disconnect();
      if (daRidare?.isConnected) daRidare.focus();
    };
    // il focus iniziale (fuoco) si decide una volta all'apertura
  }, [idTitolo]);
  return (
    <div className={classi?.velo ?? 'velo'} onClick={(e) => e.target === e.currentTarget && chiudi()}>
      <div
        ref={rif}
        className={classi?.finestra ?? (larga ? 'modale larga' : 'modale')}
        role="dialog"
        aria-modal="true"
        aria-describedby={descrizione}
        tabIndex={-1}
      >
        {children}
      </div>
    </div>
  );
}

/** Link a una pagina del sito che si apre in una nuova scheda, per non perdere i dati di un modulo. */
export function LinkScheda({ a, children }: { a: string; children: ReactNode }) {
  return (
    <a href={useHref(a)} target="_blank" rel="noopener">
      {children}
    </a>
  );
}
