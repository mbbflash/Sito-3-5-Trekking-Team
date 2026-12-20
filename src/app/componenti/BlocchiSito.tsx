import {
  Suspense,
  lazy,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { TIPI_BLOCCO, type Blocco, type Link as LinkBlocco } from '../../shared/blocchi';
import { IBAN, INTESTATARIO, ibanAGruppi } from '../../shared/conto';
import { formatta, formattaRiga } from '../../shared/formatta';
import { TITOLI_BASE, blocchiPredefiniti, type PaginaBase } from '../../shared/pagine-predefinite';
import { TITOLO_HOME, titoloPagina } from '../../shared/titoli';
import { api, ErroreApi } from '../api';
import { MESI, dataIt, giorno } from '../date';
import { img, inquadratura } from '../img';
import { useArchivio, useEventi, useFunzione, useImpostazioni, useNumeri, usePaginaSito } from '../query';
import type { EventoPubblico, PaginaSito as PaginaSitoDati } from '../tipi';
import { useTitolo } from '../titolo';
import { Blocchi, immagine } from './Blocchi';
import { Copia } from './Copia';
import { Icona, esisteIcona } from './Icona';
import { Hero, Messaggio, Principale, Segnaposto } from './Pagina';
import { AvvisoFerma, CardEvento, Cartello } from './Uscite';
import { ferma, inEvidenza } from '../../shared/uscite';
import { GruppoPubblico } from './BarraGruppo';
import { htmlFidato } from '../fidato';

// Pagine del sito a blocchi (change pagine-modificabili, spec pagine-sito e sito-pubblico): stessa grafica delle
// pagine che prima erano scritte nel codice. I blocchi delle uscite passano da <Blocchi>, gli altri sono qui.

const DELLE_USCITE: readonly string[] = TIPI_BLOCCO;
const Riga = ({
  testo,
  tag = 'p',
  className,
  style,
}: {
  testo: string;
  tag?: 'p' | 'span';
  className?: string;
  style?: CSSProperties;
}) => {
  const Tag = tag;
  return (
    <Tag className={className} style={style} dangerouslySetInnerHTML={{ __html: htmlFidato(formattaRiga(testo)) }} />
  );
};

const iniziali = (n: string) =>
  n
    .split(' ')
    .map((x) => x[0])
    .slice(0, 2)
    .join('');

/** Foto di una persona; senza foto, o se non si carica, le iniziali (change direttivo-con-foto). */
export function FotoPersona({ nome, foto }: { nome: string; foto?: string }) {
  const [rotta, setRotta] = useState(false);
  const u = immagine(foto);
  if (!u || rotta) return <div className="iniz">{iniziali(nome)}</div>;
  return (
    <img
      className="iniz foto"
      src={u}
      alt={nome}
      width={64}
      height={64}
      loading="lazy"
      onError={() => setRotta(true)}
    />
  );
}

/** Link di un pulsante: pagina del sito, ancora della pagina, sito esterno, email o telefono. */
export function Collegamento({ l, className }: { l: LinkBlocco; className?: string }) {
  // /foto, /api, /quiz e i file non sono pagine dell'app: navigazione completa, come per i link nel testo
  if (paginaDellApp(l.url))
    return (
      <Link className={className} to={l.url}>
        {l.testo}
      </Link>
    );
  const esterno = l.url.startsWith('https://');
  return (
    <a className={className} href={l.url} {...(esterno ? { target: '_blank', rel: 'noopener' } : {})}>
      {l.testo}
    </a>
  );
}

/** Fascia fotografica a tutta larghezza; le fasce del sito hanno anche la versione da 800 px. */
function FasciaFoto({ foto, fuoco, testo }: { foto: string; fuoco: string; testo: string }) {
  const [errore, setErrore] = useState(false);
  const u = immagine(foto);
  const piccola = /^\/img\/fascia-[a-z]+\.jpg$/.test(foto) ? immagine(foto.replace(/\.jpg$/, '-800.jpg')) : '';
  return (
    <div className="fascia">
      {u && !errore && (
        <img
          src={u}
          srcSet={piccola ? `${piccola} 800w, ${u} 1600w` : undefined}
          sizes={piccola ? '100vw' : undefined}
          alt=""
          style={{ objectPosition: fuoco || inquadratura(foto) }}
          loading="lazy"
          decoding="async"
          onError={() => setErrore(true)}
        />
      )}
      {testo && <p className="fascia-testo">{testo}</p>}
    </div>
  );
}

const dal = (anno?: string | null) => (anno && /^\d{4}$/.test(anno) ? ` dal ${anno}` : '');

function Numeri() {
  const n = useNumeri().data;
  const anni = new Date().getFullYear() - 2018;
  const cifre: [number, string][] = n
    ? (
        [
          [anni, 'anni sui sentieri'],
          // l'anno di partenza dice da quando contano: l'archivio e il registro presenze non iniziano insieme
          [n.uscite, `escursioni in archivio${dal(n.uscite_dal)}`],
          [n.soci, 'soci'],
          [n.presenze, `presenze alle uscite${dal(n.presenze_dal)}`],
        ] as [number, string][]
      ).filter(([x], k) => (k === 0 ? x > 0 : x >= 10))
    : [];
  // gli anni da soli sembrano un numero di riempimento: il blocco compare solo con almeno un dato della comunità
  if (cifre.length < 2) return null;
  return (
    <div className="numeri">
      {cifre.map(([x, t]) => (
        <div key={t}>
          <b>{x}</b>
          <span>{t}</span>
        </div>
      ))}
    </div>
  );
}

/**
 * Cartello del prossimo evento in programma, con sopra una striscia per ogni uscita annullata o rimandata che viene
 * prima (change uscite-annullate-chiare). Se nessun evento è in programma, il cartello mostra il primo, fermo.
 */
function CartelloInCima({ eventi }: { eventi: EventoPubblico[] }) {
  const { cartello, strisce } = inCima(eventi);
  if (!cartello) return null;
  return (
    <>
      {strisce.map((f) => (
        <AvvisoFerma key={f.id} e={f} />
      ))}
      <Cartello e={cartello} />
    </>
  );
}

/**
 * Eventi in cima alla home: il cartello e al massimo due strisce, perché la colonna resti un cartello e non un elenco.
 * Se nessun evento è in programma il cartello mostra il primo, fermo, senza strisce: gli altri sono nella fila sotto.
 */
function inCima(eventi: EventoPubblico[]): { cartello?: EventoPubblico; strisce: EventoPubblico[] } {
  const { prossima, ferme } = inEvidenza(eventi);
  return prossima ? { cartello: prossima, strisce: ferme.slice(0, 2) } : { cartello: ferme[0], strisce: [] };
}

function Prossima({ titolo }: { titolo: string }) {
  const eventi = useEventi().data;
  if (!eventi?.length) return null;
  return (
    <div className="sezione">
      {titolo && <h2>{titolo}</h2>}
      <div className="colonna-cartello">
        <CartelloInCima eventi={eventi} />
      </div>
    </div>
  );
}

/**
 * Fila di schede che scorre di lato, con le frecce ‹ › per chi usa il mouse (change pagine-pubbliche-rifinite): senza,
 * da computer non si capiva che ci fossero altre schede. Da telefono si scorre col dito e le frecce non servono.
 */
function FilaScorrevole({ etichetta, children }: { etichetta: string; children: ReactNode }) {
  const fila = useRef<HTMLDivElement>(null);
  const scorri = (verso: 1 | -1) => {
    const f = fila.current;
    if (!f) return;
    const scheda = f.firstElementChild?.getBoundingClientRect().width ?? f.clientWidth;
    f.scrollBy({
      left: verso * (scheda + 16),
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  };
  return (
    <div className="fila-scorrevole">
      <div className="fila" tabIndex={0} role="region" aria-label={etichetta} ref={fila}>
        {children}
      </div>
      <div className="fila-frecce">
        <button
          type="button"
          className="fila-freccia indietro"
          aria-label="Schede precedenti"
          onClick={() => scorri(-1)}
        />
        <button
          type="button"
          className="fila-freccia avanti"
          aria-label="Schede successive"
          onClick={() => scorri(1)}
        />
      </div>
    </div>
  );
}

function Successive({ titolo, salta }: { titolo: string; salta: number }) {
  const eventi = useEventi();
  const tutti = eventi.data ?? [];
  // senza gli eventi già in cima (cartello e strisce delle uscite ferme); "in programma" conta solo quelli validi
  const giaInCima = new Set<number>();
  if (salta) {
    const { cartello, strisce } = inCima(tutti);
    for (const e of [...strisce, ...(cartello ? [cartello] : [])]) giaInCima.add(e.id);
  }
  const ev = tutti.filter((e) => !giaInCima.has(e.id));
  const validi = tutti.filter((e) => !ferma(e)).length;
  return (
    <div className="sezione">
      {titolo && <h2>{titolo}</h2>}
      {eventi.isPending ? (
        <Segnaposto quante={2} />
      ) : eventi.isError ? (
        <Messaggio testo={eventi.error.message} />
      ) : ev.length ? (
        <>
          <FilaScorrevole etichetta={titolo || 'I prossimi eventi'}>
            {ev.slice(0, 6).map((e) => (
              <CardEvento key={e.id} e={e} />
            ))}
          </FilaScorrevole>
          {validi > 3 && (
            <Link className="btn sec" to="/eventi">
              Scopri tutti i {validi} eventi in programma
            </Link>
          )}
        </>
      ) : tutti.length ? (
        <div className="card vuoto-msg">Gli altri eventi del mese arrivano a fine mese.</div>
      ) : (
        <div className="card vuoto-msg">
          Il programma del prossimo mese arriva a fine mese: seguici sul canale Telegram per non perderlo.
        </div>
      )}
    </div>
  );
}

function Ultima({ titolo }: { titolo: string }) {
  // un'uscita annullata non è "l'ultima escursione"
  const ultima = useArchivio().data?.find((x) => x.tipo !== 'evento' && x.stato !== 'annullata');
  return (
    <div className="sezione">
      {titolo && <h2>{titolo}</h2>}
      {ultima && (
        <div className="card evento">
          <div className="data">
            <b>{giorno(ultima.data).getDate()}</b>
            <span>{MESI[giorno(ultima.data).getMonth()]}</span>
          </div>
          <div style={{ flex: 1 }}>
            <h3>{ultima.titolo}</h3>
            <div className="meta">{dataIt(ultima.data)}</div>
            <img
              src={img('ultima.jpg')}
              alt=""
              style={{
                width: '100%',
                maxHeight: 340,
                objectFit: 'cover',
                objectPosition: inquadratura('ultima.jpg'),
                borderRadius: 'var(--r-s)',
                marginTop: '.6rem',
              }}
              onError={(e) => e.currentTarget.remove()}
            />
            <div style={{ marginTop: '.6rem' }}>
              <Link className="btn sec pic" to="/eventi?vista=archivio">
                Archivio escursioni
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Intestazione con foto; nella home anche il cartello della prossima uscita e il riquadro del quiz. */
function Intestazione({ b }: { b: Extract<Blocco, { tipo: 'intestazione' }> }) {
  const eventi = useEventi().data ?? [];
  const impostazioni = useImpostazioni().data;
  const pulsanti = b.pulsanti.filter((p) => p.testo && p.url);
  // cartello, strisce delle uscite ferme e quiz in una colonna larga quanto il cartello
  const laterale =
    b.cartello && (eventi.length || impostazioni?.quizPulsante) ? (
      <div className="colonna-cartello">
        <CartelloInCima eventi={eventi} />
        {impostazioni?.quizPulsante && (
          // riquadro del quiz sotto il cartello (change quiz-annuale)
          <a className="riquadro-quiz" href={impostazioni.quizIndirizzo}>
            <strong>Quiz della serata</strong>
            <span>Il sentiero dei quiz è aperto: entra con il codice che ti danno in sala.</span>
          </a>
        )}
      </div>
    ) : undefined;
  return (
    <Hero
      titolo={b.titolo}
      testo={b.testo ? <Riga tag="span" testo={b.testo} /> : ''}
      foto={immagine(b.foto) || undefined}
      fuoco={b.fuoco || undefined}
      classe={b.grande ? undefined : 'hero-corto'}
      laterale={laterale}
    >
      {pulsanti.length > 0 && (
        <div className="pulsanti">
          {pulsanti.map((p, k) => (
            <Collegamento key={k} l={p} className={k ? 'btn sec' : 'btn'} />
          ))}
        </div>
      )}
    </Hero>
  );
}

function Persone({ b }: { b: Extract<Blocco, { tipo: 'persone' }> }) {
  return (
    <div className="sezione">
      {b.titolo && <h2>{b.titolo}</h2>}
      <div className="griglia">
        {b.persone.map((m, k) => (
          <div key={k} className="card persona">
            <FotoPersona nome={m.nome} foto={m.foto} />
            <div>
              <b>{m.nome}</b>
              <div className="meta">{m.ruolo}</div>
            </div>
          </div>
        ))}
      </div>
      {b.nota && <Riga className="meta" testo={b.nota} />}
    </div>
  );
}

function Domande({ b }: { b: Extract<Blocco, { tipo: 'domande' }> }) {
  return (
    <div className="faq">
      {b.domande.map((x, i) => (
        <details key={i} open={i === 0}>
          <summary>{x.d}</summary>
          <p style={{ margin: '.6rem 0 0' }} dangerouslySetInnerHTML={{ __html: htmlFidato(formattaRiga(x.r)) }} />
        </details>
      ))}
    </div>
  );
}

function Convenzioni({ b }: { b: Extract<Blocco, { tipo: 'convenzioni' }> }) {
  return (
    <div className="griglia">
      {b.schede.map((c, k) => (
        <div key={k} className="card">
          <h3>{c.nome}</h3>
          {c.tipo && <div className="meta">{c.tipo}</div>}
          {c.offerta && (
            <p style={{ margin: '.7rem 0' }}>
              <span className="tag">offerta</span> {c.offerta}
            </p>
          )}
          {c.come && (
            <p className="meta" style={{ margin: '.3rem 0' }}>
              Come: {c.come}
            </p>
          )}
          {c.indirizzo && (
            <p className="meta" style={{ margin: '.3rem 0' }}>
              <Icona nome="luogo" /> {c.indirizzo}
            </p>
          )}
          {c.tel && (
            <p className="meta" style={{ margin: '.3rem 0' }}>
              <Icona nome="telefono" /> <a href={'tel:' + c.tel.replace(/ /g, '')}>{c.tel}</a>
            </p>
          )}
          <div>
            {c.link
              .filter((l) => l.url)
              .map((l, j) => (
                <span key={j} style={{ marginRight: '.7rem' }}>
                  <Collegamento l={{ testo: l.testo || l.url, url: l.url }} />
                </span>
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function Contatti({ b }: { b: Extract<Blocco, { tipo: 'contatti' }> }) {
  return (
    <div className="griglia">
      {(b.email || b.telefono || b.pec || b.nota) && (
        <div className="card">
          <h3>Scrivici</h3>
          <p>
            {b.email && (
              <>
                <Icona nome="posta" /> <a href={'mailto:' + b.email}>{b.email}</a>
                <br />
              </>
            )}
            {b.telefono && (
              <>
                <Icona nome="telefono" /> <a href={'tel:' + b.telefono.replace(/ /g, '')}>{b.telefono}</a>
                <br />
              </>
            )}
            {b.pec && <>PEC: {b.pec}</>}
          </p>
          {b.nota && <Riga className="meta" style={{ margin: 0 }} testo={b.nota} />}
        </div>
      )}
      {b.canali
        .filter((x) => x.url)
        .map((x, k) => (
          <a
            key={k}
            className="card canale"
            href={x.url}
            {...(x.url.startsWith('https://') ? { target: '_blank', rel: 'noopener' } : {})}
          >
            {esisteIcona(x.icona) && <Icona nome={x.icona} />}
            <div>
              <h3 style={{ margin: 0 }}>{x.titolo}</h3>
              <div className="meta">{x.testo}</div>
            </div>
          </a>
        ))}
    </div>
  );
}

// Il modulo "Diventa socio" si scarica solo quando la pagina che lo contiene viene aperta
// (change primo-caricamento-leggero).
const ModuloAdesione = lazy(() => import('./ModuloAdesione').then((m) => ({ default: m.ModuloAdesione })));

function Adesione({ b }: { b: Extract<Blocco, { tipo: 'adesione' }> }) {
  return (
    <div className="sezione iscr-griglia">
      <Suspense
        fallback={
          // stesso id del modulo, così "Diventa socio" (/associazione#adesione) porta qui anche mentre si scarica
          <div className="card modulo-isc" id="adesione">
            <Segnaposto testo="Caricamento del modulo…" forma="testo" quante={6} />
          </div>
        }
      >
        <ModuloAdesione />
      </Suspense>
      {b.riquadri.length > 0 && (
        <aside className="iscr-lato">
          {b.riquadri.map((r, k) => (
            <div key={k} className="card">
              {r.titolo && <h3>{r.titolo}</h3>}
              <div className="testo-riquadro" dangerouslySetInnerHTML={{ __html: htmlFidato(formatta(r.testo)) }} />
            </div>
          ))}
        </aside>
      )}
    </div>
  );
}

function Invito({ b }: { b: Extract<Blocco, { tipo: 'invito' }> }) {
  return (
    <div className="sezione invito">
      <div>
        {b.titolo && <h2>{b.titolo}</h2>}
        {b.testo && <Riga testo={b.testo} />}
      </div>
      {b.pulsante && b.url && <Collegamento l={{ testo: b.pulsante, url: b.url }} className="btn" />}
    </div>
  );
}

/** Riquadro per donare con bonifico (change sostienici-donazioni): intestatario e IBAN dal codice, causale dall'editor. */
function Donazione({ b }: { b: Extract<Blocco, { tipo: 'donazione' }> }) {
  return (
    <div className="card donazione">
      <h3>Bonifico</h3>
      <dl>
        <div>
          <dt>Intestato a</dt>
          <dd>{INTESTATARIO}</dd>
        </div>
        <div>
          <dt>IBAN</dt>
          <dd>
            <b className="iban">{ibanAGruppi(IBAN)}</b>
            <Copia testo={IBAN} etichetta="Copia IBAN" />
          </dd>
        </div>
        {b.causale && (
          <div>
            <dt>Causale</dt>
            <dd>
              <b>{b.causale}</b>
              <Copia testo={b.causale} etichetta="Copia causale" />
            </dd>
          </div>
        )}
      </dl>
      {b.nota && <Riga className="meta" testo={b.nota} />}
    </div>
  );
}

/** Un blocco del sito che non è anche delle uscite. `salta` = uscite già mostrate nel cartello in alto. */
export function BloccoSito({ b, salta }: { b: Blocco; salta: number }): ReactNode {
  switch (b.tipo) {
    case 'intestazione':
      return <Intestazione b={b} />;
    case 'fascia':
      return <FasciaFoto foto={b.foto} fuoco={b.fuoco} testo={b.testo} />;
    case 'persone':
      return <Persone b={b} />;
    case 'domande':
      return <Domande b={b} />;
    case 'convenzioni':
      return <Convenzioni b={b} />;
    case 'contatti':
      return <Contatti b={b} />;
    case 'adesione':
      return <Adesione b={b} />;
    case 'invito':
      return <Invito b={b} />;
    case 'donazione':
      return <Donazione b={b} />;
    case 'automatico':
      // con i numeri anche la barra dell'obiettivo di gruppo, se accesa (change livelli-badge-sfide)
      if (b.cosa === 'numeri')
        return (
          <>
            <Numeri />
            <GruppoPubblico />
          </>
        );
      if (b.cosa === 'prossima') return <Prossima titolo={b.titolo} />;
      if (b.cosa === 'successive') return <Successive titolo={b.titolo} salta={salta} />;
      return <Ultima titolo={b.titolo} />;
    default:
      return null;
  }
}

/** Gruppi di blocchi consecutivi: quelli delle uscite insieme (testi, foto...), quelli del sito uno per uno. */
export function gruppi(blocchi: Blocco[]): { inizio: number; blocchi: Blocco[]; uscita: boolean }[] {
  const r: { inizio: number; blocchi: Blocco[]; uscita: boolean }[] = [];
  blocchi.forEach((b, i) => {
    const uscita = DELLE_USCITE.includes(b.tipo);
    const ultimo = r[r.length - 1];
    if (uscita && ultimo?.uscita) ultimo.blocchi.push(b);
    else r.push({ inizio: i, blocchi: [b], uscita });
  });
  return r;
}

/** Uscite già mostrate in cima alla pagina (cartello dell'intestazione o blocco "prossima uscita"). */
export const usciteInCima = (blocchi: Blocco[]): number =>
  blocchi.some((b) => (b.tipo === 'intestazione' && b.cartello) || (b.tipo === 'automatico' && b.cosa === 'prossima'))
    ? 1
    : 0;

/**
 * Vero per gli indirizzi dello stesso sito che apre il frontend React (/eventi, /associazione, /area/...), falso per
 * API, foto, file con estensione e quiz, che servono dal Worker con una navigazione completa (change
 * link-server-dalle-pagine).
 */
export function paginaDellApp(href: string): boolean {
  if (!href.startsWith('/') || href.startsWith('//')) return false;
  const percorso = href.split(/[?#]/)[0] ?? '';
  return !/^\/(api|foto|quiz)(\/|$)/.test(percorso) && !/\.[a-z0-9]+$/i.test(percorso);
}

/** Una pagina del sito intera: intestazione in cima a tutta larghezza, poi il contenuto. */
export function VistaPagina({ blocchi, fascia, coda }: { blocchi: Blocco[]; fascia?: ReactNode; coda?: ReactNode }) {
  const navigate = useNavigate();
  const { hash, key } = useLocation();
  // indirizzi con #ancora ("Diventa socio" porta a /associazione#adesione): la sezione deve essere già in vista.
  // Il ritardo lascia passare lo scorrimento in cima che il layout fa a ogni cambio di pagina.
  useEffect(() => {
    if (!hash) return;
    const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' }), 60);
    return () => clearTimeout(t);
  }, [hash, key]);
  const testa = blocchi[0]?.tipo === 'intestazione' ? blocchi[0] : null;
  const resto = testa ? blocchi.slice(1) : blocchi;
  const salta = usciteInCima(blocchi);
  // i link scritti nei testi ([parole](/pagina)) restano dentro l'app invece di ricaricare il sito; quelli verso
  // API, foto, file e quiz (per esempio "Compila con Google" del modulo di adesione) caricano l'indirizzo dal server
  const clic = (e: MouseEvent) => {
    const a = (e.target as Element).closest('a');
    const href = a?.getAttribute('href') ?? '';
    if (!a || e.defaultPrevented || a.target || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
    if (href.startsWith('#')) {
      e.preventDefault();
      document.getElementById(href.slice(1))?.scrollIntoView({ behavior: 'smooth' });
    } else if (paginaDellApp(href)) {
      e.preventDefault();
      void navigate(href);
    }
  };
  return (
    <div className="pagina-sito" onClick={clic}>
      {fascia}
      {testa && <BloccoSito b={testa} salta={salta} />}
      {/* la pagina con il modulo di adesione non ripete in fondo la fascia "Diventa socio" */}
      <Principale classe={blocchi.some((b) => b.tipo === 'adesione') ? 'pag-associazione' : undefined}>
        {gruppi(resto).map((g) =>
          g.uscita ? (
            <div key={g.inizio} className="sezione blocchi blocchi-sito">
              <Blocchi blocchi={g.blocchi} evento={{}} sito />
            </div>
          ) : (
            <BloccoSito key={g.inizio} b={g.blocchi[0] as Blocco} salta={salta} />
          ),
        )}
        {coda}
      </Principale>
    </div>
  );
}

/**
 * Invito a donare in fondo alla pagina Associazione, solo con l'interruttore "donazioni" acceso (change
 * sostienici-donazioni). Sta nel codice e non nei blocchi, così non porta mai a una pagina spenta.
 */
export function InvitoDonazioni() {
  if (!useFunzione('donazioni')) return null;
  return (
    <Invito
      b={{
        tipo: 'invito',
        titolo: 'Sostieni l’associazione',
        testo:
          'Siamo una piccola realtà e anche pochi euro fanno la differenza. Con il bonifico la donazione si scarica dalle tasse.',
        pulsante: 'Come donare',
        url: '/sostienici',
      }}
    />
  );
}

/** Pagina di base del sito: in attesa della versione pubblicata mostra il contenuto di partenza (già nel bundle). */
export function PaginaSito({ slug, coda }: { slug: PaginaBase; coda?: ReactNode }) {
  const iniziale = useMemo(() => ({ slug, titolo: TITOLI_BASE[slug], blocchi: blocchiPredefiniti(slug) }), [slug]);
  const q = usePaginaSito(slug, iniziale);
  useTitolo(slug === 'home' ? TITOLO_HOME : titoloPagina((q.data ?? iniziale).titolo));
  return <VistaPagina blocchi={(q.data ?? iniziale).blocchi} coda={coda} />;
}

/** Pagina nuova creata dal direttivo, su /<indirizzo>: visibile solo dopo la prima pubblicazione. */
export function PaginaNuova() {
  const { indirizzo = '' } = useParams();
  const valido = /^[a-z0-9-]{2,40}$/.test(indirizzo);
  const q = useQuery({
    queryKey: ['pagina-sito', indirizzo],
    queryFn: () => api<PaginaSitoDati>(`/api/pagine/${indirizzo}`),
    retry: false,
    enabled: valido,
  });
  useTitolo(q.data ? titoloPagina(q.data.titolo) : null);
  // solo un 404 è "Pagina non trovata"; senza rete o con un errore del server lo si dice
  if (!valido || (q.isError && q.error instanceof ErroreApi && q.error.stato === 404)) return <NonTrovata />;
  if (q.isError)
    return (
      <Principale>
        <Messaggio
          testo={
            q.error instanceof ErroreApi && q.error.offline
              ? 'Questa pagina non è disponibile senza connessione. Riprova quando torni online.'
              : 'Non è stato possibile caricare la pagina. Riprova tra poco.'
          }
        />
      </Principale>
    );
  if (!q.data)
    return (
      <Principale>
        <Segnaposto forma="testo" />
      </Principale>
    );
  return <VistaPagina blocchi={q.data.blocchi} />;
}

export function NonTrovata() {
  useTitolo(titoloPagina('Pagina non trovata'));
  return (
    <Principale>
      {/* più calda di un errore secco: dove si può andare da qui (change pagine-pubbliche-rifinite) */}
      <div className="card pagina-persa">
        <p className="pagina-persa-occhiello">Qui il sentiero finisce</p>
        <h2>Pagina non trovata</h2>
        <p>
          L&apos;indirizzo non porta a nessuna pagina: forse è cambiato, oppure c&apos;è un errore di battitura. Da qui
          puoi tornare su un sentiero segnato.
        </p>
        <p className="pagina-persa-azioni">
          <Link className="btn" to="/eventi">
            Vedi i prossimi eventi
          </Link>
          <Link className="btn sec" to="/">
            Torna alla home
          </Link>
        </p>
      </div>
    </Principale>
  );
}
