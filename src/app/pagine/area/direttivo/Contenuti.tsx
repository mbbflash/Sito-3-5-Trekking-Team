// Pannello del direttivo, Bacheca e documenti: avvisi e documenti dell'area soci.
// Diviso da Direttivo.tsx senza cambiare nulla (change componenti-divisi).
import { type FormEvent } from 'react';
import { useConferma } from '../../../componenti/Conferma';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../api';
import type { Avviso, Documento } from '../../../tipi';
import { avvisaErrore, Stato } from './comuni';

export function Contenuti() {
  const qc = useQueryClient();
  const chiedi = useConferma();
  const a = useQuery({ queryKey: ['avvisi'], queryFn: () => api<Avviso[]>('/api/avvisi') });
  const d = useQuery({ queryKey: ['documenti'], queryFn: () => api<Documento[]>('/api/documenti') });
  const invia = (url: string, chiave: string) => async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const form = ev.currentTarget;
    try {
      await api(url, { method: 'POST', body: Object.fromEntries(new FormData(form)) });
      form.reset();
      await qc.invalidateQueries({ queryKey: [chiave] });
    } catch (e) {
      avvisaErrore(e);
    }
  };
  const elimina = async (url: string, chiave: string, titolo: string) => {
    const ok = await chiedi({
      titolo: `Eliminare "${titolo}"?`,
      testo: 'Sparisce dal sito e non si può recuperare.',
      conferma: 'Elimina',
      pericolo: true,
    });
    if (!ok) return;
    await api(url, { method: 'DELETE' }).catch(avvisaErrore);
    await qc.invalidateQueries({ queryKey: [chiave] });
  };
  const riga = {
    display: 'flex',
    justifyContent: 'space-between',
    gap: '.5rem',
    padding: '.3rem 0',
    borderBottom: '1px solid var(--bordo)',
  };
  return (
    <div className="griglia">
      <div className="card">
        <h3>Nuovo avviso</h3>
        <form onSubmit={invia('/api/admin/avvisi', 'avvisi')}>
          <label htmlFor="a-titolo">Titolo</label>
          <input id="a-titolo" name="titolo" required />
          <label htmlFor="a-testo">Testo</label>
          <textarea id="a-testo" name="testo" required />
          <button className="btn pic" style={{ marginTop: '.6rem' }}>
            Pubblica
          </button>
        </form>
        <h3 style={{ marginTop: '1.2rem' }}>Avvisi pubblicati</h3>
        {!a.data ? (
          <Stato q={a} />
        ) : a.data.length ? (
          a.data.map((x) => (
            <div key={x.id} style={riga}>
              <span>{x.titolo}</span>
              <button
                className="btn sec pic"
                aria-label="Elimina avviso"
                onClick={() => void elimina(`/api/admin/avvisi/${x.id}`, 'avvisi', x.titolo)}
              >
                Elimina
              </button>
            </div>
          ))
        ) : (
          <p className="vuoto-msg">Nessuno.</p>
        )}
      </div>
      <div className="card">
        <h3>Nuovo documento</h3>
        <p className="meta">
          Carica il file su Google Drive (condiviso &quot;chiunque abbia il link&quot;) e incolla qui il link.
        </p>
        <form onSubmit={invia('/api/admin/documenti', 'documenti')}>
          <label htmlFor="d-titolo">Titolo</label>
          <input id="d-titolo" name="titolo" required />
          <label htmlFor="d-cat">Categoria</label>
          <input id="d-cat" name="categoria" list="cats" placeholder="Statuto, Verbali, Moduli…" />
          <datalist id="cats">
            <option>Statuto e regolamento</option>
            <option>Verbali assemblea</option>
            <option>Bilanci</option>
            <option>Moduli</option>
            <option>Sicurezza</option>
          </datalist>
          <label htmlFor="d-url">Link (https)</label>
          <input id="d-url" name="url" type="url" required />
          <button className="btn pic" style={{ marginTop: '.6rem' }}>
            Aggiungi
          </button>
        </form>
        <h3 style={{ marginTop: '1.2rem' }}>Documenti</h3>
        {!d.data ? (
          <Stato q={d} />
        ) : d.data.length ? (
          d.data.map((x) => (
            <div key={x.id} style={riga}>
              <span>
                {x.categoria} · {x.titolo}
              </span>
              <button
                className="btn sec pic"
                aria-label="Elimina documento"
                onClick={() => void elimina(`/api/admin/documenti/${x.id}`, 'documenti', x.titolo)}
              >
                Elimina
              </button>
            </div>
          ))
        ) : (
          <p className="vuoto-msg">Nessuno.</p>
        )}
      </div>
    </div>
  );
}
