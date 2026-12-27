import { img } from '../img';
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigationType } from 'react-router';
import { suDatiSalvati } from '../api';
import { aggiorna, suNuovaVersione } from '../pwa/registra';
import { MESI } from '../date';
import { VERSIONE_SITO } from '../../shared/versione';
import { useFunzione, useImpostazioni, useMenu } from '../query';
import { MenuUtente } from './MenuUtente';
import { useMe } from './Google';
import { inApp } from '../transizioni';
import { BarraSotto, type VoceAltro } from './BarraSotto';

const VOCI: [string, string][] = [
  ['/eventi', 'Eventi'],
  ['/associazione', 'Associazione'],
  ['/convenzioni', 'Convenzioni'],
  ['/faq', 'FAQ'],
  ['/contatti', 'Contatti'],
];

interface EventoInstallazione extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<unknown>;
}

/** Link "Vai al contenuto": porta focus e vista al contenuto principale, saltando il menu. */
function vaiAlContenuto(e: MouseEvent<HTMLAnchorElement>) {
  e.preventDefault();
  const principale = document.getElementById('app');
  principale?.focus({ preventScroll: true });
  principale?.scrollIntoView();
}

export function Layout() {
  const [pieno, setPieno] = useState(false);
  const [installa, setInstalla] = useState<EventoInstallazione | null>(null);
  const [offline, setOffline] = useState<string | null | undefined>(undefined);
  const [nuovaVersione, setNuovaVersione] = useState(false);
  const { pathname, hash } = useLocation();
  const tipoNavigazione = useNavigationType();
  const impostazioni = useImpostazioni().data;
  const guidaAccesa = useFunzione('guida_prima_uscita');
  const donazioniAccese = useFunzione('donazioni');
  const menu = useMenu().data;
  // chi è entrato è già socio o del direttivo: niente invito a diventare socio (la quota da rinnovare la
  // ricordano area soci e menu del profilo; change iscrizioni-rifiniture)
  const inRegola = !!useMe().data?.utente;

  // dopo un cambio di pagina il focus va al contenuto, così tastiera e lettori di schermo ripartono da lì
  // (change anteprima-link-e-ricerca); non alla prima apertura, né quando l'indirizzo punta a un riquadro (#adesione)
  const paginaPrima = useRef(pathname);
  // avviso della rete lenta: vale per la pagina che ha usato la copia, sulla prossima si riprova
  useEffect(() => {
    if (navigator.onLine) setOffline(undefined);
  }, [pathname]);
  // in cima a ogni pagina nuova, ma non con Indietro/Avanti (il browser rimette la posizione) né verso un'ancora
  // (#rinnovo). Prima degli effetti delle pagine, così uno scorrimento verso un'uscita non viene annullato.
  useLayoutEffect(() => {
    if (!hash && tipoNavigazione !== 'POP') window.scrollTo(0, 0);
  }, [pathname]);
  useEffect(() => {
    if (paginaPrima.current === pathname) return;
    paginaPrima.current = pathname;
    // nell'anteprima con dati finti tutto l'indirizzo sta dopo "#/" (router a hash)
    const h = window.location.hash;
    if (h && !h.startsWith('#/')) return;
    document.getElementById('app')?.focus({ preventScroll: true });
  }, [pathname]);

  // "/" porta nella casella di ricerca della pagina aperta, se c'è (change strumenti-direttivo); Esc chiude le
  // finestre, già gestito da Modale e dal menu utente
  useEffect(() => {
    const tasto = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      const cerca = [...document.querySelectorAll<HTMLInputElement>('[data-cerca]')].find((x) => x.offsetParent);
      if (!cerca) return;
      e.preventDefault();
      cerca.focus();
    };
    addEventListener('keydown', tasto);
    return () => removeEventListener('keydown', tasto);
  }, []);

  useEffect(() => {
    const scorri = () => setPieno(window.scrollY > 30);
    const prima = (e: Event) => {
      e.preventDefault();
      if (!inApp()) setInstalla(e as EventoInstallazione);
    };
    const fatto = () => setInstalla(null);
    const online = () => setOffline(undefined);
    addEventListener('scroll', scorri, { passive: true });
    addEventListener('beforeinstallprompt', prima);
    addEventListener('appinstalled', fatto);
    addEventListener('online', online);
    const via = suDatiSalvati((q) => setOffline(q));
    const viaVersione = suNuovaVersione(setNuovaVersione);
    return () => {
      removeEventListener('scroll', scorri);
      removeEventListener('beforeinstallprompt', prima);
      removeEventListener('appinstalled', fatto);
      removeEventListener('online', online);
      via();
      viaVersione();
    };
  }, []);

  const installaApp = async () => {
    if (!installa) return;
    await installa.prompt();
    await installa.userChoice.catch(() => undefined);
    setInstalla(null);
  };

  // pannello "Altro" della barra da telefono: le stesse pagine del menu in alto che non stanno nella barra
  // (change menu-telefono)
  const vociAltro: VoceAltro[] = [
    { a: '/convenzioni', testo: 'Convenzioni', icona: 'stella' },
    { a: '/faq', testo: 'FAQ', icona: 'info' },
    ...(impostazioni?.quizPulsante
      ? [{ a: impostazioni.quizIndirizzo, testo: 'Quiz', icona: 'idea', esterno: true }]
      : []),
    { a: '/contatti', testo: 'Contatti', icona: 'posta' },
    ...(menu ?? []).map((p) => ({ a: '/' + p.slug, testo: p.titolo, icona: 'documento' })),
  ];

  return (
    <>
      {/* il clic è gestito qui: "#app" nell'indirizzo romperebbe l'anteprima, che usa il router a hash */}
      <a className="salta-contenuto" href="#app" onClick={vaiAlContenuto}>
        Vai al contenuto
      </a>
      <header className={pieno ? 'pieno' : ''}>
        <div className="barra">
          <Link className="logo" to="/" aria-label="Tre Quinti Trekking, pagina iniziale">
            <img src={img('marchio-bianco.png')} alt="" />
            <span>Tre Quinti Trekking</span>
          </Link>
          {/* menu da computer; da telefono lo sostituisce la barra in basso (change menu-telefono) */}
          <nav id="menu" aria-label="Menu">
            {VOCI.map(([a, t]) => [
              // voce "Quiz" prima di Contatti, solo se il direttivo l'ha accesa (change quiz-annuale)
              a === '/contatti' && impostazioni?.quizPulsante ? (
                <a key="quiz" href={impostazioni.quizIndirizzo}>
                  Quiz
                </a>
              ) : null,
              <NavLink key={a} to={a} className={({ isActive }) => (isActive ? 'attivo' : '')}>
                {t}
              </NavLink>,
            ])}
            {/* pagine nuove create dal direttivo, dopo le voci fisse (change pagine-modificabili) */}
            {(menu ?? []).map((p) => (
              <NavLink key={p.slug} to={'/' + p.slug} className={({ isActive }) => (isActive ? 'attivo' : '')}>
                {p.titolo}
              </NavLink>
            ))}
            {installa && (
              <a href="#installa" onClick={(e) => (e.preventDefault(), void installaApp())}>
                Installa l&apos;app
              </a>
            )}
            {!inRegola && (
              <Link to="/associazione#adesione" className="cta-nav">
                Diventa socio
              </Link>
            )}
            {/* Area soci in fondo a destra, accanto al pulsante profilo (change menu-utente) */}
            <NavLink to="/area" className={({ isActive }) => (isActive ? 'attivo' : '')}>
              Area soci
            </NavLink>
          </nav>
          <MenuUtente />
        </div>
      </header>

      <Outlet />

      <section className="banda-socio" hidden={inRegola}>
        <img className="filigrana" src={img('marchio-bianco.png')} alt="" />
        <div className="dentro">
          <div>
            <h2>Cammina con noi tutto l&apos;anno</h2>
            <p>
              La tessera costa 15 € e comprende l&apos;assicurazione: con quella partecipi a tutte le escursioni,
              gratis.
            </p>
            {/* change guida-prima-uscita */}
            {guidaAccesa && (
              <p className="banda-guida">
                Prima volta con noi? Leggi <Link to="/prima-uscita">la guida per la tua prima uscita</Link>.
              </p>
            )}
          </div>
          <Link className="btn" to="/associazione#adesione">
            Diventa socio
          </Link>
        </div>
      </section>
      <footer>
        <div className="dati">
          <div>
            <img className="logo-piede" src={img('marchio-bianco.png')} alt="" />
            <b>Tre Quinti Trekking APS</b>
            <br />
            55100 Lucca
            <br />
            C.F. 92073950468
            <br />
            <Link to="/privacy">Privacy</Link> · <Link to="/statuto">Statuto</Link>
            {/* change sostienici-donazioni */}
            {donazioniAccese && (
              <>
                {' · '}
                <Link to="/sostienici">Sostienici</Link>
              </>
            )}
            <br />
            <span className="versione">{VERSIONE}</span>
          </div>
          <div>
            <a href="mailto:trequintitrekking@gmail.com">trequintitrekking@gmail.com</a>
            <br />
            <a href="tel:+393336717844">+39 333 671 7844</a>
          </div>
          <div>
            <a href="https://www.instagram.com/trequintitrek/" target="_blank" rel="noopener">
              Instagram
            </a>
            <br />
            <a href="https://www.facebook.com/trequintitrek/" target="_blank" rel="noopener">
              Facebook
            </a>
            <br />
            <a href="https://t.me/trequintitrek" target="_blank" rel="noopener">
              Telegram
            </a>
          </div>
        </div>
      </footer>
      <BarraSotto voci={vociAltro} diventaSocio={!inRegola} installa={installa ? () => void installaApp() : null} />
      <div id="avvisiApp" aria-live="polite">
        {nuovaVersione && (
          <div className="avviso-app">
            <span>Nuova versione disponibile.</span>
            <button className="btn" type="button" onClick={aggiorna}>
              Aggiorna
            </button>
          </div>
        )}
        {offline !== undefined && <div className="avviso-app offline">{testoOffline(offline)}</div>}
      </div>
    </>
  );
}

// nell'anteprima con dati di esempio la versione non è quella pubblicata
const VERSIONE = import.meta.env.MODE === 'anteprima' ? 'Versione di anteprima' : VERSIONE_SITO;

function testoOffline(quando: string | null): string {
  const d = quando ? new Date(quando) : null;
  const q =
    d && !isNaN(d.getTime())
      ? ` del ${d.getDate()} ${MESI[d.getMonth()]} alle ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
      : '';
  // con il segnale debole il telefono non risulta offline (change senza-rete-affidabile)
  return `${navigator.onLine ? 'La rete non risponde.' : 'Sei offline.'} Stai vedendo i dati salvati${q}, potrebbero non essere aggiornati.`;
}
