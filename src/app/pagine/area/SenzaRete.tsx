// Uscita senza rete nell'area soci (change uscita-senza-rete): stato delle modifiche fatte senza rete (spec pwa
// "Stato delle modifiche in attesa") e card "Presenze al ritrovo" del direttivo (spec gestione-direttivo).

import './uscita-senza-rete.css';
import { lazy, Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Icona } from '../../componenti/Icona';
import { Messaggio } from '../../componenti/Pagina';
import { useFunzione } from '../../query';
import { aggiornaCopiaDelGiorno, apiDelGiorno, pulisciCopiaDelGiorno } from '../../pwa/area-offline';
import { togli, type Azione } from '../../pwa/coda';
import { accodaEInvia, avviaCoda, useCoda } from '../../pwa/coda-pagina';
import { useInLinea } from '../../pwa/rete';
import type { StatoDiretta } from '../../../shared/diretta';
import type { PresenzeOggi, Utente } from '../../../shared/tipi';

// card in diretta (change presenze-in-diretta): solo per il direttivo, in un blocco a parte
const PresenzeDiretta = lazy(() => import('./PresenzeDiretta').then((m) => ({ default: m.PresenzeDiretta })));

const PRESENZE = '/api/admin/presenze-oggi';

/** Modifiche in attesa di rete, salvate o rifiutate. Avvia anche gli inneschi dell'invio. */
export function StatoCoda() {
  const qc = useQueryClient();
  const { azioni, giro, chiudiGiro } = useCoda();
  const inLinea = useInLinea();
  useEffect(() => avviaCoda(), []);
  // la copia delle presenze di un giorno passato non si usa più: via alla prima apertura dell'area soci
  useEffect(() => void pulisciCopiaDelGiorno(PRESENZE), []);
  useEffect(() => {
    if (!giro) return;
    if (giro.sessione) void qc.invalidateQueries({ queryKey: ['me'] });
    if (giro.inviate.length) {
      void qc.invalidateQueries({ queryKey: ['mie'] });
      void qc.invalidateQueries({ queryKey: ['presenze-oggi'] });
    }
    const t = setTimeout(chiudiGiro, 8000);
    return () => clearTimeout(t);
  }, [giro, qc, chiudiGiro]);
  const attesa = azioni.filter((a) => !a.errore);
  const rifiutate = azioni.filter((a) => a.errore);
  const n = attesa.length;
  return (
    <div aria-live="polite" className="coda">
      {n > 0 && (
        <p className="coda-stato" data-testid="coda-attesa">
          <Icona nome="senzarete" />
          {inLinea
            ? `Invio ${n === 1 ? 'della modifica fatta' : `delle ${n} modifiche fatte`} senza rete…`
            : n === 1
              ? '1 modifica fatta senza rete: parte da sola appena torna la connessione.'
              : `${n} modifiche fatte senza rete: partono da sole appena torna la connessione.`}
        </p>
      )}
      {!n && !!giro?.attese.length && (
        <div data-testid="coda-inviate">
          <Messaggio
            ok
            testo={
              giro.attese.length === 1
                ? `Salvata la modifica fatta senza rete: ${giro.attese[0]}.`
                : `Salvate le ${giro.attese.length} modifiche fatte senza rete.`
            }
          />
        </div>
      )}
      {rifiutate.map((a) => (
        <Rifiutata key={a.chiave} a={a} />
      ))}
    </div>
  );
}

function Rifiutata({ a }: { a: Azione }) {
  return (
    <div className="msg err coda-rifiutata" role="alert">
      <p>
        <b>Non salvata: {a.descrizione}.</b> {a.errore}
      </p>
      <button type="button" className="btn sec pic" onClick={() => void togli(a.chiave)}>
        Ho capito
      </button>
    </div>
  );
}

