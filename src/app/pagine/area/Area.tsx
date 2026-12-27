import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate, useOutletContext } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MESSAGGI_ACCESSO, paginaDopoAccesso, PulsanteGoogle, useEsitoAccesso, useMe } from '../../componenti/Google';
import type { Utente } from '../../../shared/tipi';
import { api, ErroreApi, messaggioDi } from '../../api';
import { AvatarSocio } from '../../componenti/AvatarSocio';
import { annullaUscitaSospesa } from '../../pwa/dispositivo';
import { BolloQuota } from '../../componenti/BolloQuota';
import { Campanella } from '../../componenti/Campanella';
import { Icona } from '../../componenti/Icona';
import { Messaggio, Principale } from '../../componenti/Pagina';
import { useInLinea } from '../../pwa/rete';
import { SceltaGoogle } from './SceltaGoogle';
import { StatoCoda } from './SenzaRete';
import { titoloPagina } from '../../../shared/titoli';
import { PASSWORD_MINIMA } from '../../../shared/accesso';
import { useTitolo } from '../../titolo';
import { useAvvisiTecnici, useFunzione } from '../../query';
import { inScadenza, quanteInScadenza } from '../../../shared/avvisi-tecnici';
// Stili dell'editor e delle schede del direttivo: servono solo nell'area soci (change primo-caricamento-170).
import '../../stili-editor.css';

// Area soci (change migrazione-stack, fase 2), come pagArea del sito storico.
// Ogni scheda ha il suo indirizzo (/area/uscite, ...) invece di una variabile in memoria.

export const useIo = () => useOutletContext<Utente>();

const valori = (f: HTMLFormElement) => Object.fromEntries(new FormData(f)) as Record<string, string>;

function Riquadro({ children, largo = 420 }: { children: ReactNode; largo?: number }) {
  return (
    <div className="card" style={{ maxWidth: largo, margin: '2rem auto' }}>
      {children}
    </div>
  );
}

const SOCI: [string, string][] = [
  ['/area', 'Bacheca'],
  ['/area/uscite', 'Eventi'],
  ['/area/mie', 'I miei eventi'],
  // anno, livello, badge, sfide e passaporto in una pagina a parte (change area-soci-compatta)
  ['/area/traguardi', 'Traguardi'],
];
// Menu del direttivo a due livelli, le voci più usate davanti (change direttivo-snello).
// Il gruppo porta alla sua prima voce; gli indirizzi di prima restano validi.
const DIRETTIVO: { nome: string; voci: [string, string][] }[] = [
  { nome: 'Uscite', voci: [['/area/direttivo/uscite', 'Uscite']] },
  {
    nome: 'Soci',
    voci: [
      ['/area/direttivo/richieste', 'Richieste'],
      ['/area/direttivo/soci', 'Soci'],
    ],
  },
  {
    nome: 'Sito',
    voci: [
      ['/area/direttivo/pagine', 'Pagine'],
      ['/area/direttivo/contenuti', 'Bacheca e documenti'],
      ['/area/direttivo/social', 'Post social'],
    ],
  },
  {
    nome: 'Gestione',
    voci: [
      ['/area/direttivo/statistiche', 'Statistiche'],
      ['/area/direttivo/impostazioni', 'Impostazioni'],
      ['/area/direttivo/registro', 'Registro'],
      ['/area/direttivo/foglio-soci', 'Foglio soci'],
      ['/area/direttivo/consumi', 'Consumi'],
    ],
  },
];

/** Menu del direttivo con le voci delle funzioni accese: Ricevute solo con il suo interruttore (change ricevute-direttivo). */
function menuDirettivo(ricevute: boolean): typeof DIRETTIVO {
  return DIRETTIVO.map((g) =>
    g.nome === 'Soci' && ricevute ? { ...g, voci: [...g.voci, ['/area/direttivo/ricevute', 'Ricevute']] } : g,
  );
}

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

function Numerino({ n, nome = `${n} in attesa` }: { n: number; nome?: string }) {
  if (!n) return null;
  return (
    <span className="numerino" aria-label={nome}>
      {n}
    </span>
  );
}

