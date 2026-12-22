// Scheda Profilo dei soci: avatar, dati per le uscite, contatto di emergenza, dati personali, metodi di accesso.
// Diviso da Schede.tsx senza cambiare nulla (change componenti-divisi).
import { lazy, Suspense, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useConferma } from '../../../componenti/Conferma';
import { useLocation } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ErroreApi, SERVE_RETE } from '../../../api';
import { AvatarSocio } from '../../../componenti/AvatarSocio';
import { LogoGoogle, PulsanteGoogle, useMe } from '../../../componenti/Google';
import { Messaggio, Modale } from '../../../componenti/Pagina';
import { dataIt, giornoRoma, oggiRoma } from '../../../date';
import { apiSocio } from '../../../pwa/area-offline';
import { useInLinea } from '../../../pwa/rete';
import type { DatiProfilo } from '../../../tipi';
import { NOME_TIPO, TIPI_RICHIESTA } from '../../../../shared/richieste-dati';
import { CambioPassword, useIo } from '../Area';
import { DispositiviCollegati } from '../Dispositivi';
import { useCompagni } from '../Storico';
import { QuotaERinnovo } from '../Rinnovo';
import { EmailSocio } from '../EmailSocio';
import { messaggioDi, SenzaRete, Stato } from './comuni';
import { INTERRUTTORE } from '../../../componenti/interruttore';

const EditorAvatar = lazy(() => import('../../../componenti/EditorAvatar'));

export function Profilo() {
  const io = useIo();
  const me = useMe();
  const qc = useQueryClient();
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const inLinea = useInLinea();
  const salva = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const telefono = String(new FormData(ev.currentTarget).get('telefono') ?? '');
    try {
      const r = await api<{ ok: boolean; in_attesa?: boolean }>('/api/profilo', { method: 'POST', body: { telefono } });
      await qc.invalidateQueries({ queryKey: ['me'] });
      // con il foglio soci collegato il cambio aspetta l'approvazione del direttivo (change sincronizzazione-soci)
      setMsg(
        r.in_attesa
          ? { testo: "Richiesta inviata: il nuovo numero vale dopo l'approvazione del direttivo.", ok: true }
          : { testo: 'Salvato.', ok: true },
      );
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    }
  };
  return (
    // profilo a sezioni che si aprono, come le Impostazioni del direttivo (change area-soci-compatta)
    <div className="profilo-sezioni">
      <h2 className="solo-lettori">Il tuo profilo</h2>
      <SezioneProfilo titolo="I tuoi dati" aiuto="nome, email e telefono" aperta>
        <div className="card">
          <p>
            <b>
              {io.nome} {io.cognome}
            </b>
            <br />
            <span className="meta">{io.email}</span>
          </p>
          <form onSubmit={salva}>
            <label htmlFor="pf-tel">Telefono (visibile solo al direttivo)</label>
            <input id="pf-tel" name="telefono" type="tel" autoComplete="tel" defaultValue={io.telefono ?? ''} />
            {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
            {!inLinea && <SenzaRete cosa="salvare" />}
            <button className="btn" style={{ marginTop: '.7rem' }} disabled={!inLinea}>
              Salva
            </button>
          </form>
          <p className="meta" style={{ marginTop: '1rem' }}>
            Per cambiare nome o email scrivi al direttivo, oppure manda una richiesta dalla scheda &quot;I tuoi dati
            personali&quot;.
          </p>
        </div>
      </SezioneProfilo>
      <SezioneProfilo titolo="Quota e rinnovo" aiuto="scadenza della tessera">
        <QuotaERinnovo />
      </SezioneProfilo>
      <SezioneProfilo titolo="Avatar" aiuto="l'escursionista nel pulsante in alto">
        <SceltaAvatar />
      </SezioneProfilo>
      <SezioneProfilo titolo="Per le uscite" aiuto="auto, partenza, compagni di viaggio">
        <PerLeUscite />
      </SezioneProfilo>
      <SezioneProfilo titolo="Contatto di emergenza" aiuto="chi avvisare se serve">
        <ContattoEmergenza />
      </SezioneProfilo>
      <SezioneProfilo titolo="Le email che ricevi" aiuto="promemoria e nuovi eventi">
        <EmailSocio />
      </SezioneProfilo>
      <SezioneProfilo titolo="Metodi di accesso" aiuto="email e password, Google">
        <MetodiAccesso />
      </SezioneProfilo>
      <SezioneProfilo titolo="Dispositivi collegati" aiuto="dove sei entrato">
        <DispositiviCollegati />
      </SezioneProfilo>
      <SezioneProfilo titolo="Password" aiuto="cambiala quando vuoi">
        <div className="card">
          <CambioPassword
            livello={3}
            prima={me.data?.accesso?.password === false}
            fatto={() =>
              void Promise.all(
                [['me'], ['sessioni'], ['collegamenti'], ['calendario-personale']].map((queryKey) =>
                  qc.invalidateQueries({ queryKey }),
                ),
              )
            }
          />
        </div>
      </SezioneProfilo>
      <SezioneProfilo titolo="I tuoi dati personali" aiuto="scarica i dati o chiedi una correzione">
        <IMieiDati />
      </SezioneProfilo>
    </div>
  );
}

