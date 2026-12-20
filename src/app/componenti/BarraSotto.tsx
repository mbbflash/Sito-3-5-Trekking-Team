import { useEffect, useId, useRef, useState, type MouseEvent } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { Icona } from './Icona';
import { CON_POPOVER } from './menuSopra';

/** Voce del pannello "Altro": link interno o esterno (il Quiz sta su un altro indirizzo). */
export interface VoceAltro {
  a: string;
  testo: string;
  icona: string;
  esterno?: boolean;
}

interface Props {
  voci: VoceAltro[];
  /** "Diventa socio" solo per chi non ha fatto l'accesso */
  diventaSocio: boolean;
  /** "Installa l'app" quando il dispositivo lo permette */
  installa: (() => void) | null;
}

const PRINCIPALI: [string, string, string][] = [
  ['/', 'Home', 'casa'],
  ['/eventi', 'Eventi', 'calendario'],
  ['/area', 'Area soci', 'zaino'],
  ['/associazione', 'Associazione', 'persone'],
];

/**
 * Menu da telefono (change menu-telefono, spec sito-pubblico "Menu da telefono"): barra fissa in basso con le pagine
 * principali e "Altro", un pannello a elenco con le altre. Il CSS la mostra solo sotto i 760 px, al posto del ☰.
 * "Altro" è navigazione, non una finestra (guide web moderne `navbar` e `dialog` regola 3): un popover di link che il
 * browser chiude toccando fuori, con Esc o il gesto indietro, rimettendo il focus sul pulsante. Senza `popover`
 * (iPhone prima di iOS 18.3) il pannello si disegna solo da aperto e si chiude a mano, come i menu a tendina.
 */
export function BarraSotto({ voci, diventaSocio, installa }: Props) {
  const [aperto, setAperto] = useState(false);
  const pannello = useRef<HTMLDivElement>(null);
  const pulsante = useRef<HTMLButtonElement>(null);
  const id = useId();
  const { pathname } = useLocation();
  // "Altro" si accende quando la pagina aperta è una delle sue
  const suAltro = voci.some((v) => !v.esterno && (pathname === v.a || pathname.startsWith(v.a + '/')));

  // cambiando pagina il pannello si chiude
  useEffect(() => {
    setAperto(false);
    const p = pannello.current;
    if (CON_POPOVER && p?.matches(':popover-open')) p.hidePopover();
  }, [pathname]);

  // con `popover` lo stato segue il browser (serve solo per l'aspetto della voce)
  useEffect(() => {
    const p = pannello.current;
    if (!CON_POPOVER || !p) return;
    const cambia = (e: Event) => setAperto((e as ToggleEvent).newState === 'open');
    p.addEventListener('toggle', cambia);
    return () => p.removeEventListener('toggle', cambia);
  }, []);

  // senza `popover` Esc chiude e rimette il focus sul pulsante
  useEffect(() => {
    if (CON_POPOVER || !aperto) return;
    const tasto = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setAperto(false);
      pulsante.current?.focus();
    };
    addEventListener('keydown', tasto);
    return () => removeEventListener('keydown', tasto);
  }, [aperto]);

  const chiudi = () => {
    if (CON_POPOVER) pannello.current?.hidePopover();
    else setAperto(false);
  };
  const installaApp = (e: MouseEvent) => {
    e.preventDefault();
    chiudi();
    installa?.();
  };

  return (
    <nav className="barra-sotto" aria-label="Menu">
      <ul>
        {PRINCIPALI.map(([a, testo, icona]) => (
          <li key={a}>
            <NavLink to={a} end={a === '/'}>
              <span className="segno">
                <Icona nome={icona} />
              </span>
              {testo}
            </NavLink>
          </li>
        ))}
        <li>
          <button
            ref={pulsante}
            type="button"
            className={suAltro || aperto ? 'acceso' : undefined}
            aria-controls={id}
            aria-expanded={CON_POPOVER ? undefined : aperto}
            popoverTarget={CON_POPOVER ? id : undefined}
            onClick={CON_POPOVER ? undefined : () => setAperto((x) => !x)}
          >
            <span className="segno">
              <Icona nome="altro" />
            </span>
            Altro
          </button>
          {!CON_POPOVER && aperto && <div className="velo-altro" onClick={() => setAperto(false)} />}
          {(CON_POPOVER || aperto) && (
            <div
              ref={pannello}
              id={id}
              className="pannello-altro"
              popover={CON_POPOVER ? 'auto' : undefined}
              aria-label="Altre pagine"
            >
              <div className="pannello-testa">
                <b>Altro</b>
                <button type="button" className="chiudi" aria-label="Chiudi" onClick={chiudi}>
                  <Icona nome="chiudi" />
                </button>
              </div>
              <ul>
                {voci.map((v) => (
                  <li key={v.a}>
                    {v.esterno ? (
                      <a href={v.a}>
                        <Icona nome={v.icona} />
                        <span>{v.testo}</span>
                        <Icona nome="avanti" />
                      </a>
                    ) : (
                      <NavLink to={v.a} onClick={chiudi}>
                        <Icona nome={v.icona} />
                        <span>{v.testo}</span>
                        <Icona nome="avanti" />
                      </NavLink>
                    )}
                  </li>
                ))}
              </ul>
              {(diventaSocio || installa) && (
                <div className="pannello-azioni">
                  {diventaSocio && (
                    <Link className="btn" to="/associazione#adesione" onClick={chiudi}>
                      Diventa socio
                    </Link>
                  )}
                  {installa && (
                    <a className="btn sec" href="#installa" onClick={installaApp}>
                      <Icona nome="salvata" />
                      Installa l&apos;app
                    </a>
                  )}
                </div>
              )}
            </div>
          )}
        </li>
      </ul>
    </nav>
  );
}
