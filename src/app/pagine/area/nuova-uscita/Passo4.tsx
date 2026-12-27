// Nuova uscita, passo 4: pagina e anteprima.
// Diviso da NuovaUscita.tsx senza cambiare nulla (change componenti-divisi).
import { quandoApre, romaInUtc } from '../../../../shared/apertura';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import type { Blocco } from '../../../../shared/blocchi';
import { api } from '../../../api';
import { Blocchi } from '../../../componenti/Blocchi';
import { Icona } from '../../../componenti/Icona';
import { dataIt } from '../../../date';
import type { EventoPubblico } from '../../../tipi';
import { daCompletare } from '../editor-util';
import type { Lavoro } from './comuni';

export function Passo4({
  l,
  cambia,
  vai,
  modifica,
}: {
  l: Lavoro;
  cambia: (x: Partial<Lavoro>) => void;
  vai: (n: number) => void;
  modifica: number | null;
}) {
  const [vista, setVista] = useState<'telefono' | 'computer'>('telefono');
  const esistente = useQuery({
    queryKey: ['bozza', modifica],
    queryFn: () => api<{ blocchi: Blocco[] }>(`/api/admin/eventi/${modifica}/bozza`),
    enabled: !!modifica,
  });
  const blocchi = (modifica ? esistente.data?.blocchi : l.pagina) ?? [];
  const mancano = blocchi.filter(daCompletare);
  // i testi da scrivere qui si fissano all'ingresso nel passo: un campo non sparisce mentre lo si completa
  const [daScrivere, setDaScrivere] = useState<number[] | null>(null);
  useEffect(() => {
    if (modifica || daScrivere || !l.pagina?.length) return;
    setDaScrivere(l.pagina.flatMap((b, i) => (daCompletare(b) ? [i] : [])));
  }, [modifica, daScrivere, l.pagina]);
  const scrivi = (i: number, testo: string) =>
    cambia({ pagina: (l.pagina ?? []).map((b, j) => (j === i ? ({ ...b, testo } as Blocco) : b)) });
  const escursione = l.tipo === 'escursione';
  const posti = l.posti ? `${l.posti} posti` : 'posti senza limite';
  const chi = l.aperto_non_soci ? 'aperta a tutti' : 'solo soci';
  const coda = { no: '', soci: ", lista d'attesa per i soci", tutti: ", lista d'attesa per tutti" }[l.lista_attesa];
  const righe: [string, string, string, number][] = [
    ['montagna', 'Uscita', l.titolo + (escursione ? '' : ' (evento)'), 2],
    ['calendario', 'Quando', dataIt(l.data) + (l.ora ? `, ore ${l.ora}` : ''), 2],
    ['luogo', 'Ritrovo', l.ritrovo || 'non indicato', 2],
    ['persone', 'Iscrizioni', `${posti}, ${chi}${coda}`, 3],
    ['orologio', 'Entro', l.scadenza ? dataIt(l.scadenza) : "fino al giorno dell'uscita", 3],
  ];
  // apertura delle iscrizioni (change avvisami-iscrizioni)
  const apre = romaInUtc(l.iscrizioni_dal);
  if (apre) righe.push(['orologio', 'Aprono', quandoApre(apre), 3]);
  if (!escursione && l.prezzo) righe.push(['info', 'Prezzo', `${l.prezzo} €`, 3]);
  const evento: Partial<EventoPubblico> = {
    titolo: l.titolo,
    tipo: l.tipo,
    data: l.data,
    difficolta: l.difficolta || null,
    km: Number(l.km) || null,
    dislivello: Number(l.dislivello) || null,
  };
  return (
    <div className="nu-finale">
      <div>
        <h3 className="nu-domanda">{modifica ? 'Controlla e salva' : 'Quasi fatto: controlla e pubblica'}</h3>
        <p className="meta">
          {modifica
            ? 'Qui sotto i dati che hai cambiato. La pagina si modifica con il suo editor.'
            : "La pagina dell'uscita è già scritta con i dati che hai inserito. Accanto la vedi come la vedranno i soci."}
        </p>
        <dl className="nu-riepilogo">
          {righe.map(([icona, k, v, n]) => (
            <div key={k}>
              <dt>
                <Icona nome={icona} />
                {k}
              </dt>
              <dd>
                <span>{v}</span>
                <button type="button" className="link" aria-label={`Cambia: ${k}`} onClick={() => vai(n)}>
                  Cambia
                </button>
              </dd>
            </div>
          ))}
        </dl>
        {!modifica && !!daScrivere?.length && (
          <div className="nu-completa">
            <h4>
              {mancano.length === 0
                ? 'Testi della pagina completati'
                : mancano.length === 1
                  ? '1 testo da completare nella pagina'
                  : `${mancano.length} testi da completare nella pagina`}
            </h4>
            <p className="meta">
              Scrivi qui sotto al posto dei puntini «…»: la pagina accanto si aggiorna mentre scrivi. Per un elenco,
              inizia la riga con «- ». Puoi anche pubblicare e completarli dopo dall&apos;editor della pagina.
            </p>
            {daScrivere.map((i) => {
              const b = l.pagina?.[i];
              if (!b || (b.tipo !== 'testo' && b.tipo !== 'riquadro')) return null;
              const manca = daCompletare(b);
              const id = `nu-completa-${i}`;
              return (
                <div key={i} className={'nu-campo nu-testo-pagina' + (manca ? ' da-fare' : ' fatto')}>
                  <label htmlFor={id}>
                    {b.nome || 'Testo'}
                    <span className="nu-stato">{manca ? 'da completare' : 'fatto'}</span>
                  </label>
                  <textarea
                    id={id}
                    rows={Math.min(10, Math.max(4, b.testo.split('\n').length + 1))}
                    maxLength={b.tipo === 'testo' ? 6000 : 3000}
                    value={b.testo}
                    onChange={(x) => scrivi(i, x.target.value)}
                  />
                </div>
              );
            })}
          </div>
        )}
        {modifica && mancano.length > 0 && (
          <div className="nu-avviso">
            <b>
              {mancano.length === 1 ? '1 testo da completare' : `${mancano.length} testi da completare`} nella pagina
            </b>
            <ul>
              {blocchi.map((b, i) =>
                daCompletare(b) ? (
                  <li key={i}>
                    <Link to={`/area/direttivo/uscite/${modifica}/pagina?blocco=${i}`}>{b.nome || 'Testo'}</Link>
                  </li>
                ) : null,
              )}
            </ul>
            <span className="meta">Tocca una voce: si apre l&apos;editor della pagina proprio su quel testo.</span>
          </div>
        )}
        {modifica && (
          <Link className="btn sec pic" to={`/area/direttivo/uscite/${modifica}/pagina`}>
            {blocchi.length ? 'Modifica la pagina' : 'Crea la pagina'}
          </Link>
        )}
      </div>
      <div className="nu-anteprima">
        <div className="interruttore" role="radiogroup" aria-label="Vista">
          {(['telefono', 'computer'] as const).map((v) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={vista === v}
              className={vista === v ? 'on' : ''}
              onClick={() => setVista(v)}
            >
              {v === 'telefono' ? 'Telefono' : 'Computer'}
            </button>
          ))}
        </div>
        <div className={'nu-schermo ' + vista} role="region" tabIndex={0} aria-label="Anteprima della pagina">
          <div className="nu-schermo-testa">
            <b>{l.titolo}</b>
            <span>
              {dataIt(l.data)}
              {l.ora ? `, ore ${l.ora}` : ''}
              {l.ritrovo ? `, ritrovo: ${l.ritrovo}` : ''}
            </span>
          </div>
          <div className="nu-schermo-corpo">
            {blocchi.length ? (
              <Blocchi blocchi={blocchi} evento={evento} segna={daCompletare} />
            ) : (
              <p className="meta">Questa uscita non ha ancora una pagina.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
