import { Accorcia } from '../../componenti/MostraTutto';
import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '../../api';
import { Messaggio } from '../../componenti/Pagina';
import { quandoRoma } from '../../date';

// Scheda Registro del direttivo (change strumenti-direttivo, spec registro-direttivo): chi ha cambiato cosa e quando,
// dalla modifica più recente, 100 per pagina. Il testo delle note non c'è mai.

export interface VoceRegistro {
  id: number;
  creato: string;
  azione: string;
  oggetto: string;
  dettaglio: string | null;
  autore: string | null;
}

export const NOME_AZIONE: Record<string, string> = {
  tessera: 'tessera cartacea',
  nota: 'nota modificata',
  abituali: 'ritrovo o passaggio abituale',
  sollecito: 'sollecito di rinnovo',
  conferma: 'partecipazione confermata',
  confermato: 'partecipazione confermata',
  nota_iscritto: "nota sull'iscritto",
  disdetto: 'disdetta',
  auto: 'auto e passaggi',
  stato_uscita: "stato dell'uscita",
  foglio_statistiche: 'righe nel foglio statistiche',
  importazione: 'importazione dalla vecchia app',
  vecchia_app: 'dalla vecchia app',
  pagina: 'pagina del sito',
  aics: 'assicurazione AICS',
  richiesta_dati: 'richiesta sui dati gestita',
  rinnovo: 'rinnovo della tessera',
  foto: 'foto eliminata',
  // registro presenze (change registro-presenze)
  presenza: 'presenza',
  presenze: 'registro presenze',
  badge: 'badge speciale',
  riconoscimento: 'badge o punti a un socio',
  obiettivi: 'obiettivi del gruppo',
  proposta: 'idea dei soci',
  // password, collegamento Google, ruoli, unione dei doppioni (change accessi-robusti)
  account: 'account del socio',
  // numero ed esito, mai codice fiscale né importo (change ricevute-direttivo)
  ricevuta: 'ricevuta',
  paypal: 'conto PayPal',
};

/** Voce della vecchia app senza account abbinato: chi ha agito è in fondo al dettaglio, dopo " · di ". */
function chiEDettaglio(v: VoceRegistro): { chi: string; dettaglio: string } {
  const d = v.dettaglio ?? '';
  if (v.autore) return { chi: v.autore, dettaglio: d };
  if (v.azione !== 'vecchia_app') return { chi: 'account cancellato', dettaglio: d };
  const m = /^(.*) · di (.+)$/.exec(d);
  return m ? { chi: m[2] ?? '', dettaglio: m[1] ?? '' } : { chi: 'vecchia app', dettaglio: d };
}

export function Registro() {
  const [pagina, setPagina] = useState(1);
  const q = useQuery({
    queryKey: ['registro', pagina],
    queryFn: () =>
      api<{ voci: VoceRegistro[]; altre: boolean; pagina: number }>(`/api/admin/registro?pagina=${pagina}`),
    placeholderData: keepPreviousData,
  });
  if (q.isPending) return <p className="meta">Caricamento…</p>;
  if (q.isError) return <Messaggio testo={q.error.message} />;
  const { voci, altre } = q.data;
  return (
    <div className="card">
      <h3>Registro delle modifiche</h3>
      <p className="meta">
        Tessere, note, solleciti, conferme, disdette, auto e stato delle uscite cambiati dal direttivo. Le voci restano
        24 mesi; il testo delle note non viene mai salvato qui.
      </p>
      {voci.length === 0 ? (
        <p className="meta">Ancora nessuna modifica.</p>
      ) : (
        <div className="scorri">
          <Accorcia n={voci.length} cosa="modifiche">
            <table className="tabella-schede" data-testid="registro">
              <thead>
                <tr>
                  <th>Quando</th>
                  <th>Chi</th>
                  <th>Cosa</th>
                  <th>Su</th>
                  <th>Dettaglio</th>
                </tr>
              </thead>
              <tbody>
                {voci.map((v) => {
                  const { chi, dettaglio } = chiEDettaglio(v);
                  return (
                    <tr key={v.id}>
                      <td data-etichetta="Quando">{quandoRoma(v.creato)}</td>
                      <td data-etichetta="Chi">{chi}</td>
                      <td data-etichetta="Cosa">{NOME_AZIONE[v.azione] ?? v.azione}</td>
                      <td data-etichetta="Su">{v.oggetto}</td>
                      <td data-etichetta="Dettaglio">{dettaglio}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Accorcia>
        </div>
      )}
      {(pagina > 1 || altre) && (
        <div style={{ display: 'flex', gap: '.6rem', alignItems: 'center', marginTop: '.8rem' }}>
          <button type="button" className="btn sec" disabled={pagina === 1} onClick={() => setPagina(pagina - 1)}>
            Più recenti
          </button>
          <span className="meta">Pagina {pagina}</span>
          <button type="button" className="btn sec" disabled={!altre} onClick={() => setPagina(pagina + 1)}>
            Meno recenti
          </button>
        </div>
      )}
    </div>
  );
}
