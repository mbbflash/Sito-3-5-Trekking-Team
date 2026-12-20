import { avvisa } from '../../componenti/Avvisi';
import { useState, type FormEvent } from 'react';
import { useConferma } from '../../componenti/Conferma';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ErroreApi } from '../../api';
import { Messaggio } from '../../componenti/Pagina';
import { dataIt, quandoRoma } from '../../date';
import { IMPORTI, type RinnovoDirettivo } from '../../../shared/ricevute';
import { Link } from 'react-router';
import { useFunzione } from '../../query';

// Rinnovi della tessera da controllare e nome paypal.me (change rinnovo-con-ricevuta, spec gestione-direttivo
// "Rinnovi da controllare" e "Interruttore del pagamento con PayPal"). Gli interruttori stanno tra le funzioni del sito.

const messaggioDi = (e: unknown) => (e instanceof ErroreApi ? e.message : 'Errore di rete');
const NOME_STATO = { da_controllare: 'da controllare', registrato: 'registrato', scartato: 'scartato' } as const;

export function RinnoviDaControllare() {
  const qc = useQueryClient();
  const chiedi = useConferma();
  const q = useQuery({ queryKey: ['admin', 'rinnovi'], queryFn: () => api<RinnovoDirettivo[]>('/api/admin/rinnovi') });
  // "Prepara ricevuta" sui rinnovi registrati (change ricevute-direttivo): apre il modulo, non emette nulla
  const ricevute = useFunzione('ricevute');
  const decidi = async (x: RinnovoDirettivo, stato: 'registrato' | 'scartato') => {
    const ok = await chiedi(
      stato === 'registrato'
        ? {
            titolo: `Registrare il rinnovo di ${x.nome} ${x.cognome}?`,
            testo:
              'Fallo dopo aver controllato il pagamento e aggiornato la scadenza nel Libro Soci. Il socio vedrà il rinnovo come registrato; la nuova scadenza arriva sul sito con la prossima sincronizzazione.',
            conferma: 'Registra il rinnovo',
          }
        : {
            titolo: `Scartare il rinnovo di ${x.nome} ${x.cognome}?`,
            testo: 'Il socio vedrà che la ricevuta non è stata accettata e potrà inviarne una nuova.',
            conferma: 'Scarta',
            pericolo: true,
          },
    );
    if (!ok) return;
    try {
      await api(`/api/admin/rinnovi/${x.id}`, { method: 'POST', body: { stato } });
    } catch (e) {
      avvisa(messaggioDi(e));
    }
    await qc.invalidateQueries({ queryKey: ['admin', 'rinnovi'] });
  };
  if (q.isError) return <Messaggio testo={q.error.message} />;
  if (!q.data) return <p className="meta">Caricamento…</p>;
  const aperti = q.data.filter((x) => x.stato === 'da_controllare');
  const decisi = q.data.filter((x) => x.stato !== 'da_controllare');
  return (
    <>
      {aperti.length ? (
        aperti.map((x) => (
          <div key={x.id} className="card" data-testid="rinnovo">
            <h3>
              {x.nome} {x.cognome}
              {x.numero_tessera ? ` · tessera n° ${x.numero_tessera}` : ''}
            </h3>
            <div className="meta">
              Inviato {quandoRoma(x.creato)} · {x.tessera === 'sostenitore' ? 'Sostenitore' : 'Partecipante'}{' '}
              {IMPORTI[x.tessera]} € · {x.pagamento === 'paypal' ? 'PayPal' : 'bonifico'} ·{' '}
              {x.scadenza ? `scadenza attuale ${dataIt(x.scadenza)}` : 'nessuna scadenza nel Libro Soci'}
            </div>
            <div className="azioni-rinnovo">
              {x.ricevuta ? (
                <a className="btn sec pic" href={`/api/admin/rinnovi/${x.id}/ricevuta`} target="_blank" rel="noopener">
                  Apri la ricevuta
                </a>
              ) : (
                <span className="tag terra">ricevuta non salvata: chiedila per email</span>
              )}
              <button className="btn pic" onClick={() => void decidi(x, 'registrato')}>
                Registrato
              </button>
              <button className="btn sec pic" onClick={() => void decidi(x, 'scartato')}>
                Scarta
              </button>
            </div>
          </div>
        ))
      ) : (
        <div className="card vuoto-msg">Nessun rinnovo da controllare.</div>
      )}
      {ricevute && decisi.some((x) => x.stato === 'registrato') && (
        <ul className="rinnovi-ricevuta">
          {decisi
            .filter((x) => x.stato === 'registrato')
            .map((x) => (
              <li key={x.id}>
                <span>
                  {x.nome} {x.cognome}, {x.tessera === 'sostenitore' ? 'sostenitore' : 'partecipante'}, registrato
                  {x.deciso ? ` ${quandoRoma(x.deciso)}` : ''}
                </span>
                <Link className="btn sec pic" to={`/area/direttivo/ricevute?socio=${x.utente_id}&tessera=${x.tessera}`}>
                  Prepara ricevuta
                  <span className="solo-lettori">
                    {' '}
                    per {x.nome} {x.cognome}
                  </span>
                </Link>
              </li>
            ))}
        </ul>
      )}
      {decisi.length > 0 && (
        <p className="meta">
          Decisi negli ultimi 60 giorni:{' '}
          {decisi
            .map(
              (x) =>
                `${x.nome} ${x.cognome} ${NOME_STATO[x.stato]}` +
                (x.deciso ? `, ${quandoRoma(x.deciso)}` : '') +
                (x.deciso_da_nome ? ` da ${x.deciso_da_nome}` : ''),
            )
            .join('; ')}
          .
        </p>
      )}
      <p className="meta">
        I soci inviano qui la ricevuta dal loro Profilo. Controlla il pagamento sul conto, aggiorna la scadenza nel
        Libro Soci e poi premi Registrato. Le ricevute si cancellano da sole 12 mesi dopo la decisione.
      </p>
    </>
  );
}

