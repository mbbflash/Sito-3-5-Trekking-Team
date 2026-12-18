import { avvisa } from './Avvisi';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '../api';
import { dimenticaSocio } from '../pwa/area-offline';
import { useMe } from './Google';
import { useConferma } from './Conferma';
import { CHIAVE_NOVITA } from './Campanella';
import { dimenticaNuovaUscita } from '../pagine/area/bozza-locale';
import { AvatarSocio, iniziali } from './AvatarSocio';
import { Icona } from './Icona';
import { BolloQuota } from './BolloQuota';
import { NOME_TEMA, scegliTema, temaScelto, temaSuccessivo } from '../tema';
import { SCELTE, cambiaScelta, useScelta, type Scelta } from '../aspetto';

/** Scelta sì/no dell'aspetto del sito (change tema-stagionale): resta sul dispositivo. */
function VoceAspetto({ chiave, nome }: { chiave: Scelta; nome: string }) {
  const acceso = useScelta(chiave);
  return (
    <button role="menuitemcheckbox" aria-checked={acceso} type="button" onClick={() => cambiaScelta(chiave, !acceso)}>
      {nome}: {acceso ? 'sì' : 'no'}
    </button>
  );
}

// Pulsante tondo stile immagine di profilo in fondo a destra della barra (change menu-utente):
// avatar o iniziali del socio se ha fatto l'accesso (change area-socio-arricchita), sagoma di una persona altrimenti.

// "Esci" senza rete: l'accesso sul server si chiude appena torna la connessione, finché la pagina resta aperta
let uscitaSospesa: (() => void) | null = null;

/** Un nuovo accesso dalla stessa pagina annulla la chiusura rimasta in sospeso, che altrimenti lo chiuderebbe. */
export function annullaUscitaSospesa(): void {
  if (uscitaSospesa) removeEventListener('online', uscitaSospesa);
  uscitaSospesa = null;
}

/** Esci: chiude la sessione e cancella dal dispositivo i dati salvati del socio, anche senza rete. */
export function useEsci() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const chiedi = useConferma();
  return async () => {
    // modifiche fatte senza rete ancora da inviare (change uscita-senza-rete): con la rete partono adesso, altrimenti
    // si chiede conferma, perché uscire le cancella insieme agli altri dati del dispositivo
    const coda = await import('../pwa/coda');
    if (navigator.onLine) await coda.invia().catch(() => undefined);
    const restano = (await coda.azioni()).filter((a) => !a.errore).length;
    if (
      restano &&
      !(await chiedi({
        titolo: 'Uscire senza inviare le modifiche?',
        testo:
          restano === 1
            ? 'C’è 1 modifica fatta senza rete che non è ancora partita: se esci adesso si perde.'
            : `Ci sono ${restano} modifiche fatte senza rete che non sono ancora partite: se esci adesso si perdono.`,
        conferma: 'Esci lo stesso',
        pericolo: true,
        spunta: false,
      }))
    )
      return;
    const chiusa = await api('/api/logout', { method: 'POST' }).then(
      () => true,
      () => false,
    );
    if (!chiusa) {
      annullaUscitaSospesa();
      const riprova = () => {
        annullaUscitaSospesa();
        void api('/api/logout', { method: 'POST' }).catch(() => undefined);
      };
      uscitaSospesa = riprova;
      addEventListener('online', riprova);
      avvisa(
        'Sei uscito da questo dispositivo. Senza connessione l’accesso non si è chiuso anche sul sito: lo chiudiamo appena torna la rete, se tieni aperta questa pagina, altrimenti premi di nuovo Esci quando sei online.',
      );
    }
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
                <BolloQuota io={io} />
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
          {SCELTE.map((x) => (
            <VoceAspetto key={x.chiave} chiave={x.chiave} nome={x.nome} />
          ))}
        </div>
      )}
    </div>
  );
}
