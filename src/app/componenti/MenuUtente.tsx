import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '../api';
import { dimenticaSocio } from '../pwa/area-offline';
import { useMe } from './Google';
import { CHIAVE_NOVITA } from './Campanella';
import { dimenticaNuovaUscita } from '../pagine/area/bozza-locale';
import { AvatarSocio, iniziali } from './AvatarSocio';
import { Icona } from './Icona';
import { NOME_TEMA, scegliTema, temaScelto, temaSuccessivo } from '../tema';

// Pulsante tondo stile immagine di profilo in fondo a destra della barra (change menu-utente):
// avatar o iniziali del socio se ha fatto l'accesso (change area-socio-arricchita), sagoma di una persona altrimenti.

/** Esci: chiude la sessione e cancella dal dispositivo i dati salvati del socio, anche senza rete. */
export function useEsci() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  return async () => {
    await api('/api/logout', { method: 'POST' }).catch(() => undefined);
    await dimenticaSocio();
    try {
      localStorage.removeItem(CHIAVE_NOVITA);
    } catch {
      // niente da cancellare
    }
    dimenticaNuovaUscita();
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
  const { pathname } = useLocation();
  const io = me.data?.utente ?? null;

  useEffect(() => setAperto(false), [pathname]);

  useEffect(() => {
    if (!aperto) return;
    const fuori = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setAperto(false);
    };
    const tasto = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAperto(false);
        box.current?.querySelector('button')?.focus();
      }
    };
    addEventListener('pointerdown', fuori);
    addEventListener('keydown', tasto);
    return () => {
      removeEventListener('pointerdown', fuori);
      removeEventListener('keydown', tasto);
    };
  }, [aperto]);

  const anno = new Date().getFullYear();
  return (
    <div className="utente" ref={box}>
      <button
        type="button"
        className={'avatar' + (io ? ' entrato' : '') + (io?.avatar ? ' disegnato' : '')}
        aria-label={io ? `Account di ${io.nome} ${io.cognome}` : 'Accedi'}
        aria-haspopup="menu"
        aria-expanded={aperto}
        onClick={() => setAperto((x) => !x)}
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
      {aperto && (
        <div className="menu-utente" role="menu">
          {io ? (
            <>
              <div className="chi">
                <b>
                  {io.nome} {io.cognome}
                </b>
                <span className="meta">{io.email}</span>
                {(io.quota_anno ?? 0) >= anno ? (
                  <span className="tag">quota {anno} ✓</span>
                ) : (
                  <span className="tag terra">quota {anno} da rinnovare</span>
                )}
              </div>
              <Link role="menuitem" to="/area/profilo">
                Profilo
              </Link>
              <button role="menuitem" type="button" onClick={() => void esci()}>
                Esci
              </button>
            </>
          ) : (
            <>
              <p className="meta chi">Non hai fatto l&apos;accesso.</p>
              <Link role="menuitem" to="/area">
                Accedi
              </Link>
            </>
          )}
          {/* tema chiaro, scuro o automatico (change strumenti-direttivo) */}
          <button
            role="menuitem"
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
        </div>
      )}
    </div>
  );
}