/** Nome paypal.me dell'associazione: serve solo quando il pagamento con PayPal è acceso tra le funzioni del sito. */
export function NomePaypal() {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['admin', 'paypal'],
    queryFn: () => api<{ nome: string | null; attivo: boolean }>('/api/admin/impostazioni/paypal'),
  });
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const salva = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const nome = String(new FormData(ev.currentTarget).get('nome') ?? '');
    try {
      const r = await api<{ nome: string | null }>('/api/admin/impostazioni/paypal', { method: 'PUT', body: { nome } });
      qc.setQueryData(['admin', 'paypal'], { nome: r.nome, attivo: q.data?.attivo ?? false });
      await qc.invalidateQueries({ queryKey: ['impostazioni'] });
      setMsg({ testo: r.nome ? `Salvato: paypal.me/${r.nome}` : 'Nome tolto.', ok: true });
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    }
  };
  if (q.isError) return <Messaggio testo={q.error.message} />;
  if (!q.data) return <p className="meta">Caricamento…</p>;
  return (
    <div className="card">
      <h3>Pagamento con PayPal</h3>
      <p className="meta">
        {q.data.attivo
          ? 'Acceso: modulo di adesione e rinnovo mostrano "Paga con PayPal".'
          : 'Spento: lo accendi tra le funzioni del sito, in "Pagine del sito".'}{' '}
        Chi paga sceglie &quot;Amici e familiari&quot;. Le condizioni di PayPal riservano questa modalità ai pagamenti
        tra persone: valutate voi se usarla per le quote.
      </p>
      <form onSubmit={(ev) => void salva(ev)} key={q.data.nome ?? ''}>
        <label htmlFor="pp-nome">Nome paypal.me (o incolla il link)</label>
        <input
          id="pp-nome"
          name="nome"
          maxLength={200}
          defaultValue={q.data.nome ?? ''}
          placeholder="NomeAssociazione"
        />
        {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
        <button className="btn" style={{ marginTop: '.7rem' }}>
          Salva
        </button>
      </form>
    </div>
  );
}