/**
 * Una sezione del profilo che si apre al tocco (change area-soci-compatta). Si apre da sola anche quando
 * l'indirizzo punta a qualcosa che contiene (es. /area/profilo#rinnovo).
 */
function SezioneProfilo({
  titolo,
  aiuto,
  aperta = false,
  children,
}: {
  titolo: string;
  aiuto: string;
  aperta?: boolean;
  children: ReactNode;
}) {
  const [el, setEl] = useState<HTMLDetailsElement | null>(null);
  const { hash } = useLocation();
  useEffect(() => {
    const id = hash.slice(1).replace(/[^\w-]/g, '');
    if (!el || !id) return;
    const dentro = el.querySelector(`#${id}`);
    if (dentro) {
      el.open = true;
      dentro.scrollIntoView({ block: 'start' });
    }
  }, [el, hash]);
  return (
    <details className="card impostazione profilo-sezione" open={aperta} ref={setEl}>
      <summary>
        <span className="impostazione-titolo">{titolo}</span>
        <span className="meta">{aiuto}</span>
      </summary>
      <div className="impostazione-corpo">{children}</div>
    </details>
  );
}

/** Avatar da escursionista (change area-socio-arricchita): lo vedono solo il socio e il direttivo. */
function SceltaAvatar() {
  const io = useIo();
  const qc = useQueryClient();
  const inLinea = useInLinea();
  const [editor, setEditor] = useState(false);
  const [occupato, setOccupato] = useState(false);
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const salva = async (avatar: string | null) => {
    setOccupato(true);
    setMsg(null);
    try {
      await api('/api/profilo/avatar', { method: 'POST', body: { avatar } });
      await qc.invalidateQueries({ queryKey: ['me'] });
      setEditor(false);
      setMsg({ testo: avatar ? 'Avatar salvato.' : 'Avatar tolto: al suo posto ci sono le tue iniziali.', ok: true });
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    } finally {
      setOccupato(false);
    }
  };
  return (
    <div className="card">
      <h3>Avatar</h3>
      <div className="profilo-avatar">
        <AvatarSocio nome={io.nome} cognome={io.cognome} avatar={io.avatar} dimensione={88} />
        <div>
          <p className="meta" style={{ marginTop: 0 }}>
            Il tuo escursionista compare nel pulsante in alto e nell&apos;area soci. Lo vedete solo tu e il direttivo.
          </p>
          <div className="profilo-avatar-azioni">
            <button type="button" className="btn pic" disabled={!inLinea} onClick={() => setEditor(true)}>
              {io.avatar ? 'Cambia avatar' : 'Scegli avatar'}
            </button>
            {io.avatar && (
              <button
                type="button"
                className="btn sec pic"
                disabled={!inLinea || occupato}
                onClick={() => void salva(null)}
              >
                Togli avatar
              </button>
            )}
          </div>
        </div>
      </div>
      {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
      {!inLinea && <SenzaRete cosa="cambiare l'avatar" />}
      {editor && (
        <Modale chiudi={() => setEditor(false)}>
          <Suspense fallback={<p className="meta">Caricamento…</p>}>
            <EditorAvatar
              iniziale={io.avatar ?? null}
              occupato={occupato}
              salva={(v) => void salva(v)}
              annulla={() => setEditor(false)}
            />
          </Suspense>
        </Modale>
      )}
    </div>
  );
}

const useProfilo = () => useQuery({ queryKey: ['profilo'], queryFn: () => apiSocio<DatiProfilo>('/api/profilo') });

/**
 * "Per le uscite" (change area-socio-arricchita): auto e posti abituali, che precompilano il modulo di iscrizione,
 * zona di partenza per chi forma le auto e la scelta di non comparire tra i compagni di viaggio degli altri soci.
 * Sono preferenze del sito: valgono subito anche con il foglio soci collegato.
 */
function PerLeUscite() {
  const q = useProfilo();
  const compagni = useCompagni();
  const qc = useQueryClient();
  const inLinea = useInLinea();
  const [auto, setAuto] = useState<boolean | null>(null);
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const conAuto = auto ?? !!q.data?.auto_abituale;
  const salva = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    setMsg(null);
    try {
      await api('/api/profilo/preferenze', {
        method: 'POST',
        body: { auto: conAuto, posti: f.get('posti') ?? '', zona: f.get('zona') ?? '' },
      });
      await Promise.all([qc.invalidateQueries({ queryKey: ['profilo'] }), qc.invalidateQueries({ queryKey: ['me'] })]);
      setMsg({ testo: 'Salvato.', ok: true });
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    }
  };
  const nascondi = async (v: boolean) => {
    setMsg(null);
    try {
      await api('/api/profilo/compagni', { method: 'POST', body: { nascondi: v } });
      await qc.invalidateQueries({ queryKey: ['compagni'] });
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    }
  };
  return (
    <div className="card">
      <h3>Per le uscite</h3>
      {!q.data ? (
        <Stato q={q} />
      ) : (
        <form onSubmit={salva}>
          <label className="riga-interruttore">
            <input
              type="checkbox"
              {...INTERRUTTORE}
              checked={conAuto}
              onChange={(e) => setAuto(e.currentTarget.checked)}
            />
            Di solito vengo con la mia auto
          </label>
          {conAuto && (
            <>
              <label htmlFor="pf-posti">Posti liberi di solito (oltre a te)</label>
              <input
                id="pf-posti"
                name="posti"
                type="number"
                min={0}
                max={8}
                defaultValue={q.data.posti_abituali ?? 3}
              />
            </>
          )}
          <label htmlFor="pf-zona">Parto da (zona o comune)</label>
          <input
            id="pf-zona"
            name="zona"
            maxLength={60}
            placeholder="Es. Lucca centro"
            defaultValue={q.data.zona_partenza ?? ''}
          />
          <p className="meta">
            Le iscrizioni partono da queste scelte, che puoi sempre cambiare per la singola uscita. La zona la vede solo
            il direttivo, per formare le auto.
          </p>
          {!inLinea && <SenzaRete cosa="salvare" />}
          <button className="btn" disabled={!inLinea}>
            Salva
          </button>
        </form>
      )}
      <h4 className="sotto-titolo">Compagni di viaggio</h4>
      <p className="meta">
        In &quot;I miei eventi&quot; ogni socio vede con chi ha viaggiato più spesso in auto, con nome e iniziale del
        cognome. Se preferisci, al tuo posto vedranno &quot;un&apos;altra persona&quot;.
      </p>
      <label className="riga-interruttore">
        <input
          type="checkbox"
          {...INTERRUTTORE}
          checked={!!compagni.data?.nascondi}
          disabled={!compagni.data || !inLinea}
          onChange={(e) => void nascondi(e.currentTarget.checked)}
        />
        Non mostrare il mio nome tra i compagni di viaggio degli altri soci
      </label>
      {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
    </div>
  );
}

/**
 * Contatto di emergenza facoltativo (change area-socio-arricchita): è il dato di un'altra persona, lo vede solo il
 * direttivo negli elenchi delle uscite e si cancella quando non si è più soci.
 */
function ContattoEmergenza() {
  const q = useProfilo();
  const qc = useQueryClient();
  const inLinea = useInLinea();
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const salva = async (nome: string, telefono: string) => {
    setMsg(null);
    try {
      await api('/api/profilo/emergenza', { method: 'POST', body: { nome, telefono } });
      await qc.invalidateQueries({ queryKey: ['profilo'] });
      setMsg({ testo: nome || telefono ? 'Contatto salvato.' : 'Contatto cancellato.', ok: true });
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    }
  };
  const invia = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    void salva(String(f.get('nome') ?? ''), String(f.get('telefono') ?? ''));
  };
  const c = q.data;
  return (
    <div className="card">
      <h3>Contatto di emergenza</h3>
      <p className="meta">
        Facoltativo. Una persona da avvisare se ti succede qualcosa durante un&apos;uscita: la vede solo il direttivo
        negli elenchi delle uscite a cui sei iscritto. Avvisala che hai lasciato il suo numero. Si cancella da sola
        quando non sei più socio.
      </p>
      {!c ? (
        <Stato q={q} />
      ) : (
        <form onSubmit={invia} key={`${c.emergenza_nome ?? ''}|${c.emergenza_telefono ?? ''}`}>
          <label htmlFor="em-nome">Nome</label>
          <input id="em-nome" name="nome" maxLength={80} autoComplete="off" defaultValue={c.emergenza_nome ?? ''} />
          <label htmlFor="em-tel">Telefono</label>
          <input
            id="em-tel"
            name="telefono"
            type="tel"
            maxLength={30}
            autoComplete="off"
            defaultValue={c.emergenza_telefono ?? ''}
          />
          {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
          {!inLinea && <SenzaRete cosa="salvare" />}
          <div className="profilo-avatar-azioni" style={{ marginTop: '.7rem' }}>
            <button className="btn" disabled={!inLinea}>
              Salva
            </button>
            {c.emergenza_telefono && (
              <button type="button" className="btn sec" disabled={!inLinea} onClick={() => void salva('', '')}>
                Cancella contatto
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}

/** Giorno di Roma di una data UTC di SQLite, scritto per esteso ("lun 14 dic 2026"). */
const giornoDi = (utc: string) => dataIt(giornoRoma(utc));

/**
 * I tuoi dati personali (change area-socio-arricchita, spec privacy): scarico dei propri dati in JSON, mai salvato
 * nella copia offline, e richieste al direttivo (cancellazione, correzione, copia completa, altro).
 */
function IMieiDati() {
  const q = useProfilo();
  const qc = useQueryClient();
  const inLinea = useInLinea();
  const [scarico, setScarico] = useState<{ testo: string; ok?: boolean } | null>(null);
  const [inCorso, setInCorso] = useState(false);
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const scarica = async () => {
    setScarico(null);
    setInCorso(true);
    try {
      // con fetch e non con apiSocio: il file non deve finire nella copia offline
      const r = await fetch('/api/profilo/dati', { credentials: 'same-origin' });
      if (!r.ok) {
        const e = ((await r.json().catch(() => ({}))) ?? {}) as { errore?: string };
        throw new ErroreApi(e.errore || 'Download non riuscito.', r.status);
      }
      const nome = /filename="([^"]+)"/.exec(r.headers.get('content-disposition') ?? '')?.[1];
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement('a');
      a.href = url;
      a.download = nome ?? `tre-quinti-miei-dati-${oggiRoma()}.json`;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setScarico({ testo: 'File scaricato.', ok: true });
    } catch (e) {
      setScarico({ testo: e instanceof TypeError ? SERVE_RETE : messaggioDi(e) });
    }
    setInCorso(false);
  };
  const invia = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const modulo = ev.currentTarget;
    const f = new FormData(modulo);
    setMsg(null);
    try {
      await api('/api/profilo/richiesta-dati', {
        method: 'POST',
        body: { tipo: String(f.get('tipo') ?? ''), testo: String(f.get('testo') ?? '') },
      });
      modulo.reset();
      await qc.invalidateQueries({ queryKey: ['profilo'] });
      setMsg({ testo: 'Richiesta inviata: il direttivo ti risponderà.', ok: true });
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    }
  };
  const aperte = q.data?.richieste ?? [];
  return (
    <div className="card">
      <h3>I tuoi dati personali</h3>
      <p className="meta">
        Scarica in un file quello che il sito conserva su di te: anagrafica, email e account collegati, preferenze,
        iscrizioni, proposte e richieste. Le note e le decisioni del direttivo non ci sono: puoi chiederle con una
        richiesta qui sotto.
      </p>
      {scarico && <Messaggio testo={scarico.testo} ok={!!scarico.ok} />}
      {!inLinea && <SenzaRete cosa="scaricare i dati" />}
      <button type="button" className="btn sec pic" disabled={!inLinea || inCorso} onClick={() => void scarica()}>
        {inCorso ? 'Preparo il file…' : 'Scarica i miei dati'}
      </button>
      <h4 className="sotto-titolo">Richieste al direttivo</h4>
      <p className="meta">
        Puoi chiedere di cancellare o correggere i tuoi dati, o una copia completa. Il direttivo ti risponde e conserva
        solo quello che la legge chiede, per esempio il libro soci.
      </p>
      {aperte.length > 0 && (
        <ul className="richieste-aperte" data-testid="richieste-aperte">
          {aperte.map((r) => (
            <li key={r.id}>
              <b>{NOME_TIPO[r.tipo]}</b>
              <span className="meta">Richiesta inviata il {giornoDi(r.creato)}, in attesa</span>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={(ev) => void invia(ev)}>
        <label htmlFor="rd-tipo">Cosa chiedi</label>
        <select id="rd-tipo" name="tipo" required defaultValue="">
          <option value="" disabled>
            Scegli…
          </option>
          {TIPI_RICHIESTA.map((t) => (
            <option key={t} value={t}>
              {NOME_TIPO[t]}
            </option>
          ))}
        </select>
        <label htmlFor="rd-testo">Dettagli (facoltativo)</label>
        <textarea
          id="rd-testo"
          name="testo"
          rows={3}
          maxLength={1000}
          placeholder="Per esempio quale dato correggere"
        />
        {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
        {!inLinea && <SenzaRete cosa="inviare la richiesta" />}
        <button className="btn" style={{ marginTop: '.7rem' }} disabled={!inLinea}>
          Invia richiesta
        </button>
      </form>
    </div>
  );
}

/** Metodi di accesso del socio: password e Google, con "Collega Google" e "Scollega" (change accesso-google). */
function MetodiAccesso() {
  const me = useMe();
  const qc = useQueryClient();
  const chiedi = useConferma();
  const [msg, setMsg] = useState<string>('');
  const accesso = me.data?.accesso;
  if (!accesso) return null;
  const scollega = async () => {
    const ok = await chiedi({
      titolo: 'Scollegare i tuoi account Google?',
      testo:
        'Gli altri dispositivi usciranno. Potrai ancora entrare con email e password, e ricollegare Google da qui quando vuoi.',
      conferma: 'Scollega',
    });
    if (!ok) return;
    try {
      await api('/api/collegamenti/google', { method: 'DELETE' });
      setMsg('');
      await Promise.all([qc.invalidateQueries({ queryKey: ['me'] }), qc.invalidateQueries({ queryKey: ['sessioni'] })]);
    } catch (e) {
      setMsg(messaggioDi(e));
    }
  };
  return (
    <div className="card">
      <h3>Metodi di accesso</h3>
      <ul className="metodi-accesso">
        <li>
          <span>
            <b>Email e password</b>
            <br />
            <span className="meta">{accesso.password ? 'Attiva' : 'Non impostata'}</span>
            {/* tutte le email con cui si entra (change persone-email-ruoli) */}
            {(accesso.email_altre ?? []).length > 0 && (
              <>
                <br />
                <span className="meta" data-testid="email-accesso">
                  Puoi entrare con {[me.data?.utente?.email, ...(accesso.email_altre ?? [])].join(', ')}
                </span>
              </>
            )}
          </span>
        </li>
        <li>
          <span className="con-logo">
            <LogoGoogle />
            <span>
              <b>Google</b>
              <br />
              <span className="meta">
                {accesso.google !== null
                  ? (accesso.google_tutti ?? [accesso.google]).map((g) => g || 'Collegato').join(', ')
                  : 'Non collegato'}
              </span>
            </span>
          </span>
          {accesso.google !== null && (
            <button className="btn sec pic" onClick={() => void scollega()}>
              Scollega
            </button>
          )}
        </li>
      </ul>
      {me.data?.google && (accesso.google_tutti ?? []).length < 5 && (
        <>
          <p className="meta">
            {accesso.google === null
              ? "Collega il tuo account Google, anche se usa un'email diversa da quella registrata."
              : 'Puoi collegare anche un altro tuo account Google.'}
          </p>
          <PulsanteGoogle
            scopo="collega"
            testo={accesso.google === null ? 'Collega Google' : 'Collega un altro account Google'}
          />
        </>
      )}
      {msg && <Messaggio testo={msg} />}
    </div>
  );
}