export function Area() {
  useTitolo(titoloPagina('Area soci'));
  const qc = useQueryClient();
  const me = useMe();
  const [esito] = useEsitoAccesso();
  const avviso = esito ? MESSAGGI_ACCESSO[esito] : undefined;
  const { pathname } = useLocation();
  // dopo l'accesso con Google, che torna sempre su /area, si riapre la pagina chiesta (per esempio un'iscrizione)
  // Il rimando si fa una volta sola: Area resta montata e altrimenti "Bacheca" riporterebbe sempre lì.
  const [dopo, setDopo] = useState(() => (pathname === '/area' ? paginaDopoAccesso() : null));
  const navigate = useNavigate();
  const entrato = !!me.data?.utente && !me.data.utente.cambio_password;
  useEffect(() => {
    if (!dopo || !entrato) return;
    setDopo(null);
    if (pathname === '/area') void navigate(dopo, { replace: true });
  }, [dopo, entrato, pathname, navigate]);
  // nella fila che scorre di lato porta in vista la scheda attiva, senza muovere la pagina; il ref resta lo stesso
  // solo quando cambia pagina, così un nuovo render non riporta indietro lo scorrimento fatto con il dito
  const schedeRef = useCallback(
    (el: HTMLDivElement | null) => {
      const a = el?.querySelector<HTMLElement>('a.attivo');
      if (el && a) el.scrollLeft = a.offsetLeft - (el.clientWidth - a.offsetWidth) / 2;
    },
    [pathname],
  );
  const menu = menuDirettivo(useFunzione('ricevute'));
  const nelPannello = me.data?.utente?.ruolo === 'direttivo' && pathname.startsWith('/area/direttivo');
  const inAttesa = useInAttesa(nelPannello);
  // chiavi del sito scadute o che scadono entro 30 giorni (change avvisi-chiavi-in-scadenza)
  const avvisi = useAvvisiTecnici(nelPannello).data;
  const nChiavi = avvisi ? inScadenza(avvisi) : 0;
  const numeroChiavi = <Numerino n={nChiavi} nome={quanteInScadenza(nChiavi)} />;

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
          <p className="avviso-google-azioni">
            <button className="btn" type="button" disabled={me.isFetching} onClick={() => void me.refetch()}>
              Riprova
            </button>{' '}
            <Link className="btn sec" to="/eventi">
              Vai agli eventi
            </Link>
          </p>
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

  if (dopo && pathname === '/area')
    return (
      <Principale classe="area">
        <p className="meta">Caricamento…</p>
      </Principale>
    );

  const dir = io.ruolo === 'direttivo';
  const inDirettivo = pathname.startsWith('/area/direttivo');
  if (inDirettivo && !dir) return <Navigate to="/area" replace />;
  // le schede nascoste (proponi, profilo) accendono la scheda a cui appartengono
  // anche nuova uscita, modifica dei dati ed editor della pagina appartengono a "Uscite e pagine"
  const attiva =
    pathname === '/area/proponi'
      ? '/area/uscite'
      : pathname.startsWith('/area/direttivo/uscite/') ||
          pathname === '/area/direttivo' ||
          pathname === '/area/direttivo/prossima-uscita'
        ? '/area/direttivo/uscite'
        : pathname.startsWith('/area/direttivo/pagine/')
          ? '/area/direttivo/pagine'
          : pathname;
  const gruppoDir = menu.find((g) => g.voci.some(([a]) => a === attiva)) ?? menu[0];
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
          <BolloQuota io={io} />
        </div>
      </div>
      {dir && (
        // due link tra pagine, quindi una nav con aria-current e non delle schede (guida web moderna `tabs`)
        <nav className="interruttore" aria-label="Sezione">
          <Link to="/area" aria-current={inDirettivo ? undefined : 'page'} className={inDirettivo ? '' : 'on'}>
            Area soci
          </Link>
          <Link
            to="/area/direttivo"
            aria-current={inDirettivo ? 'page' : undefined}
            className={inDirettivo ? 'on' : ''}
          >
            <Icona nome="ingranaggio" /> Direttivo
          </Link>
        </nav>
      )}
      {inDirettivo && (
        <nav className="interruttore gruppi-direttivo" aria-label="Gruppi del direttivo">
          {menu.map((g) => (
            <Link
              key={g.nome}
              to={g.voci[0]?.[0] ?? '/area/direttivo'}
              className={g === gruppoDir ? 'on' : ''}
              aria-current={g === gruppoDir ? 'true' : undefined}
            >
              {g.nome}
              {g.nome === 'Soci' && <Numerino n={inAttesa} />}
              {g.nome === 'Gestione' && numeroChiavi}
            </Link>
          ))}
        </nav>
      )}
      {/* un gruppo con una sola voce non ripete la voce sotto (change direttivo-liste-corte) */}
      <div
        className={inDirettivo ? 'schede' : 'schede schede-soci'}
        style={{ marginTop: inDirettivo ? '.6rem' : '1rem' }}
        ref={schedeRef}
        hidden={inDirettivo && gruppo.length < 2}
      >
        {gruppo.map(([a, n]) => (
          <NavLink key={a} to={a} end className={() => (attiva === a ? 'attivo' : '')}>
            {n}
            {inDirettivo && a === '/area/direttivo/richieste' && <Numerino n={inAttesa} />}
            {a === '/area/direttivo/impostazioni' && numeroChiavi}
          </NavLink>
        ))}
      </div>
      {avviso && <Messaggio testo={avviso.testo} ok={!!avviso.ok} />}
      {/* nel Profilo c'è già la card "Metodi di accesso" con "Collega Google" */}
      {dir && pathname !== '/area/profilo' && (
        <AvvisoGoogle
          google={me.data.google}
          collegato={me.data.accesso?.google != null}
          metodo={me.data.sessione?.metodo ?? null}
        />
      )}
      <StatoCoda />
      <div id="corpo">
        <Outlet context={io} />
      </div>
    </Principale>
  );
}

