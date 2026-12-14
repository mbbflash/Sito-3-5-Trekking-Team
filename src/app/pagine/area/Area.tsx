import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation, useOutletContext } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MESSAGGI_ACCESSO, paginaDopoAccesso, PulsanteGoogle, useEsitoAccesso, useMe } from '../../componenti/Google';
import type { Utente } from '../../../shared/tipi';
import { api, ErroreApi } from '../../api';
import { AvatarSocio } from '../../componenti/AvatarSocio';
import { Campanella } from '../../componenti/Campanella';
import { Icona } from '../../componenti/Icona';
import { Messaggio, Principale } from '../../componenti/Pagina';
import { useInLinea } from '../../pwa/rete';

// Area soci (change migrazione-stack, fase 2), come pagArea del sito storico.
// Ogni scheda ha il suo indirizzo (/area/uscite, ...) invece di una variabile in memoria.

export const useIo = () => useOutletContext<Utente>();

const valori = (f: HTMLFormElement) => Object.fromEntries(new FormData(f)) as Record<string, string>;
const messaggioDi = (e: unknown) => (e instanceof ErroreApi ? e.message : 'Errore di rete');

function Riquadro({ children, largo = 420 }: { children: ReactNode; largo?: number }) {
  return (
    <div className="card" style={{ maxWidth: largo, margin: '2rem auto' }}>
      {children}
    </div>
  );
}

const SOCI: [string, string][] = [
  ['/area', 'Bacheca'],
  ['/area/uscite', 'Uscite'],
  ['/area/mie', 'Le mie uscite'],
];
// Menu del direttivo a due livelli (change menu-direttivo): gruppi in alto, voci del gruppo sotto.
// Gli indirizzi restano quelli di prima; il gruppo porta alla sua prima voce.
const DIRETTIVO: { nome: string; voci: [string, string][] }[] = [
  {
    nome: 'Uscite',
    voci: [
      ['/area/direttivo/uscite', 'Uscite e pagine'],
      ['/area/direttivo/prossima-uscita', 'Prossima uscita'],
    ],
  },
  {
    nome: 'Soci',
    voci: [
      ['/area/direttivo', 'Richieste'],
      ['/area/direttivo/soci', 'Soci'],
      ['/area/direttivo/foglio-soci', 'Foglio soci'],
    ],
  },
  {
    nome: 'Sito',
    voci: [
      ['/area/direttivo/pagine', 'Pagine del sito'],
      ['/area/direttivo/contenuti', 'Bacheca e documenti'],
    ],
  },
  {
    nome: 'Gestione',
    voci: [
      ['/area/direttivo/statistiche', 'Statistiche'],
      ['/area/direttivo/registro', 'Registro'],
      ['/area/direttivo/consumi', 'Consumi'],
    ],
  },
];

/** Richieste di iscrizione nuove e proposte in attesa, dalle stesse query delle pagine (cache condivisa). */
function useInAttesa(attivo: boolean): number {
  const r = useQuery({
    queryKey: ['admin', 'richieste'],
    queryFn: () => api<{ stato: string }[]>('/api/admin/richieste'),
    enabled: attivo,
  });
  const p = useQuery({
    queryKey: ['admin', 'proposte'],
    queryFn: () => api<unknown[]>('/api/admin/proposte'),
    enabled: attivo,
  });
  return (r.data?.filter((x) => x.stato === 'nuova').length ?? 0) + (p.data?.length ?? 0);
}

function Numerino({ n }: { n: number }) {
  if (!n) return null;
  return (
    <span className="numerino" aria-label={`${n} in attesa`}>
      {n}
    </span>
  );
}

