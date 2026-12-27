// Finestra degli iscritti: auto, posti e passaggi.
// Diviso da IscrittiDirettivo.tsx senza cambiare nulla (change componenti-divisi).
import { plurale } from '../../../../shared/formatta';
import { useState } from 'react';
import { formaEquipaggi, testoPerGruppo } from '../../../../shared/auto';
import { testoDisdetta } from '../../../../shared/uscite';
import { api, messaggioDi } from '../../../api';
import { Icona } from '../../../componenti/Icona';
import { Messaggio, Modale } from '../../../componenti/Pagina';
import type { EventoPubblico, Iscritto } from '../../../tipi';
import { copia } from '../SociDirettivo';

export function mailtoDisdetta(x: Iscritto, e: EventoPubblico): string {
  const d = testoDisdetta(x.nome, e);
  return `mailto:${encodeURIComponent(x.email ?? '')}?subject=${encodeURIComponent(d.oggetto)}&body=${encodeURIComponent(d.testo)}`;
}

/** Auto formate in automatico, chi va alla partenza e chi è senza passaggio. */
export function Auto({ e, attivi, apri }: { e: EventoPubblico; attivi: Iscritto[]; apri: (x: Iscritto) => void }) {
  const [copiato, setCopiato] = useState('');
  const eq = formaEquipaggi(
    attivi.map((x) => ({
      ...x,
      utente_id: x.utente_id ?? null,
      partenza: x.partenza ?? 0,
      passaggio_id: x.passaggio_id ?? null,
      passaggio_abituale: x.passaggio_abituale ?? null,
    })),
  );
  const posti = eq.auto.reduce((s, a) => s + a.posti, 0);
  const passeggeri = attivi.length - eq.partenza.length - eq.auto.length;
  // funzione e non componente: definito qui dentro sarebbe ricreato a ogni disegno e il pulsante perderebbe il focus
  const persona = (x: Iscritto) => (
    <button type="button" className="link-socio" title="Cambia passaggio o ritrovo" onClick={() => apri(x)}>
      {x.nome}
      {x.ritrovo_abituale ? ` (${x.ritrovo_abituale})` : ''}
    </button>
  );
  return (
    <section className="card" style={{ marginTop: '1rem' }} data-testid="auto-uscita">
      <h3>
        <Icona nome="auto" /> Auto
      </h3>
      <div className={'msg ' + (eq.senza.length ? 'attenzione' : 'ok')}>
        {eq.auto.length} auto · {plurale(posti, 'posto', 'posti')} per{' '}
        {plurale(Math.max(0, passeggeri), 'passeggero', 'passeggeri')}
        {eq.senza.length ? ` · ${eq.senza.length === 1 ? 'manca 1 posto' : `mancano ${eq.senza.length} posti`}` : ''}
      </div>
      <ul className="equipaggi">
        {eq.auto.map((a) => (
          <li key={a.autista.id}>
            <strong>{persona(a.autista)}</strong> ({a.passeggeri.length}/{a.posti}):{' '}
            {a.passeggeri.map((p, n) => (
              <span key={p.id}>
                {n ? ', ' : ''}
                {persona(p)}
              </span>
            ))}
          </li>
        ))}
        {eq.partenza.length > 0 && (
          <li>
            <strong>Direttamente alla partenza</strong>:{' '}
            {eq.partenza.map((p, n) => (
              <span key={p.id}>
                {n ? ', ' : ''}
                {persona(p)}
              </span>
            ))}
          </li>
        )}
        {eq.senza.length > 0 && (
          <li>
            <strong>Senza passaggio</strong>:{' '}
            {eq.senza.map((p, n) => (
              <span key={p.id}>
                {n ? ', ' : ''}
                {persona(p)}
              </span>
            ))}
          </li>
        )}
      </ul>
      <button
        type="button"
        className="btn sec pic"
        onClick={() =>
          void copia(testoPerGruppo(e, eq)).then((ok) =>
            setCopiato(ok ? 'Copiato.' : 'Il browser non permette di copiare.'),
          )
        }
      >
        Copia per il gruppo
      </button>{' '}
      {copiato && <small>{copiato}</small>}
    </section>
  );
}