/** Presenze delle uscite di oggi, da segnare al ritrovo anche senza segnale. Solo per il direttivo. */
export function PresenzeRitrovo({ io }: { io: Utente }) {
  const accesa = useFunzione('uscita_offline');
  const diretta = useFunzione('presenze_diretta');
  const dir = io.ruolo === 'direttivo';
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['presenze-oggi'],
    queryFn: () => apiDelGiorno<PresenzeOggi[]>(PRESENZE),
    enabled: dir && accesa,
    retry: false,
  });
  const { azioni } = useCoda();
  // tocchi appena fatti, prima che la coda li confermi
  const [tocchi, setTocchi] = useState<Record<number, boolean>>({});
  useEffect(() => setTocchi({}), [q.dataUpdatedAt]);
  if (!dir || !accesa || !q.data?.length) return null;
  // stato arrivato dalla diretta: nella risposta e nella copia del giorno, così riaprendo senza rete si rivede
  const salvaDiretta = (id: number, s: StatoDiretta) => {
    const aggiornate = (qc.getQueryData<PresenzeOggi[]>(['presenze-oggi']) ?? []).map((u) =>
      u.id === id ? { ...u, diretta: s } : u,
    );
    qc.setQueryData(['presenze-oggi'], aggiornate);
    void aggiornaCopiaDelGiorno(PRESENZE, aggiornate);
  };
  if (diretta)
    return (
      <Suspense fallback={null}>
        {q.data.map((u) => (
          <PresenzeDiretta key={u.id} io={io} uscita={u} salva={salvaDiretta} />
        ))}
      </Suspense>
    );
  const inCoda = new Map(
    azioni
      .filter((a) => a.chiave.startsWith('presenza:') && !a.errore)
      .map((a) => [Number(a.chiave.slice(9)), (a.corpo as { presente: boolean }).presente]),
  );
  const presente = (x: PresenzeOggi['iscritti'][number]) => tocchi[x.id] ?? inCoda.get(x.id) ?? x.presente;
  const segna = async (u: PresenzeOggi, x: PresenzeOggi['iscritti'][number], si: boolean) => {
    setTocchi((m) => ({ ...m, [x.id]: si }));
    // la copia del giorno tiene la scelta, così riaprendo senza rete si rivede
    const aggiornate = (q.data ?? []).map((e) =>
      e.id !== u.id ? e : { ...e, iscritti: e.iscritti.map((y) => (y.id === x.id ? { ...y, presente: si } : y)) },
    );
    await aggiornaCopiaDelGiorno(PRESENZE, aggiornate);
    await accodaEInvia({
      chiave: `presenza:${x.id}`,
      utente: io.id,
      metodo: 'POST',
      url: `/api/admin/iscrizioni/${x.id}/direttivo`,
      corpo: { presente: si },
      descrizione: `${si ? 'presente' : 'assente'} ${x.nome} (${u.titolo})`,
    });
    void qc.invalidateQueries({ queryKey: ['admin', 'presenze', u.id] });
  };
  return (
    <>
      {q.data.map((u) => {
        const presenti = u.iscritti.filter(presente).length;
        const titolo = `presenze-ritrovo-${u.id}`;
        return (
          <section key={u.id} className="card presenze-ritrovo" aria-labelledby={titolo} data-testid="presenze-ritrovo">
            <p className="giorno-quando">
              <span className="tag">Oggi</span> Presenze al ritrovo{u.ora ? `, ${u.ora}` : ''}
            </p>
            <h3 id={titolo}>{u.titolo}</h3>
            <p className="meta presenze-ritrovo-conta" aria-live="polite">
              <b>{presenti}</b> {presenti === 1 ? 'presente' : 'presenti'} su {u.iscritti.length}. Togli la spunta a chi
              non c&apos;è: funziona anche senza segnale.
            </p>
            <ul>
              {u.iscritti.map((x) => {
                const si = presente(x);
                return (
                  <li key={x.id} className={si ? undefined : 'assente'}>
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={si}
                        onChange={(e) => void segna(u, x, e.target.checked)}
                        aria-describedby={inCoda.has(x.id) ? `attesa-${x.id}` : undefined}
                      />
                      <span>
                        <span className="nome">{x.nome}</span>
                        {inCoda.has(x.id) && (
                          <span className="in-attesa" id={`attesa-${x.id}`}>
                            da inviare
                          </span>
                        )}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
            <Link className="btn sec pic" to={`/area/direttivo/uscite?presenze=${u.id}`}>
              Apri il registro completo
            </Link>
          </section>
        );
      })}
    </>
  );
}