export function Area() {
  const qc = useQueryClient();
  const me = useMe();
  const [esito] = useEsitoAccesso();
  const avviso = esito ? MESSAGGI_ACCESSO[esito] : undefined;
  const { pathname } = useLocation();
  const inAttesa = useInAttesa(me.data?.utente?.ruolo === 'direttivo' && pathname.startsWith('/area/direttivo'));
  // dopo l'accesso con Google, che torna sempre su /area, si riapre la pagina chiesta (per esempio un'iscrizione)
  const [dopo] = useState(() => (pathname === '/area' ? paginaDopoAccesso() : null));

  if (me.isPending)
    return (
      <Principale classe="area">
        <p className="meta">Caricamento…</p>
      </Principale>
    );
  if (me.isError)
    return (
      <Principale classe="area">
        <Riquadro largo={480}>
          <h2>Area soci</h2>
          {me.error instanceof ErroreApi && me.error.offline ? (
            <p>
              L&apos;area soci richiede la connessione a internet. Calendario e pagine delle uscite restano consultabili
              anche offline.
            </p>
          ) : (
            <Messaggio testo={me.error.message} />
          )}
          <Link className="btn sec" to="/uscite">
            Vai alle uscite
          </Link>
        </Riquadro>
      </Principale>
    );

  const io = me.data.utente;
  const aggiorna = () => qc.invalidateQueries({ queryKey: ['me'] });
  if (!io)
    return (
      <Principale classe="area">
        <Accesso fatto={aggiorna} google={me.data.google} avviso={avviso} />
      </Principale>
    );
  if (io.cambio_password)
    return (
      <Principale classe="area">
        <Riquadro largo={440}>
          <CambioPassword obbligatorio fatto={aggiorna} />
        </Riquadro>
      </Principale>
    );

  if (dopo && pathname === '/area') return <Navigate to={dopo} replace />;

  const dir = io.ruolo === 'direttivo';
  const inDirettivo = pathname.startsWith('/area/direttivo');
  if (inDirettivo && !dir) return <Navigate to="/area" replace />;
  const anno = new Date().getFullYear();

  // le schede nascoste (proponi, profilo) accendono la scheda a cui appartengono
  // anche nuova uscita, modifica dei dati ed editor della pagina appartengono a "Uscite e pagine"
  const attiva =
    pathname === '/area/proponi'
      ? '/area/uscite'
      : pathname.startsWith('/area/direttivo/uscite/')
        ? '/area/direttivo/uscite'
        : pathname;
  const gruppoDir = DIRETTIVO.find((g) => g.voci.some(([a]) => a === attiva)) ?? DIRETTIVO[1];
  const gruppo = inDirettivo ? (gruppoDir?.voci ?? []) : SOCI;

  return (
    <Principale classe="area">
      <div className="area-testa">
        <h1 className="area-saluto" style={{ margin: 0 }}>
          <AvatarSocio nome={io.nome} cognome={io.cognome} avatar={io.avatar} dimensione={44} />
          Ciao {io.nome}
        </h1>
        <div className="area-azioni">
          {dir && inDirettivo && <Campanella />}
          {(io.quota_anno ?? 0) >= anno ? (
            <span className="tag">quota {anno} ✓</span>
          ) : (
            <span className="tag terra">quota {anno} da rinnovare</span>
          )}
        </div>
      </div>
      {dir && (
        <div className="interruttore" role="tablist" aria-label="Sezione">
          <Link to="/area" role="tab" aria-selected={!inDirettivo} className={inDirettivo ? '' : 'on'}>
            Area soci
          </Link>
          <Link to="/area/direttivo" role="tab" aria-selected={inDirettivo} className={inDirettivo ? 'on' : ''}>
            <Icona nome="ingranaggio" /> Direttivo
          </Link>
        </div>
      )}
      {inDirettivo && (
        <nav className="interruttore gruppi-direttivo" aria-label="Gruppi del direttivo">
          {DIRETTIVO.map((g) => (
            <Link
              key={g.nome}
              to={g.voci[0]?.[0] ?? '/area/direttivo'}
              className={g === gruppoDir ? 'on' : ''}
              aria-current={g === gruppoDir ? 'true' : undefined}
            >
              {g.nome}
              {g.nome === 'Soci' && <Numerino n={inAttesa} />}
            </Link>
          ))}
        </nav>
      )}
      <div
        className="schede"
        style={{ marginTop: inDirettivo ? '.6rem' : '1rem' }}
        ref={(el) => {
          // nella fila che scorre di lato porta in vista la scheda attiva, senza muovere la pagina
          const a = el?.querySelector<HTMLElement>('a.attivo');
          if (el && a) el.scrollLeft = a.offsetLeft - (el.clientWidth - a.offsetWidth) / 2;
        }}
      >
        {gruppo.map(([a, n]) => (
          <NavLink key={a} to={a} end className={() => (attiva === a ? 'attivo' : '')}>
            {n}
            {inDirettivo && a === '/area/direttivo' && <Numerino n={inAttesa} />}
          </NavLink>
        ))}
      </div>
      {avviso && <Messaggio testo={avviso.testo} ok={!!avviso.ok} />}
      <div id="corpo">
        <Outlet context={io} />
      </div>
    </Principale>
  );
}