/** Passaggio di un iscritto: solo per questa uscita o abituale, partenza diretta, ritrovo abituale del socio. */
export function PassaggioIscritto({
  x,
  autisti,
  salva,
  ricarica,
  chiudi,
}: {
  x: Iscritto;
  autisti: Iscritto[];
  salva: (id: number, body: Record<string, unknown>) => Promise<boolean>;
  ricarica: () => Promise<unknown>;
  chiudi: () => void;
}) {
  const [autista, setAutista] = useState<number | ''>(x.passaggio_id ?? '');
  const [sempre, setSempre] = useState(false);
  const [partenza, setPartenza] = useState(!!x.partenza);
  const [ritrovo, setRitrovo] = useState(x.ritrovo_abituale ?? '');
  const [msg, setMsg] = useState('');
  const scelto = autisti.find((a) => a.id === autista);
  // il passaggio abituale è tra due soci: con un ospite alla guida vale solo per questa uscita
  const conOspite = !!scelto && !scelto.utente_id;
  const conferma = async () => {
    try {
      if (sempre && !conOspite && x.utente_id) {
        await api(`/api/admin/soci/${x.utente_id}/scheda`, {
          method: 'POST',
          body: { passaggio_abituale: scelto?.utente_id ?? null, ritrovo_abituale: ritrovo },
        });
        if (!(await salva(x.id, { partenza, passaggio_id: null }))) return setMsg('Salvataggio non riuscito: riprova.');
      } else {
        if (x.utente_id && ritrovo !== (x.ritrovo_abituale ?? ''))
          await api(`/api/admin/soci/${x.utente_id}/scheda`, { method: 'POST', body: { ritrovo_abituale: ritrovo } });
        if (!(await salva(x.id, { partenza, passaggio_id: autista || null })))
          return setMsg('Salvataggio non riuscito: riprova.');
      }
      await ricarica();
      chiudi();
    } catch (err) {
      setMsg(messaggioDi(err));
    }
  };
  return (
    <Modale chiudi={chiudi}>
      <h2>Passaggio di {x.nome}</h2>
      <label className="check">
        <input type="checkbox" checked={partenza} onChange={(ev) => setPartenza(ev.target.checked)} /> Va direttamente
        alla partenza
      </label>
      {!partenza && !x.auto && (
        <>
          <label htmlFor="p-autista">Viaggia con</label>
          <select
            id="p-autista"
            value={autista}
            onChange={(ev) => setAutista(ev.target.value ? Number(ev.target.value) : '')}
          >
            <option value="">Scelta automatica</option>
            {autisti.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nome}
              </option>
            ))}
          </select>
          {!!x.utente_id && (
            <fieldset className="scelta">
              <label className="check">
                <input type="radio" name="p-quando" checked={!sempre || conOspite} onChange={() => setSempre(false)} />{' '}
                Solo per questa uscita
              </label>
              <label className="check">
                <input
                  type="radio"
                  name="p-quando"
                  checked={sempre && !conOspite}
                  disabled={conOspite}
                  onChange={() => setSempre(true)}
                />{' '}
                Sempre ({conOspite ? 'solo con un socio' : 'passaggio abituale'})
              </label>
            </fieldset>
          )}
        </>
      )}
      {!!x.utente_id && (
        <>
          <label htmlFor="p-ritrovo">Ritrovo abituale</label>
          <input
            id="p-ritrovo"
            value={ritrovo}
            maxLength={80}
            placeholder="Es. Lucca stadio"
            onChange={(ev) => setRitrovo(ev.target.value)}
          />
        </>
      )}
      {msg && <Messaggio testo={msg} />}
      <div style={{ display: 'flex', gap: '.5rem', marginTop: '1rem' }}>
        <button className="btn" onClick={() => void conferma()}>
          Salva
        </button>
        <button className="btn sec" onClick={chiudi}>
          Annulla
        </button>
      </div>
    </Modale>
  );
}
