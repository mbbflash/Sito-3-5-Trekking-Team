// Strumenti del direttivo sull'elenco soci (change strumenti-direttivo, gruppo 2): stato della tessera, cruscotto,
import { useFunzione } from '../../query';
// filtri e ordinamento, CSV, sollecito di gruppo e scheda del socio con contatti, curriculum, tessera cartacea,
// nota interna, abituali e solleciti. Nessun dato resta sul dispositivo: tutto arriva dalle API /api/admin/.

import { RiconoscimentiSocio } from './GiocoDirettivo';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useConferma } from '../../componenti/Conferma';
import { cellaCsv } from '../../../shared/csv';
import {
  dataIt,
  messaggioSollecito,
  NOME_CANALE,
  OGGETTO_SOLLECITO,
  postaInCcn,
  TESTO_SOLLECITO_GRUPPO,
  type CanaleSollecito,
} from '../../../shared/solleciti';
import { normalizzaTelefono } from '../../../shared/telefono';
import { daSollecitare, statoTessera, type EsitoTessera } from '../../../shared/tessera';
import { oggiRoma } from '../../../shared/testo';
import { api, ErroreApi } from '../../api';
import { Messaggio, Modale } from '../../componenti/Pagina';
import type { Socio } from '../../tipi';

export type FiltroStato = 'non_scadute' | 'attiva' | 'in_scadenza' | 'scaduta' | 'da_sollecitare' | 'tutti';
export type FiltroCartacea = '' | 'da_preparare' | 'da_consegnare' | 'consegnata';
export type Ordine = 'nome' | 'numero' | 'scadenza' | 'stato' | 'sollecito';

export const ETICHETTA_STATO: Record<EsitoTessera['stato'], string> = {
  attiva: 'Attiva',
  in_scadenza: 'In scadenza',
  scaduta: 'Scaduta',
};

/** Stato della tessera di un socio, calcolato oggi a Roma. */
export const tesseraDi = (x: Socio, oggi = oggiRoma()): EsitoTessera =>
  statoTessera({ scadenza: x.scadenza ?? null, quota_anno: x.quota_anno }, oggi);
export const daSollecitareSocio = (x: Socio, oggi = oggiRoma()): boolean =>
  !!x.attivo &&
  daSollecitare({ scadenza: x.scadenza ?? null, quota_anno: x.quota_anno }, x.sollecito_data ?? null, oggi);

export function BadgeTessera({ t }: { t: EsitoTessera }) {
  return (
    <span className={`tag stato-${t.stato}`}>
      {ETICHETTA_STATO[t.stato]}
      {t.giorni !== null && t.stato !== 'attiva' ? ` · ${t.giorni} gg` : ''}
    </span>
  );
}

/** Data di scadenza da mostrare, con l'etichetta "provvisoria" quando manca nel Libro Soci. */
export function Scadenza({ t }: { t: EsitoTessera }) {
  if (!t.scadenza) return <span className="meta">—</span>;
  return (
    <>
      {dataIt(t.scadenza)}
      {t.provvisoria && (
        <>
          {' '}
          <span className="tag terra" title="Manca la data di scadenza nel Libro Soci">
            provvisoria
          </span>
        </>
      )}
    </>
  );
}

const cartacea = (x: Socio): FiltroCartacea =>
  x.tessera_consegnata ? 'consegnata' : x.tessera_preparata ? 'da_consegnare' : 'da_preparare';
export const ETICHETTA_CARTACEA: Record<Exclude<FiltroCartacea, ''>, string> = {
  da_preparare: 'Da preparare',
  da_consegnare: 'Preparata, da consegnare',
  consegnata: 'Consegnata',
};

export interface Filtri {
  cerca: string;
  stato: FiltroStato;
  tipo: string;
  cartacea: FiltroCartacea;
}
export const FILTRI_INIZIALI: Filtri = { cerca: '', stato: 'tutti', tipo: '', cartacea: '' };