function Accesso({
  fatto,
  google,
  avviso,
}: {
  fatto: () => void;
  google: boolean;
  avviso?: { testo: string; ok?: boolean };
}) {
  const setup = useQuery({
    queryKey: ['setup'],
    queryFn: () => api<{ serve?: boolean }>('/api/setup').catch(() => ({ serve: false })),
  });
  const [msg, setMsg] = useState('');
  if (setup.isPending) return <p className="meta">Caricamento…</p>;
  if (setup.data?.serve) return <PrimoAvvio fatto={fatto} />;
  const entra = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    try {
      await api('/api/login', { method: 'POST', body: valori(ev.currentTarget) });
      fatto();
    } catch (e) {
      setMsg(messaggioDi(e));
    }
  };
  return (
    <Riquadro>
      <h2>Area soci</h2>
      {avviso && <Messaggio testo={avviso.testo} ok={!!avviso.ok} />}
      {google && (
        <>
          <PulsanteGoogle />
          <p className="oppure">oppure con email e password</p>
        </>
      )}
      {!google && <p className="meta">Usa le credenziali ricevute nell&apos;email di benvenuto.</p>}
      <form onSubmit={entra}>
        <label htmlFor="l-email">Email</label>
        <input id="l-email" name="email" type="email" required autoComplete="username" />
        <label htmlFor="l-pw">Password</label>
        <input id="l-pw" name="password" type="password" required autoComplete="current-password" />
        {msg && <Messaggio testo={msg} />}
        <button className="btn" style={{ marginTop: '1rem', width: '100%' }}>
          Entra
        </button>
      </form>
      <p className="meta" style={{ marginTop: '1rem' }}>
        Password dimenticata? Scrivi al direttivo: ti invierà una password temporanea.
      </p>
      <p className="meta">
        Non sei ancora socio? <Link to="/associazione">Richiedi l&apos;adesione</Link>.
      </p>
    </Riquadro>
  );
}

function PrimoAvvio({ fatto }: { fatto: () => void }) {
  const [msg, setMsg] = useState('');
  const crea = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const f = valori(ev.currentTarget);
    try {
      await api('/api/setup', { method: 'POST', body: f });
      await api('/api/login', { method: 'POST', body: f });
      fatto();
    } catch (e) {
      setMsg(messaggioDi(e));
    }
  };
  return (
    <Riquadro largo={480}>
      <h2>Primo avvio</h2>
      <p className="meta">
        Crea il primo account del direttivo. Questa schermata compare solo finché non esiste nessun utente.
      </p>
      <form onSubmit={crea}>
        <div className="riga">
          <div>
            <label htmlFor="s-nome">Nome</label>
            <input id="s-nome" name="nome" required />
          </div>
          <div>
            <label htmlFor="s-cognome">Cognome</label>
            <input id="s-cognome" name="cognome" required />
          </div>
        </div>
        <label htmlFor="s-email">Email</label>
        <input id="s-email" name="email" type="email" required />
        <label htmlFor="s-pw">Password (min. 10 caratteri)</label>
        <input id="s-pw" name="password" type="password" minLength={10} required />
        <label htmlFor="s-codice">Codice di configurazione</label>
        <input id="s-codice" name="codice" placeholder="quello impostato come SETUP_CODE" />
        {msg && <Messaggio testo={msg} />}
        <button className="btn" style={{ marginTop: '1rem' }}>
          Crea account
        </button>
      </form>
    </Riquadro>
  );
}

export function CambioPassword({
  obbligatorio,
  prima,
  fatto,
  livello = 2,
}: {
  obbligatorio?: boolean;
  /** livello del titolo: 3 dentro il profilo, dove sta tra le altre schede */
  livello?: 2 | 3;
  /** socio solo Google: imposta la prima password senza conoscerne una precedente */
  prima?: boolean;
  fatto?: () => void;
}) {
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const inLinea = useInLinea();
  const salva = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const form = ev.currentTarget;
    const f = valori(form);
    if (f.nuova !== f.ripeti) return setMsg({ testo: 'Le due password non coincidono.' });
    try {
      await api('/api/password', { method: 'POST', body: f });
      if (obbligatorio) fatto?.();
      else {
        form.reset();
        setMsg({
          testo: prima ? 'Password impostata: ora puoi entrare anche con email e password.' : 'Password aggiornata.',
          ok: true,
        });
        if (prima) fatto?.();
      }
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    }
  };
  const Titolo = livello === 3 ? 'h3' : 'h2';
  return (
    <>
      <Titolo>{obbligatorio ? 'Scegli la tua password' : prima ? 'Imposta una password' : 'Cambia password'}</Titolo>
      {obbligatorio && <p className="meta">Stai usando una password temporanea. Scegline una tua per continuare.</p>}
      {prima && (
        <p className="meta">
          Oggi entri solo con Google. Puoi aggiungere una password entro 10 minuti da un accesso con Google; se è
          passato più tempo esci e rientra con Google.
        </p>
      )}
      <form onSubmit={salva}>
        {!prima && (
          <>
            <label htmlFor="p-vecchia">Password attuale</label>
            <input id="p-vecchia" name="vecchia" type="password" required autoComplete="current-password" />
          </>
        )}
        <label htmlFor="p-nuova">Nuova password (min. 10 caratteri)</label>
        <input id="p-nuova" name="nuova" type="password" minLength={10} required autoComplete="new-password" />
        <label htmlFor="p-ripeti">Ripeti nuova password</label>
        <input id="p-ripeti" name="ripeti" type="password" required autoComplete="new-password" />
        {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
        {!inLinea && <p className="meta">Serve la connessione a internet per cambiare la password.</p>}
        <button className="btn" style={{ marginTop: '1rem' }} disabled={!inLinea}>
          Salva
        </button>
      </form>
    </>
  );
}
