// Aiuti comuni alle schermate del pannello del direttivo: errori, stato di caricamento, credenziali e inviti.
// Diviso da Direttivo.tsx senza cambiare nulla (change componenti-divisi).
import { avvisa } from '../../../componenti/Avvisi';
import { useState } from 'react';
import { useConferma } from '../../../componenti/Conferma';
import type { EsitoInvito } from '../../../../shared/tipi';
import { api, messaggioDi } from '../../../api';
import { Icona } from '../../../componenti/Icona';
import { Messaggio, Modale } from '../../../componenti/Pagina';
import type { Credenziali } from '../../../tipi';

export const avvisaErrore = (e: unknown) => avvisa(messaggioDi(e));

export function Stato({ q }: { q: { isPending: boolean; isError: boolean; error: Error | null } }) {
  if (q.isPending) return <p className="meta">Caricamento…</p>;
  if (q.isError) return <Messaggio testo={q.error?.message ?? 'Errore'} />;
  return null;
}

/** Testo per l'esito di "Invia email primo accesso" (change email-primo-accesso). */
const testoEsitoInvito = (r: EsitoInvito): string =>
  r.stato === 'inviato'
    ? 'Email di primo accesso inviata.'
    : r.stato === 'in_coda'
      ? 'Email in coda: il limite di oggi è raggiunto, partirà da sola appena possibile.'
      : 'Email non partita: il servizio di invio ha dato un errore. Riprova più tardi.';

/** Invia l'email di primo accesso a un socio; restituisce il messaggio da mostrare (`ok` anche se è in coda). */
export async function inviaInvito(id: number): Promise<{ testo: string; ok: boolean }> {
  try {
    const r = await api<EsitoInvito>(`/api/admin/soci/${id}/invito`, { method: 'POST' });
    return { testo: testoEsitoInvito(r), ok: r.stato === 'inviato' || r.stato === 'in_coda' };
  } catch (e) {
    return { testo: messaggioDi(e), ok: false };
  }
}

/** Password temporanea mostrata una sola volta, con email di benvenuto già scritta. */
export function CredenzialiCreate({ d, chiudi }: { d: Credenziali; chiudi: () => void }) {
  const chiedi = useConferma();
  const [copiato, setCopiato] = useState(false);
  const [invito, setInvito] = useState<{ testo: string; ok: boolean } | null>(null);
  const oggetto = 'Benvenuto in Tre Quinti Trekking - accesso area soci';
  const testoMail = d.google
    ? `Ciao ${d.nome},\n\nbenvenuto in Tre Quinti Trekking! La tua adesione è stata accettata.\n\nPuoi accedere all'area soci qui: ${location.origin}/area\n\nPremi "Continua con Google" e scegli l'account Google che hai usato per la richiesta: non serve nessuna password. Se vuoi, dal Profilo puoi aggiungere anche una password.\n\nA presto sui sentieri!\nIl direttivo`
    : `Ciao ${d.nome},\n\nbenvenuto in Tre Quinti Trekking! La tua adesione è stata accettata.\n\nPuoi accedere all'area soci qui: ${location.origin}/area\n\nEmail: ${d.email}\nPassword temporanea: ${d.password}\n\nAl primo accesso ti verrà chiesto di scegliere una password personale.\n\nA presto sui sentieri!\nIl direttivo`;
  return (
    <Modale chiudi={chiudi}>
      <h2>{d.google ? 'Socio creato' : 'Credenziali create'}</h2>
      {d.google ? (
        <p>
          Per <b>{d.email}</b>. Ha fatto la richiesta con Google: l&apos;account è già collegato e non serve nessuna
          password. L&apos;email di benvenuto lo invita a entrare con &quot;Continua con Google&quot;.
        </p>
      ) : (
        <>
          <p>
            Per <b>{d.email}</b>. La password temporanea viene mostrata <b>solo ora</b>:
          </p>
          <div className="pw">{d.password}</div>
          <p className="meta">Il socio dovrà cambiarla al primo accesso.</p>
        </>
      )}
      {!!d.id && !d.google && (
        <p className="meta">
          Invece di consegnare la password puoi mandargli l&apos;email di primo accesso: con il link sceglie da solo
          Google o una password sua.
        </p>
      )}
      {invito && <Messaggio testo={invito.testo} ok={invito.ok} />}
      <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap', marginTop: '1rem' }}>
        {!!d.id && !d.google && (
          <button
            className="btn"
            onClick={() =>
              void chiedi({
                titolo: `Inviare l'email di primo accesso a ${d.nome}?`,
                testo: "Parte subito un'email con il link per entrare; una volta partita non si può ritirare.",
                conferma: "Invia l'email",
              }).then(async (ok) => ok && setInvito(await inviaInvito(d.id ?? 0)))
            }
          >
            <Icona nome="posta" /> Invia email primo accesso
          </button>
        )}
        <a
          className={d.id && !d.google ? 'btn sec' : 'btn'}
          href={`mailto:${encodeURIComponent(d.email)}?subject=${encodeURIComponent(oggetto)}&body=${encodeURIComponent(testoMail)}`}
        >
          <Icona nome="posta" /> Prepara email di benvenuto
        </a>
        <button
          className="btn sec"
          onClick={() =>
            void navigator.clipboard
              ?.writeText(testoMail)
              .then(() => setCopiato(true))
              .catch(() => undefined)
          }
        >
          {copiato ? 'Copiato ✓' : 'Copia testo'}
        </button>
        <button className="btn sec" onClick={chiudi}>
          Chiudi
        </button>
      </div>
    </Modale>
  );
}

// ---------- Richieste e proposte ----------