/** Soci che passano ricerca e filtri (stato, tipo, tessera cartacea); il metodo di accesso lo filtra Direttivo.tsx. */
export function filtraSoci(lista: Socio[], f: Filtri, oggi = oggiRoma()): Socio[] {
  const q = f.cerca.trim().toLowerCase();
  const cifre = q.replace(/\D/g, '');
  return lista.filter((x) => {
    if (q) {
      const testo =
        `${x.nome} ${x.cognome} ${x.cognome} ${x.nome} ${x.email} ${(x.email_altre ?? []).join(' ')} ${x.numero_tessera ?? ''}`.toLowerCase();
      const tel = (x.telefono ?? '').replace(/\D/g, '');
      if (!testo.includes(q) && !(cifre.length >= 3 && tel.includes(cifre))) return false;
    }
    if (f.tipo && x.tessera !== f.tipo) return false;
    if (f.cartacea && cartacea(x) !== f.cartacea) return false;
    if (f.stato === 'tutti') return true;
    if (!x.attivo) return false;
    const s = tesseraDi(x, oggi).stato;
    if (f.stato === 'non_scadute') return s !== 'scaduta';
    if (f.stato === 'da_sollecitare') return daSollecitareSocio(x, oggi);
    return s === f.stato;
  });
}

const PESO_STATO = { scaduta: 0, in_scadenza: 1, attiva: 2 } as const;
export function ordinaSoci(lista: Socio[], o: Ordine, verso: 1 | -1, oggi = oggiRoma()): Socio[] {
  const chiave = (x: Socio): string | number => {
    if (o === 'numero') return Number(x.numero_tessera ?? '') || Number.MAX_SAFE_INTEGER;
    if (o === 'scadenza') return tesseraDi(x, oggi).scadenza ?? '9999';
    if (o === 'stato') return PESO_STATO[tesseraDi(x, oggi).stato];
    if (o === 'sollecito') return x.sollecito_data ?? '';
    return `${x.cognome} ${x.nome}`.toLowerCase();
  };
  return [...lista].sort((a, b) => {
    const ka = chiave(a);
    const kb = chiave(b);
    return (ka < kb ? -1 : ka > kb ? 1 : 0) * verso;
  });
}

/** CSV dei soci filtrati (separatore ;, BOM UTF-8) con stato, spunte, nota e ultimo sollecito. */
export function csvSoci(lista: Socio[], oggi = oggiRoma()): string {
  const righe = lista.map((x) => {
    const t = tesseraDi(x, oggi);
    return [
      x.numero_tessera ?? '',
      x.cognome,
      x.nome,
      x.email,
      x.telefono ?? '',
      x.tessera,
      t.scadenza ? dataIt(t.scadenza) + (t.provvisoria ? ' (provvisoria)' : '') : '',
      ETICHETTA_STATO[t.stato],
      x.tessera_preparata ? 'sì' : 'no',
      x.tessera_consegnata ? 'sì' : 'no',
      (x.nota ?? '').replace(/\n/g, ' '),
      x.sollecito_data
        ? `${dataIt(x.sollecito_data.slice(0, 10))} ${NOME_CANALE[x.sollecito_canale as CanaleSollecito] ?? ''}`.trim()
        : '',
    ]
      .map(cellaCsv)
      .join(';');
  });
  return (
    '﻿' +
    'Tessera n°;Cognome;Nome;Email;Telefono;Tipo;Scadenza;Stato;Preparata;Consegnata;Nota;Ultimo sollecito\n' +
    righe.join('\n')
  );
}