const AVVISO_GOOGLE_CHIUSO = 'tq_avviso_google_chiuso';

/**
 * Consiglio a chi è nel direttivo ed è entrato con la password: usare Google, così vale la verifica in due passaggi
 * del suo account (change sessioni-protette). La password resta valida; "Non ora" lo nasconde in questa scheda
 * finché resta aperta (sessionStorage).
 */
function AvvisoGoogle({
  google,
  collegato,
  metodo,
}: {
  google: boolean;
  collegato: boolean;
  metodo: 'password' | 'google' | null;
}) {
  const [chiuso, setChiuso] = useState(() => {
    try {
      return sessionStorage.getItem(AVVISO_GOOGLE_CHIUSO) === '1';
    } catch {
      return false;
    }
  });
  if (!google || metodo !== 'password' || chiuso) return null;
  const nascondi = () => {
    try {
      sessionStorage.setItem(AVVISO_GOOGLE_CHIUSO, '1');
    } catch {
      // archivio del browser non disponibile: si nasconde solo fino al prossimo caricamento
    }
    setChiuso(true);
  };
  return (
    <div className="riq riq-info avviso-google" data-testid="avviso-google">
      <Icona nome="info" />
      <div>
        <p>
          {collegato
            ? 'Hai già collegato Google: la prossima volta entra con "Continua con Google". Per chi è nel direttivo è più sicuro, perché vale la verifica in due passaggi del tuo account.'
            : 'Chi è nel direttivo vede i dati di tutti i soci: ti consigliamo di entrare con Google, così vale la verifica in due passaggi del tuo account. La password resta valida.'}
        </p>
        <div className="avviso-google-azioni">
          {!collegato && (
            <Link className="btn pic" to="/area/profilo">
              Collega Google dal Profilo
            </Link>
          )}
          <button type="button" className="btn sec pic" onClick={nascondi}>
            {collegato ? 'Ho capito' : 'Non ora'}
          </button>
        </div>
      </div>
    </div>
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
  const qc = useQueryClient();
  if (setup.isPending) return <p className="meta">Caricamento…</p>;
  if (setup.data?.serve) return <PrimoAvvio fatto={fatto} />;
  const entra = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    try {
      await api('/api/login', { method: 'POST', body: valori(ev.currentTarget) });
      annullaUscitaSospesa();
      // dopo una sessione scaduta in memoria possono restare i dati di chi era entrato prima
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' && q.queryKey[0] !== 'setup' });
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
            <input id="s-nome" name="nome" required autoComplete="given-name" />
          </div>
          <div>
            <label htmlFor="s-cognome">Cognome</label>
            <input id="s-cognome" name="cognome" required autoComplete="family-name" />
          </div>
        </div>
        <label htmlFor="s-email">Email</label>
        <input id="s-email" name="email" type="email" required autoComplete="username" />
        <label htmlFor="s-pw">Password (min. {PASSWORD_MINIMA.direttivo} caratteri)</label>
        <input
          id="s-pw"
          name="password"
          type="password"
          minLength={PASSWORD_MINIMA.direttivo}
          required
          autoComplete="new-password"
        />
        <label htmlFor="s-codice">Codice di configurazione</label>
        <input
          id="s-codice"
          name="codice"
          placeholder="quello impostato come SETUP_CODE"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
        />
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
  const [scollega, setScollega] = useState<number[]>([]);
  const calendario = useFunzione('calendario_personale');
  // 14 caratteri per il direttivo, 10 per i soci (change sessioni-protette)
  const me = useMe();
  const minima = me.data?.utente?.password_minima ?? PASSWORD_MINIMA.socio;
  const direttivo = me.data?.utente?.ruolo === 'direttivo';
  const salva = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const form = ev.currentTarget;
    const f = valori(form);
    if (f.nuova !== f.ripeti) return setMsg({ testo: 'Le due password non coincidono.' });
    try {
      await api('/api/password', { method: 'POST', body: { ...f, scollega } });
      if (obbligatorio) fatto?.();
      else {
        form.reset();
        setScollega([]);
        setMsg({
          testo: prima
            ? 'Password impostata, ora puoi entrare anche con email e password.'
            : 'Password aggiornata. Gli altri dispositivi sono usciti.',
          ok: true,
        });
        fatto?.();
      }
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    }
  };
  const Titolo = livello === 3 ? 'h3' : 'h2';
  return (
    <>
      <Titolo>{obbligatorio ? 'Scegli la tua password' : prima ? 'Imposta una password' : 'Cambia password'}</Titolo>
      {obbligatorio && (
        <p className="meta">
          {direttivo
            ? `Per chi è nel direttivo la password deve avere almeno ${minima} caratteri. Scegline una nuova per continuare.`
            : 'Stai usando una password temporanea. Scegline una tua per continuare.'}
        </p>
      )}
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
        <label htmlFor="p-nuova">Nuova password (min. {minima} caratteri)</label>
        <input id="p-nuova" name="nuova" type="password" minLength={minima} required autoComplete="new-password" />
        <label htmlFor="p-ripeti">Ripeti nuova password</label>
        <input id="p-ripeti" name="ripeti" type="password" required autoComplete="new-password" />
        {!obbligatorio && !prima && (
          <>
            <p className="meta">
              {direttivo
                ? 'Gli altri dispositivi e gli assistenti AI collegati dovranno rientrare con la password nuova.'
                : 'Gli altri dispositivi dovranno rientrare con la password nuova.'}
            </p>
            <SceltaGoogle scelti={scollega} cambia={setScollega} />
            {calendario && (
              <div className="scelta-unione">
                <label>
                  <input type="checkbox" name="nuovo_calendario" value="1" />
                  <span>
                    Cambia anche il link del mio calendario
                    <small>Se l&apos;hai aggiunto al telefono dovrai aggiungerlo di nuovo.</small>
                  </span>
                </label>
              </div>
            )}
          </>
        )}
        {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
        {!inLinea && <p className="meta">Serve la connessione a internet per cambiare la password.</p>}
        <button className="btn" style={{ marginTop: '1rem' }} disabled={!inLinea}>
          Salva
        </button>
      </form>
    </>
  );
}
