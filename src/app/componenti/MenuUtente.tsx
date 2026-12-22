import { avvisa } from './Avvisi';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { useMe } from './Google';
import { useUscita } from './esci';
import { AvatarSocio, iniziali } from './AvatarSocio';
import { Icona } from './Icona';
import { BolloQuota } from './BolloQuota';
import { NOME_TEMA, scegliTema, temaScelto, temaSuccessivo } from '../tema';
import { SCELTE, cambiaScelta, useScelta, type Scelta } from '../aspetto';
import { CON_POPOVER, useMenuSopra } from './menuSopra';

/** Scelta sì/no dell'aspetto del sito (change tema-stagionale): resta sul dispositivo. */
function VoceAspetto({ chiave, nome }: { chiave: Scelta; nome: string }) {
  const acceso = useScelta(chiave);
  return (
    <button aria-pressed={acceso} type="button" onClick={() => cambiaScelta(chiave, !acceso)}>
      {nome}: {acceso ? 'sì' : 'no'}
    </button>
  );
}

// Pulsante tondo stile immagine di profilo in fondo a destra della barra (change menu-utente):
// avatar o iniziali del socio se ha fatto l'accesso (change area-socio-arricchita), sagoma di una persona altrimenti.

/** Esci dal menu: chiude la sessione, pulisce il dispositivo e porta all'ingresso dell'area soci. */
export function useEsci() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const uscita = useUscita();
  return async () => {
    const esito = await uscita();
    if (esito === 'no') return;
    if (esito === 'sospesa')
      avvisa(
        'Sei uscito da questo dispositivo. L’accesso non si è ancora chiuso anche sul sito: lo chiudiamo appena torna la rete, o la prossima volta che apri il sito da qui.',
      );
    qc.clear();
    void navigate('/area');
  };
}

export function MenuUtente() {
  const me = useMe();
  const esci = useEsci();
  const [aperto, setAperto] = useState(false);
  const [tema, setTema] = useState(temaScelto);
  const box = useRef<HTMLDivElement>(null);
  const pulsante = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const idMenu = useId();
  const { pathname } = useLocation();
  const io = me.data?.utente ?? null;
  useMenuSopra(menu, pulsante, aperto, setAperto);

  useEffect(() => setAperto(false), [pathname]);

  // senza `popover` (iPhone prima di iOS 18.3) il menu si chiude a mano toccando fuori o con Esc
  useEffect(() => {
    if (CON_POPOVER || !aperto) return;
    const fuori = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setAperto(false);
    };
    const tasto = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAperto(false);
        pulsante.current?.focus();
      }
    };
    addEventListener('pointerdown', fuori);
    addEventListener('keydown', tasto);
    return () => {
      removeEventListener('pointerdown', fuori);
      removeEventListener('keydown', tasto);
    };
  }, [aperto]);

  return (
    <div className="utente" ref={box}>
      <button
        ref={pulsante}
        type="button"
        className={'avatar' + (io ? ' entrato' : '') + (io?.avatar ? ' disegnato' : '')}
        aria-label={io ? `Account di ${io.nome} ${io.cognome}` : 'Accedi'}
        aria-expanded={aperto}
        // con `popover` apre e chiude il browser, e il pulsante resta fuori dalla chiusura col tocco esterno
        popoverTarget={CON_POPOVER ? idMenu : undefined}
        onClick={CON_POPOVER ? undefined : () => setAperto((x) => !x)}
      >
        {io?.avatar ? (
          <AvatarSocio nome={io.nome} cognome={io.cognome} avatar={io.avatar} dimensione={34} />
        ) : io ? (
          // le iniziali sono solo grafica: il nome per i lettori di schermo è nell'aria-label
          <span aria-hidden="true">{iniziali(io.nome, io.cognome)}</span>
        ) : (
          <Icona nome="persona" />
        )}
      </button>
      {(CON_POPOVER || aperto) && (
        <div className="menu-utente" id={idMenu} ref={menu} popover={CON_POPOVER ? 'auto' : undefined}>
          {io ? (
            <>
              <div className="chi">
                <b>
                  {io.nome} {io.cognome}
                </b>
                <span className="meta">{io.email}</span>
                <BolloQuota io={io} />
              </div>
              <Link to="/area/profilo">Profilo</Link>
              <button type="button" onClick={() => void esci()}>
                Esci
              </button>
            </>
          ) : (
            <>
              <p className="meta chi">Non hai fatto l&apos;accesso.</p>
              <Link to="/area">Accedi</Link>
            </>
          )}
          {/* tema chiaro, scuro o automatico (change strumenti-direttivo) */}
          <button
            type="button"
            aria-label={`Tema ${NOME_TEMA[tema].toLowerCase()}: cambia tema`}
            onClick={() => {
              const t = temaSuccessivo(tema);
              scegliTema(t);
              setTema(t);
            }}
          >
            Tema: {NOME_TEMA[tema]}
          </button>
          {SCELTE.map((x) => (
            <VoceAspetto key={x.chiave} chiave={x.chiave} nome={x.nome} />
          ))}
        </div>
      )}
    </div>
  );
}