/** Contatori dei soci attivi; un clic applica il filtro. */
export function Cruscotto({
  lista,
  scegli,
  attivo,
}: {
  lista: Socio[];
  scegli: (s: FiltroStato) => void;
  attivo: FiltroStato;
}) {
  const oggi = oggiRoma();
  const attivi = lista.filter((x) => x.attivo);
  const conta = (s: EsitoTessera['stato']) => attivi.filter((x) => tesseraDi(x, oggi).stato === s).length;
  const voci: [FiltroStato, string, number][] = [
    ['tutti', 'Soci attivi', attivi.length],
    ['attiva', 'Attive', conta('attiva')],
    ['in_scadenza', 'In scadenza', conta('in_scadenza')],
    ['scaduta', 'Scadute', conta('scaduta')],
    ['da_sollecitare', 'Da sollecitare', attivi.filter((x) => daSollecitareSocio(x, oggi)).length],
  ];
  return (
    <div className="cruscotto" data-testid="cruscotto-soci">
      {voci.map(([f, t, n]) => (
        <button
          key={f}
          type="button"
          className={'contatore' + (attivo === f ? ' scelto' : '') + ` contatore-${f}`}
          aria-pressed={attivo === f}
          onClick={() => scegli(f)}
        >
          <b>{n}</b>
          <span>{t}</span>
        </button>
      ))}
    </div>
  );
}

/** Avviso dei soci attivi senza data di scadenza nel Libro Soci (spec sincronizzazione-soci). */
export function AvvisoSenzaScadenza({ lista }: { lista: Socio[] }) {
  const senza = lista.filter((x) => x.attivo && !x.scadenza);
  if (!senza.length) return null;
  return (
    <p className="msg attenzione" data-testid="senza-scadenza">
      {senza.length === 1 ? '1 socio' : `${senza.length} soci`} senza data di scadenza nel Libro Soci: aggiungila nel
      foglio ({senza.map((x) => (x.numero_tessera ? `n° ${x.numero_tessera}` : `${x.nome} ${x.cognome}`)).join(', ')}).
      Intanto vale il 31 dicembre dell&apos;anno di quota.
    </p>
  );
}

/** "1 socio con la data di tesseramento non leggibile nel Libro Soci" (change quota-in-regola). */
export const testoSenzaQuota = (n: number): string =>
  `${n === 1 ? '1 socio' : `${n} soci`} con la data di tesseramento non leggibile nel Libro Soci`;

export function AvvisoSenzaQuota({ lista }: { lista: Socio[] }) {
  const senza = lista.filter((x) => x.attivo && x.socio !== 0 && x.quota_anno == null);
  if (!senza.length) return null;
  return (
    <p className="msg attenzione" data-testid="senza-quota">
      {testoSenzaQuota(senza.length)} (
      {senza.map((x) => (x.numero_tessera ? `n° ${x.numero_tessera}` : `${x.nome} ${x.cognome}`)).join(', ')}):
      controllala nel foglio. Intanto lo stato della quota segue la data di scadenza.
    </p>
  );
}

async function registraSollecito(id: number, canale: Exclude<CanaleSollecito, 'email_gruppo'>): Promise<void> {
  await api(`/api/admin/soci/${id}/solleciti`, { method: 'POST', body: { canale } });
}

/** Copia negli appunti; false se il browser non lo permette. */
export async function copia(t: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(t);
    return true;
  } catch {
    return false;
  }
}

