// Pannello del direttivo, strumenti della scheda Soci: email di prova, inviti al primo accesso, possibili doppioni, email di una persona, unione di due persone.
// Diviso da Direttivo.tsx senza cambiare nulla (change componenti-divisi).
import { useState, type FormEvent } from 'react';
import { se, useConferma } from '../../../componenti/Conferma';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { EsitoEmailProva, RiepilogoInviti } from '../../../../shared/tipi';
import { chiaveCoppia, possibiliDoppioni } from '../../../../shared/persone';
import { esitoUnione, motivoDisattivato } from '../../../../shared/unione';
import { api } from '../../../api';
import { useMe } from '../../../componenti/Google';
import { Icona } from '../../../componenti/Icona';
import { Messaggio, Modale } from '../../../componenti/Pagina';
import type { Credenziali, Socio } from '../../../tipi';
import { CredenzialiCreate, messaggioDi, avvisaErrore } from './comuni';

const PASSO_EMAIL = {
  chiave: "Il sito non riesce a leggere la chiave dell'account di servizio.",
  token: 'Google non ha concesso il permesso di inviare (token).',
  gmail: "Il permesso c'è, ma Gmail ha rifiutato l'invio.",
  rete: 'Google non ha risposto.',
} as const;

/** Invio di una email di prova a un indirizzo scelto, con l'errore preciso di Google (change email-di-prova). */
function EmailDiProva({ configurato }: { configurato: boolean }) {
  const io = useMe().data?.utente?.email ?? '';
  const [a, setA] = useState<string | null>(null);
  const [invio, setInvio] = useState(false);
  const [esito, setEsito] = useState<
    { ok: true; a: string } | { ok: false; testo: string; dettagli?: string[] } | null
  >(null);
  const indirizzo = a ?? io;
  const manda = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setInvio(true);
    setEsito(null);
    try {
      const r = await api<EsitoEmailProva>('/api/admin/email-prova', { method: 'POST', body: { a: indirizzo } });
      if (r.ok) setEsito({ ok: true, a: indirizzo });
      else
        setEsito({
          ok: false,
          testo: `Email non partita. ${PASSO_EMAIL[r.passo]}`,
          dettagli: [
            `Codice: ${r.codice}`,
            ...(r.dettaglio ? [`${r.passo === 'chiave' ? 'Motivo' : 'Messaggio di Google'}: ${r.dettaglio}`] : []),
            r.suggerimento,
          ],
        });
    } catch (e) {
      setEsito({ ok: false, testo: messaggioDi(e) });
    } finally {
      setInvio(false);
    }
  };
  return (
    <div className="email-prova" data-testid="email-prova">
      <form className="riga" onSubmit={(e) => void manda(e)}>
        <div>
          <label htmlFor="email-prova-a">Email di prova a</label>
          <input
            id="email-prova-a"
            type="email"
            required
            autoComplete="email"
            value={indirizzo}
            onChange={(e) => setA(e.target.value)}
          />
        </div>
        <div style={{ alignSelf: 'end' }}>
          <button className="btn sec" disabled={!configurato || invio}>
            <Icona nome="posta" /> {invio ? 'Invio in corso…' : 'Invia email di prova'}
          </button>
        </div>
      </form>
      <div role="status">
        {esito?.ok && (
          <Messaggio testo={`Email di prova inviata a ${esito.a}. Controlla la posta, anche lo spam.`} ok />
        )}
        {esito && !esito.ok && (
          <div className="msg err">
            <p>{esito.testo}</p>
            {esito.dettagli && (
              <ul>
                {esito.dettagli.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** Riepilogo delle email di primo accesso e invio a tutti i soci in regola mai entrati (change email-primo-accesso). */
export function InvitiPrimoAccesso({ aggiorna }: { aggiorna: () => Promise<void> }) {
  const qc = useQueryClient();
  const chiedi = useConferma();
  const q = useQuery({ queryKey: ['admin', 'inviti'], queryFn: () => api<RiepilogoInviti>('/api/admin/inviti') });
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const r = q.data;
  if (!r) return null;
  const tutti = async () => {
    try {
      const c = await api<{ quanti: number; oggi: number }>('/api/admin/inviti/tutti');
      if (!c.quanti)
        return setMsg({ testo: 'Nessun socio in regola da invitare: hanno già un accesso o un invito valido.' });
      const quando = c.oggi < c.quanti ? ` Ne partono ${c.oggi} oggi, le altre nei prossimi giorni.` : '';
      const ok = await chiedi({
        titolo: `Inviare ${c.quanti} email di primo accesso?`,
        testo: `Ogni socio in regola senza accesso riceve il link per entrare.${quando} Una volta partite non si possono ritirare.`,
        conferma: `Invia ${c.quanti} email`,
        spunta: true,
      });
      if (!ok) return;
      const e = await api<{ in_coda: number }>('/api/admin/inviti/tutti', { method: 'POST' });
      setMsg({ testo: `${e.in_coda} email messe in coda: partono in pochi minuti.`, ok: true });
      await qc.invalidateQueries({ queryKey: ['admin', 'inviti'] });
      await aggiorna();
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    }
  };
  return (
    <div className="card" data-testid="inviti-primo-accesso">
      <h3>Email di primo accesso</h3>
      {r.configurato ? (
        <p className="meta">
          Il socio riceve un link valido 7 giorni per scegliere Google o una password. In coda {r.in_coda} · inviate
          nelle ultime 24 ore {r.inviati_24h} su {r.limite}
          {r.errori > 0 ? ` · non partite ${r.errori}` : ''}.
        </p>
      ) : (
        <p className="meta">Invio email non ancora configurato: manca l'account Gmail del sito (vedi docs/email.md).</p>
      )}
      <button className="btn" disabled={!r.configurato || !r.da_invitare} onClick={() => void tutti()}>
        <Icona nome="posta" /> Invia a tutti i soci in regola mai entrati ({r.da_invitare})
      </button>
      {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
      <EmailDiProva configurato={r.configurato} />
    </div>
  );
}

/**
 * Avviso "Possibili doppioni" sopra l'elenco soci (change persone-email-ruoli): per ogni gruppo il motivo e i
 * pulsanti Unisci e "Non è un doppione", che il database ricorda (change doppioni-scartati).
 */
export function PossibiliDoppioni({ lista, unisci }: { lista: Socio[]; unisci: (a: number, b: number) => void }) {
  const qc = useQueryClient();
  const chiedi = useConferma();
  const q = useQuery({
    queryKey: ['admin', 'doppioni-scartati'],
    queryFn: () => api<{ a: number; b: number }[]>('/api/admin/doppioni-scartati'),
  });
  const scartati = new Set((q.data ?? []).map((x) => chiaveCoppia(x.a, x.b)));
  // finché le coppie scartate non sono arrivate l'avviso aspetta, così i gruppi già scartati non lampeggiano
  const doppioni = q.isPending ? [] : possibiliDoppioni(lista, scartati);
  const aggiorna = () => qc.invalidateQueries({ queryKey: ['admin', 'doppioni-scartati'] });
  const scarta = async (ids: number[]) => {
    try {
      await api('/api/admin/doppioni-scartati', { method: 'POST', body: { ids } });
      await aggiorna();
    } catch (e) {
      avvisaErrore(e);
    }
  };
  const rimetti = async () => {
    const ok = await chiedi({
      titolo: 'Mostrare di nuovo tutte le coppie scartate?',
      testo:
        'Tutte le scelte "Non è un doppione" si perdono e le coppie tornano tra i possibili doppioni da controllare.',
      conferma: 'Mostrale di nuovo',
    });
    if (!ok) return;
    try {
      await api('/api/admin/doppioni-scartati', { method: 'DELETE' });
      await aggiorna();
    } catch (e) {
      avvisaErrore(e);
    }
  };
  const nScartati = q.data?.length ?? 0;
  const rimettiRiga =
    nScartati > 0 ? (
      <p data-testid="doppioni-scartati">
        <small>
          {nScartati === 1 ? '1 coppia segnata' : `${nScartati} coppie segnate`} come non doppioni.{' '}
          <button className="btn sec pic" onClick={() => void rimetti()}>
            Mostrale di nuovo
          </button>
        </small>
      </p>
    ) : null;
  if (doppioni.length === 0) return rimettiRiga;
  return (
    // chiuso di default, con il numero dei gruppi: la pagina Soci parte dall'elenco (change direttivo-liste-corte)
    <details className="riquadro-doppioni" data-testid="doppioni">
      <summary>
        <strong>Possibili doppioni ({doppioni.length})</strong>
      </summary>
      <p>
        <small>
          Righe con lo stesso nome o lo stesso telefono. Se sono la stessa persona, uniscile: resterà una riga sola con
          tutte le email. Se non lo sono, premi &quot;Non è un doppione&quot; e il gruppo non comparirà più.
        </small>
      </p>
      {doppioni.map((g) => (
        <p key={g.righe.map((x) => x.id).join('-')} data-testid="gruppo-doppioni">
          <strong>{g.motivo === 'nome' ? 'Stesso nome e cognome' : `Stesso telefono (${g.telefono ?? ''})`}:</strong>{' '}
          {g.righe.map((x) => `${x.cognome} ${x.nome} (${x.email})`).join(' e ')}{' '}
          {g.righe.length === 2 && (
            <button className="btn sec pic" onClick={() => unisci(g.righe[0]?.id ?? 0, g.righe[1]?.id ?? 0)}>
              Unisci
            </button>
          )}{' '}
          <button className="btn sec pic" onClick={() => void scarta(g.righe.map((x) => x.id))}>
            {g.righe.length === 2 ? 'Non è un doppione' : 'Non sono doppioni'}
          </button>
        </p>
      ))}
      {rimettiRiga}
    </details>
  );
}

/** Email di una persona: aggiungere, togliere, rendere principale (change persone-email-ruoli). */
export function EmailPersona({ p, aggiorna, chiudi }: { p: Socio; aggiorna: () => Promise<void>; chiudi: () => void }) {
  const chiedi = useConferma();
  const [msg, setMsg] = useState('');
  const [cred, setCred] = useState<Credenziali | null>(null);
  const fai = async (percorso: string, method: 'POST' | 'DELETE', email: string) => {
    try {
      const r = await api<Partial<Credenziali>>(`/api/admin/soci/${p.id}/email${percorso}`, {
        method,
        body: { email },
      });
      // la password temporanea poteva essere arrivata a quella casella: ce n'è una nuova
      if (r.password) setCred(r as Credenziali);
      setMsg('');
      await aggiorna();
      return true;
    } catch (e) {
      setMsg(messaggioDi(e));
      return false;
    }
  };
  const aggiungi = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const form = ev.currentTarget;
    const email = String(new FormData(form).get('email') ?? '');
    if (await fai('', 'POST', email)) form.reset();
  };
  if (cred) return <CredenzialiCreate d={cred} chiudi={() => setCred(null)} />;
  return (
    <Modale chiudi={chiudi}>
      <h3>
        Email di {p.nome} {p.cognome}
      </h3>
      <p>
        <small>
          Con ognuna di queste email la persona può entrare, con la sua password o con Google. Il sito scrive alla
          principale.
        </small>
      </p>
      <ul className="metodi-accesso">
        <li>
          <span>{p.email}</span> <span className="tag">principale</span>
        </li>
        {(p.email_altre ?? []).map((e) => (
          <li key={e}>
            <span>{e}</span>{' '}
            <button className="btn sec pic" onClick={() => void fai('/principale', 'POST', e)}>
              Rendi principale
            </button>{' '}
            <button
              className="btn sec pic"
              onClick={() =>
                void chiedi({
                  titolo: `Togliere ${e}?`,
                  testo:
                    'Con questa email non si potrà più entrare. I dispositivi della persona escono e gli inviti già spediti non valgono più.',
                  conferma: "Togli l'email",
                  pericolo: true,
                }).then(se(() => fai('', 'DELETE', e)))
              }
            >
              Togli
            </button>
          </li>
        ))}
      </ul>
      <form className="riga" onSubmit={(e) => void aggiungi(e)}>
        <div>
          <label htmlFor="email-in-piu">Aggiungi email</label>
          <input id="email-in-piu" name="email" type="email" required />
        </div>
        <div style={{ alignSelf: 'end' }}>
          <button className="btn">Aggiungi</button>
        </div>
      </form>
      {msg && <Messaggio testo={msg} />}
      <p>
        <button className="btn sec" onClick={chiudi}>
          Chiudi
        </button>
      </p>
    </Modale>
  );
}

/** Unione di due righe della stessa persona: si sceglie l'altra riga e quale tenere (change persone-email-ruoli). */
export function UnisciPersone({
  lista,
  a,
  b,
  aggiorna,
  chiudi,
}: {
  lista: Socio[];
  a: number;
  b?: number;
  aggiorna: () => Promise<void>;
  chiudi: () => void;
}) {
  const [altra, setAltra] = useState<number | undefined>(b);
  const [tieni, setTieni] = useState<number>(a);
  const [cerca, setCerca] = useState('');
  const [msg, setMsg] = useState('');
  const chiedi = useConferma();
  const prima = lista.find((x) => x.id === a);
  const seconda = lista.find((x) => x.id === altra);
  if (!prima) return null;
  const sparisce = tieni === prima.id ? seconda : prima;
  const resta = tieni === prima.id ? prima : seconda;
  const testo = cerca.toLowerCase();
  const candidati = testo
    ? lista
        .filter((x) => x.id !== a)
        .filter((x) =>
          `${x.nome} ${x.cognome} ${x.email} ${(x.email_altre ?? []).join(' ')}`.toLowerCase().includes(testo),
        )
        .slice(0, 8)
    : [];
  const conferma = async () => {
    if (!resta || !sparisce) return;
    const ok = await chiedi({
      titolo: 'Unire le due righe?',
      testo: `La riga di ${sparisce.email} viene cancellata e tutto passa su ${resta.nome} ${resta.cognome}. Non si può annullare con un pulsante.`,
      conferma: 'Unisci',
      pericolo: true,
      spunta: true,
    });
    if (!ok) return;
    try {
      await api(`/api/admin/soci/${resta.id}/unisci`, { method: 'POST', body: { altro: sparisce.id } });
      await aggiorna();
      chiudi();
    } catch (e) {
      setMsg(messaggioDi(e));
    }
  };
  const nome = (x: Socio) => `${x.cognome} ${x.nome} (${x.email})`;
  const ruoli = (x: Socio) =>
    [x.ruolo === 'direttivo' && 'Direttivo', x.socio !== 0 && 'Socio', !!x.volontario && 'Volontario']
      .filter(Boolean)
      .join(', ');
  const esito = resta && sparisce ? esitoUnione(resta, sparisce) : null;
  return (
    <Modale chiudi={chiudi}>
      <h3>Unisci due righe della stessa persona</h3>
      {!seconda ? (
        <>
          <p>
            Prima riga: <strong>{nome(prima)}</strong>. Cerca l&apos;altra riga della stessa persona.
          </p>
          <input
            placeholder="Nome o email…"
            aria-label="Cerca l'altra riga"
            value={cerca}
            onChange={(e) => setCerca(e.target.value)}
          />
          <ul className="metodi-accesso">
            {candidati.map((x) => (
              <li key={x.id}>
                <span>{nome(x)}</span>{' '}
                <button className="btn sec pic" onClick={() => setAltra(x.id)}>
                  Scegli
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <fieldset className="scelta-unione">
            <legend>Quale riga tieni? La sua email resta la principale.</legend>
            {[prima, seconda].map((x) => (
              <label key={x.id}>
                <input type="radio" name="tieni" checked={tieni === x.id} onChange={() => setTieni(x.id)} />
                {/* tutto quello che si sta per mettere insieme (change disattivazioni-del-direttivo) */}
                <span>
                  {nome(x)}
                  {(x.email_altre ?? []).length > 0 && <small>Altre email: {(x.email_altre ?? []).join(', ')}</small>}
                  <small>
                    {ruoli(x) || 'Nessun ruolo'}. {motivoDisattivato(x) || 'Attivo'}.
                  </small>
                </span>
              </label>
            ))}
          </fieldset>
          {esito?.ruolo === 'direttivo' && (
            <p className="avviso" data-testid="unione-direttivo">
              La riga unita avrà il ruolo Direttivo. Chi entra con una qualsiasi di queste email vedrà i dati di tutti i
              soci; prima di unire, controlla che siano tutte della stessa persona.
            </p>
          )}
          {resta && sparisce && (
            <p data-testid="riepilogo-unione">
              <small>
                Su {resta.nome} {resta.cognome} arrivano email, account Google, iscrizioni alle uscite, proposte e ruoli
                di {sparisce.email}; resta la quota più recente.{' '}
                {[resta, sparisce].some((x) => x.ruolo === 'direttivo') &&
                  esito?.ruolo !== 'direttivo' &&
                  'Il ruolo Direttivo non passa, perché la riga che lo aveva è disattivata. '}
                La riga di {sparisce.email} viene cancellata. Non si può annullare con un pulsante.
              </small>
            </p>
          )}
          <button className="btn" onClick={() => void conferma()}>
            Unisci
          </button>{' '}
        </>
      )}
      {msg && <Messaggio testo={msg} />}
      <p>
        <button className="btn sec" onClick={chiudi}>
          Annulla
        </button>
      </p>
    </Modale>
  );
}

// ---------- Uscite ----------