/** Email di gruppo in CCN ai soci mostrati; dopo l'apertura della posta chiede conferma prima di registrare. */
export function SollecitoGruppo({ soci, fatto }: { soci: Socio[]; fatto: () => Promise<unknown> }) {
  const chiedi = useConferma();
  const [msg, setMsg] = useState('');
  const conEmail = soci.filter((x) => x.email.includes('@'));
  if (!conEmail.length) return null;
  const invia = async () => {
    const p = postaInCcn(
      conEmail.map((x) => x.email),
      OGGETTO_SOLLECITO,
      TESTO_SOLLECITO_GRUPPO,
    );
    if (p.daCopiare) {
      const ok = await copia(p.indirizzi.join(', '));
      setMsg(
        ok
          ? `${p.indirizzi.length} indirizzi copiati: incollali in CCN.`
          : 'Gli indirizzi sono troppi per un link: copiali dalla colonna Email.',
      );
    }
    window.location.href = p.href;
    window.setTimeout(async () => {
      const ok = await chiedi({
        titolo: "Hai inviato l'email?",
        testo: `Se sì, segno ${conEmail.length} soci come sollecitati via email.`,
        conferma: 'Sì, segna i solleciti',
      });
      if (!ok) return;
      void api('/api/admin/solleciti/gruppo', { method: 'POST', body: { ids: conEmail.map((x) => x.id) } })
        .then(() => setMsg(`Registrati ${conEmail.length} solleciti.`))
        .then(fatto)
        .catch((e: unknown) => setMsg(e instanceof ErroreApi ? e.message : 'Errore di rete'));
    }, 900);
  };
  return (
    <>
      <button type="button" className="btn pic" onClick={() => void invia()}>
        Sollecita rinnovo via email ({conEmail.length})
      </button>
      {msg && <Messaggio testo={msg} ok />}
    </>
  );
}

interface UscitaCurriculum {
  id: number;
  titolo: string;
  data: string;
}

/** Scheda del socio per il direttivo. */
export function SchedaSocio({ x, tutti, chiudi }: { x: Socio; tutti: Socio[]; chiudi: () => void }) {
  const qc = useQueryClient();
  const oggi = oggiRoma();
  const t = tesseraDi(x, oggi);
  // badge speciali e punti (change livelli-badge-sfide)
  const gioco = useFunzione('gioco');
  const curriculum = useQuery({
    queryKey: ['admin', 'curriculum', x.id],
    queryFn: () =>
      api<{
        uscite: UscitaCurriculum[];
        foglio?: {
          configurato: boolean;
          presenze: { data: string; nome: string }[];
          ore: number;
          km: number;
          disl: number;
        };
        /** contatto di emergenza indicato dal socio nel Profilo (change area-socio-arricchita) */
        emergenza?: { nome: string | null; telefono: string } | null;
      }>(`/api/admin/soci/${x.id}/curriculum`),
  });
  const [nota, setNota] = useState(x.nota ?? '');
  const [ritrovo, setRitrovo] = useState(x.ritrovo_abituale ?? '');
  // spunte aggiornate subito sullo schermo; la regola preparata/consegnata è la stessa del server
  const [carta, setCarta] = useState({ preparata: !!x.tessera_preparata, consegnata: !!x.tessera_consegnata });
  const spunta = (campo: 'preparata' | 'consegnata', v: boolean) => {
    const nuovo =
      campo === 'consegnata'
        ? { preparata: v || carta.preparata, consegnata: v }
        : { preparata: v, consegnata: v && carta.consegnata };
    setCarta(nuovo);
    void salva({ [`tessera_${campo}`]: v });
  };
  const [messaggio, setMessaggio] = useState(() =>
    messaggioSollecito(
      {
        nome: x.nome,
        numero_tessera: x.numero_tessera ?? null,
        scadenza: x.scadenza ?? null,
        quota_anno: x.quota_anno,
      },
      oggi,
    ),
  );
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const aggiorna = () => qc.invalidateQueries({ queryKey: ['admin', 'soci'] });
  const salva = async (body: Record<string, unknown>, fatto = 'Salvato.') => {
    try {
      await api(`/api/admin/soci/${x.id}/scheda`, { method: 'POST', body });
      setMsg({ testo: fatto, ok: true });
      await aggiorna();
    } catch (e) {
      setMsg({ testo: e instanceof ErroreApi ? e.message : 'Errore di rete' });
    }
  };
  const sollecita = async (canale: Exclude<CanaleSollecito, 'email_gruppo'>) => {
    try {
      await registraSollecito(x.id, canale);
      setMsg({ testo: `Sollecito registrato (${NOME_CANALE[canale]}).`, ok: true });
      await aggiorna();
    } catch (e) {
      setMsg({ testo: e instanceof ErroreApi ? e.message : 'Errore di rete' });
    }
  };
  const tel = normalizzaTelefono(x.telefono);
  const testoUrl = encodeURIComponent(messaggio);
  const autisti = tutti.filter((a) => a.attivo && a.id !== x.id);
  const ultimo = x.sollecito_data
    ? `Ultimo sollecito: ${dataIt(x.sollecito_data.slice(0, 10))} via ${
        NOME_CANALE[x.sollecito_canale as CanaleSollecito] ?? x.sollecito_canale ?? ''
      }${x.sollecito_autore ? ` da ${x.sollecito_autore}` : ''}`
    : 'Nessun sollecito registrato.';
  return (
    <Modale chiudi={chiudi}>
      <div className="scheda-socio" data-testid="scheda-socio">
        <h2>
          {x.nome} {x.cognome}
        </h2>
        <p className="meta">
          {x.numero_tessera ? `Tessera n° ${x.numero_tessera} · ` : ''}
          {x.tessera} · scadenza <Scadenza t={t} /> <BadgeTessera t={t} />
        </p>
        <p>
          {x.email}
          {x.telefono ? ` · ${x.telefono}` : ''}
        </p>
        <div className="azioni-contatto">
          {x.telefono && (
            <a className="btn sec pic" href={`tel:${x.telefono.replace(/[^\d+]/g, '')}`}>
              Chiama
            </a>
          )}
          {tel && (
            <a className="btn sec pic" href={`https://wa.me/${tel}`} target="_blank" rel="noopener">
              WhatsApp
            </a>
          )}
          {tel && (
            <a className="btn sec pic" href={`https://t.me/+${tel}`} target="_blank" rel="noopener">
              Telegram
            </a>
          )}
          <a className="btn sec pic" href={`mailto:${encodeURIComponent(x.email)}`}>
            Email
          </a>
        </div>
        {curriculum.data?.emergenza && (
          <p data-testid="emergenza-scheda">
            Contatto di emergenza: {curriculum.data.emergenza.nome ? `${curriculum.data.emergenza.nome}, ` : ''}
            {curriculum.data.emergenza.telefono}{' '}
            <a className="btn sec pic" href={`tel:${curriculum.data.emergenza.telefono.replace(/[^\d+]/g, '')}`}>
              Chiama
            </a>
          </p>
        )}
        <details open={t.stato !== 'attiva'} className="pannello-sollecito">
          <summary>Sollecita rinnovo</summary>
          <p className="meta" data-testid="ultimo-sollecito">
            {ultimo}
          </p>
          <label htmlFor="s-testo">Messaggio (modificabile)</label>
          <textarea id="s-testo" rows={9} value={messaggio} onChange={(e) => setMessaggio(e.target.value)} />
          <div className="azioni-contatto">
            {tel && (
              <a
                className="btn pic"
                href={`https://wa.me/${tel}?text=${testoUrl}`}
                target="_blank"
                rel="noopener"
                onClick={() => void sollecita('whatsapp')}
              >
                Invia su WhatsApp
              </a>
            )}
            {tel && (
              <a
                className="btn pic"
                href={`https://t.me/+${tel}`}
                target="_blank"
                rel="noopener"
                onClick={() => {
                  // Telegram non permette di precompilare il testo: si copia e si incolla nella chat
                  void copia(messaggio);
                  void sollecita('telegram');
                }}
              >
                Telegram (testo copiato)
              </a>
            )}
            <a
              className="btn pic"
              href={`mailto:${encodeURIComponent(x.email)}?subject=${encodeURIComponent(OGGETTO_SOLLECITO)}&body=${testoUrl}`}
              onClick={() => void sollecita('email')}
            >
              Email
            </a>
            <button
              type="button"
              className="btn sec pic"
              onClick={() =>
                void copia(messaggio).then((ok) =>
                  setMsg(ok ? { testo: 'Testo copiato.', ok: true } : { testo: 'Copia non riuscita.' }),
                )
              }
            >
              Copia testo
            </button>
            <button type="button" className="btn sec pic" onClick={() => void sollecita('voce')}>
              Segna come sollecitato
            </button>
          </div>
        </details>
        {gioco && <RiconoscimentiSocio id={x.id} nome={x.nome} />}
        <h3>Tessera cartacea</h3>
        <label className="spunta">
          <input type="checkbox" checked={carta.preparata} onChange={(e) => spunta('preparata', e.target.checked)} />{' '}
          Preparata
        </label>{' '}
        <label className="spunta">
          <input type="checkbox" checked={carta.consegnata} onChange={(e) => spunta('consegnata', e.target.checked)} />{' '}
          Consegnata
        </label>
        <h3>Nota del direttivo</h3>
        <p className="meta">Visibile solo al direttivo.</p>
        <textarea
          aria-label="Nota del direttivo"
          rows={3}
          maxLength={1000}
          value={nota}
          onChange={(e) => setNota(e.target.value)}
        />
        <button
          type="button"
          className="btn pic"
          disabled={nota === (x.nota ?? '')}
          onClick={() => void salva({ nota }, 'Nota salvata.')}
        >
          Salva nota
        </button>
        <h3>Auto per le uscite</h3>
        <div className="riga">
          <div>
            <label htmlFor="s-ritrovo">Ritrovo abituale</label>
            <input
              id="s-ritrovo"
              maxLength={80}
              value={ritrovo}
              onChange={(e) => setRitrovo(e.target.value)}
              onBlur={() => ritrovo !== (x.ritrovo_abituale ?? '') && void salva({ ritrovo_abituale: ritrovo })}
            />
          </div>
          <div>
            <label htmlFor="s-passaggio">Passaggio abituale con</label>
            <select
              id="s-passaggio"
              value={x.passaggio_abituale ?? ''}
              onChange={(e) => void salva({ passaggio_abituale: e.target.value || null })}
            >
              <option value="">nessuno</option>
              {autisti.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.cognome} {a.nome}
                </option>
              ))}
            </select>
          </div>
        </div>
        <h3>Uscite fatte</h3>
        {!curriculum.data ? (
          <p className="meta">{curriculum.isError ? 'Curriculum non disponibile.' : 'Caricamento…'}</p>
        ) : curriculum.data.uscite.length === 0 ? (
          <p className="meta">Nessuna uscita sul sito.</p>
        ) : (
          <>
            <p>
              <b>{curriculum.data.uscite.length}</b> uscite sul sito
            </p>
            <ul data-testid="curriculum">
              {curriculum.data.uscite.map((u) => (
                <li key={u.id}>
                  {dataIt(u.data)} · {u.titolo}
                </li>
              ))}
            </ul>
          </>
        )}
        {curriculum.data?.foglio?.configurato && (
          <div data-testid="curriculum-foglio">
            <p>
              <b>{curriculum.data.foglio.presenze.length}</b> presenze nel foglio statistiche ·{' '}
              {Math.round(curriculum.data.foglio.km)} km · {Math.round(curriculum.data.foglio.disl)} m di dislivello ·{' '}
              {Math.round(curriculum.data.foglio.ore)} ore
            </p>
            <details>
              <summary>Elenco delle presenze</summary>
              <ul>
                {curriculum.data.foglio.presenze.map((p, i) => (
                  <li key={i}>
                    {p.data ? dataIt(p.data) : '—'} · {p.nome}
                  </li>
                ))}
              </ul>
            </details>
          </div>
        )}
        {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
        <p style={{ marginTop: '1rem' }}>
          <button type="button" className="btn sec" onClick={chiudi}>
            Chiudi
          </button>
        </p>
      </div>
    </Modale>
  );
}
