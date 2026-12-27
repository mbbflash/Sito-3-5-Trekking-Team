import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ErroreApi, SERVE_RETE } from '../../api';
import { useConferma } from '../../componenti/Conferma';
import { Messaggio, Modale } from '../../componenti/Pagina';
import { dataIt } from '../../date';
import { useFunzione } from '../../query';
import { IMPORTI } from '../../../shared/ricevute';
import {
  LIMITI_RICEVUTA,
  MEZZI,
  NOME_MEZZO,
  NOME_TIPO,
  annoSociale,
  centesimi,
  euro,
  nomeFileRicevuta,
  oggiRoma,
  type MezzoPagamento,
  type RicevutaElenco,
  type TipoRicevuta,
} from '../../../shared/ricevute-doc';
import { normalizzaCodiceFiscale } from '../../../shared/codice-fiscale';
import type { Tessera } from '../../../shared/tipi';
import type { Socio } from '../../tipi';

// Ricevute di erogazione liberale e di quota emesse a mano dal direttivo (change ricevute-direttivo, spec ricevute).
// Guide web moderne: forms (etichette sopra i campi, fieldset con legend per le scelte, inputmode e autocomplete),
// required-field-feedback e validate-input-after-interaction (:user-invalid, errori solo dopo l'interazione),
// accessible-error-announcement (aria-invalid allineato, errore collegato al campo, focus sul primo campo sbagliato),
// accessibility (esito dell'invio in role="status"). La finestra è la Modale comune, un <dialog> nativo.

interface Impostazioni {
  presidente: string;
  delibera: string;
  firma: boolean;
}
interface Elenco {
  anno: number;
  anni: number[];
  ricevute: RicevutaElenco[];
  impostazioni: Impostazioni;
  oggi: string;
}
interface DatiSocio {
  id: number;
  nome: string;
  cognome: string;
  numero_tessera: string | null;
  tessera: Tessera;
  codice_fiscale: string | null;
  indirizzo: string | null;
  avviso: string | null;
}
interface Precompilato {
  tipo: TipoRicevuta;
  socio?: number;
  tessera?: Tessera;
}

const messaggioDi = (e: unknown) => (e instanceof ErroreApi ? e.message : SERVE_RETE);

/** POST che risponde con un PDF; se il server rifiuta, l'errore con il campo da correggere. */
async function chiediPdf(url: string, body: unknown): Promise<Blob> {
  let r: Response;
  try {
    r = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      credentials: 'same-origin',
    });
  } catch {
    throw new ErroreCampo(SERVE_RETE, 0);
  }
  if (r.ok) return r.blob();
  const d = (await r.json().catch(() => ({}))) as { errore?: string; campo?: string };
  throw new ErroreCampo(d.errore ?? 'Errore di rete', r.status, d.campo);
}

/** POST JSON con il campo dell'errore, come lo manda il Worker. */
async function inviaJson<T>(url: string, body: unknown, method = 'POST'): Promise<T> {
  let r: Response;
  try {
    r = await fetch(url, {
      method,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      credentials: 'same-origin',
    });
  } catch {
    throw new ErroreCampo(SERVE_RETE, 0);
  }
  const d = (await r.json().catch(() => ({}))) as T & { errore?: string; campo?: string };
  if (!r.ok) throw new ErroreCampo(d.errore ?? 'Errore di rete', r.status, d.campo);
  return d;
}

/** Scarica il PDF di una ricevuta con un link temporaneo: funziona anche nell'anteprima con dati finti. */
async function scaricaPdf(id: number, numero: string): Promise<void> {
  let r: Response;
  try {
    r = await fetch(`/api/admin/ricevute/${id}/pdf`, { credentials: 'same-origin' });
  } catch {
    throw new ErroreCampo(SERVE_RETE, 0);
  }
  if (!r.ok) {
    const d = (await r.json().catch(() => ({}))) as { errore?: string };
    throw new ErroreCampo(d.errore ?? 'Ricevuta non trovata.', r.status);
  }
  const url = URL.createObjectURL(await r.blob());
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeFileRicevuta(numero);
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

class ErroreCampo extends ErroreApi {
  constructor(
    messaggio: string,
    stato: number,
    readonly campo?: string,
  ) {
    super(messaggio, stato);
  }
}

export function RicevuteDirettivo() {
  const accesa = useFunzione('ricevute');
  const qc = useQueryClient();
  const chiedi = useConferma();
  const [anno, setAnno] = useState<number | null>(null);
  const [aperto, setAperto] = useState<Precompilato | null>(null);
  const [esito, setEsito] = useState<{ testo: ReactNode; ok?: boolean } | null>(null);
  const [cerca, setCerca] = useSearchParams();
  const q = useQuery({
    queryKey: ['admin', 'ricevute', anno],
    queryFn: () => api<Elenco>(`/api/admin/ricevute${anno ? `?anno=${anno}` : ''}`),
    enabled: accesa,
  });

  // "Prepara ricevuta" dai rinnovi: apre il modulo della quota con il socio già scelto, senza emettere
  useEffect(() => {
    const socio = Number(cerca.get('socio'));
    if (!socio) return;
    const t = cerca.get('tessera');
    setAperto({ tipo: 'quota', socio, tessera: t === 'sostenitore' ? 'sostenitore' : 'partecipante' });
    setCerca({}, { replace: true });
  }, [cerca, setCerca]);

  if (!accesa)
    return (
      <div className="card">
        <h3>Ricevute</h3>
        <p className="meta">
          La funzione è spenta. Si accende in Sito &gt; Pagine, riquadro &quot;Funzioni del sito&quot;, alla voce
          &quot;Ricevute di donazione e di quota&quot;.
        </p>
      </div>
    );
  if (q.isError) return <Messaggio testo={q.error.message} />;
  if (!q.data) return <p className="meta">Caricamento…</p>;
  const d = q.data;
  const aggiorna = () => qc.invalidateQueries({ queryKey: ['admin', 'ricevute'] });

  const scarica = async (x: RicevutaElenco) => {
    try {
      await scaricaPdf(x.id, x.numero);
    } catch (e) {
      setEsito({ testo: messaggioDi(e) });
    }
  };

  const annulla = async (x: RicevutaElenco) => {
    let motivo = '';
    const ok = await chiedi({
      titolo: `Annullare la ricevuta ${x.numero}?`,
      testo:
        'Il numero resta usato e la ricevuta resta nell’elenco come annullata; il PDF riscaricato porterà la scritta ANNULLATA. Per correggere un errore, dopo emetti una ricevuta nuova.',
      dettagli: (
        <>
          <label htmlFor="ric-motivo">Motivo (obbligatorio)</label>
          <input
            id="ric-motivo"
            maxLength={LIMITI_RICEVUTA.motivo}
            required
            autoComplete="off"
            onChange={(e) => (motivo = e.target.value)}
          />
        </>
      ),
      conferma: 'Annulla la ricevuta',
      pericolo: true,
    });
    if (!ok) return;
    try {
      await inviaJson(`/api/admin/ricevute/${x.id}/annulla`, { motivo });
      setEsito({ testo: `Ricevuta ${x.numero} annullata.`, ok: true });
    } catch (e) {
      setEsito({ testo: messaggioDi(e) });
    }
    await aggiorna();
  };

  return (
    <>
      <div className="card">
        <div className="ricevute-testa">
          <h3>Ricevute</h3>
          <div className="ricevute-comandi">
            <label htmlFor="ric-anno" className="solo-lettori">
              Anno
            </label>
            <select id="ric-anno" value={d.anno} onChange={(e) => setAnno(Number(e.target.value))}>
              {d.anni.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
            <button type="button" className="btn" onClick={() => setAperto({ tipo: 'donazione' })}>
              Nuova ricevuta
            </button>
          </div>
        </div>
        <p className="meta">
          Ricevute delle erogazioni liberali (serie D) e delle quote associative (serie A), numerate da 01 ogni anno.
          Una ricevuta emessa non si modifica: se c’è un errore si annulla e se ne emette un’altra.
        </p>
        <div role="status">{esito && <div className={`msg ${esito.ok ? 'ok' : 'err'}`}>{esito.testo}</div>}</div>
        {!d.impostazioni.presidente && (
          <Messaggio testo='Prima di emettere scrivi il nome del presidente qui sotto, in "Firma e presidente".' />
        )}
        {d.ricevute.length === 0 ? (
          <p className="vuoto-msg">Nessuna ricevuta nel {d.anno}.</p>
        ) : (
          <table className="tabella-schede tabella-ricevute">
            <thead>
              <tr>
                <th scope="col">Numero</th>
                <th scope="col">Tipo</th>
                <th scope="col">Intestata a</th>
                <th scope="col">Importo</th>
                <th scope="col">Emessa</th>
                <th scope="col">Stato</th>
                <th scope="col">
                  <span className="solo-lettori">Azioni</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {d.ricevute.map((x) => (
                <tr key={x.id} data-testid="ricevuta" className={x.annullata ? 'annullata' : undefined}>
                  <td data-etichetta="Numero">
                    <strong>{x.numero}</strong>
                  </td>
                  <td data-etichetta="Tipo">{NOME_TIPO[x.tipo]}</td>
                  <td data-etichetta="Intestata a">
                    {x.nome} {x.cognome}
                  </td>
                  <td data-etichetta="Importo">
                    {euro(x.importo_cent)}
                    <span className="meta"> · {NOME_MEZZO[x.mezzo].toLowerCase()}</span>
                  </td>
                  <td data-etichetta="Emessa">
                    {dataIt(x.emessa)}
                    {x.emessa_da_nome && <span className="meta"> da {x.emessa_da_nome}</span>}
                  </td>
                  <td data-etichetta="Stato">
                    {x.annullata ? (
                      <span className="tag terra" title={x.motivo ?? undefined}>
                        annullata
                      </span>
                    ) : (
                      <span className="tag dato">valida</span>
                    )}
                    {x.annullata && x.motivo && <span className="meta ricevuta-motivo">{x.motivo}</span>}
                  </td>
                  <td className="azioni-ricevuta">
                    <button type="button" className="btn sec pic" onClick={() => void scarica(x)}>
                      Scarica PDF<span className="solo-lettori"> della ricevuta {x.numero}</span>
                    </button>
                    {!x.annullata && (
                      <button type="button" className="btn sec pic" onClick={() => void annulla(x)}>
                        Annulla<span className="solo-lettori"> la ricevuta {x.numero}</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <FirmaPresidente imp={d.impostazioni} aggiorna={aggiorna} />
      {aperto && (
        <ModuloRicevuta
          iniziale={aperto}
          oggi={d.oggi}
          chiudi={() => setAperto(null)}
          emessa={(r) => {
            setAperto(null);
            setEsito({
              ok: true,
              testo: (
                <>
                  Ricevuta {r.numero} emessa.{' '}
                  <button type="button" className="link" onClick={() => void scarica(r)}>
                    Scarica il PDF
                  </button>
                </>
              ),
            });
            setAnno(Number(r.emessa.slice(0, 4)));
            void aggiorna();
          }}
        />
      )}
    </>
  );
}

/** Messaggio d'errore di un campo, collegato con aria-describedby solo quando c'è (guida accessible-error-announcement). */
function ErroreDi({ id, testo }: { id: string; testo: string | null }) {
  return testo ? (
    <p id={id} className="errore-campo">
      <span aria-hidden="true">!</span> {testo}
    </p>
  ) : null;
}

function ModuloRicevuta({
  iniziale,
  oggi,
  chiudi,
  emessa,
}: {
  iniziale: Precompilato;
  oggi: string;
  chiudi: () => void;
  emessa: (r: RicevutaElenco) => void;
}) {
  const chiedi = useConferma();
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const [tipo, setTipo] = useState<TipoRicevuta>(iniziale.tipo);
  const [mezzo, setMezzo] = useState<MezzoPagamento>('bonifico');
  const [tessera, setTessera] = useState<Tessera>(iniziale.tessera ?? 'partecipante');
  const [importo, setImporto] = useState(
    iniziale.tipo === 'quota' ? String(IMPORTI[iniziale.tessera ?? 'partecipante']) : '',
  );
  const [importoToccato, setImportoToccato] = useState(false);
  const [socio, setSocio] = useState<DatiSocio | null>(null);
  const [campi, setCampi] = useState({ nome: '', cognome: '', codice_fiscale: '', indirizzo: '', numero_tessera: '' });
  const [altri, setAltri] = useState<{ nome: string; tessera: string }[]>([]);
  const [errore, setErrore] = useState<{ campo: string | null; testo: string } | null>(null);
  const [lavoro, setLavoro] = useState<'anteprima' | 'emetti' | 'socio' | null>(null);
  const [linkAnteprima, setLinkAnteprima] = useState<string | null>(null);

  const soci = useQuery({ queryKey: ['admin', 'soci'], queryFn: () => api<Socio[]>('/api/admin/soci') });
  const etichette = useMemo(
    () =>
      new Map(
        (soci.data ?? [])
          .filter((s) => s.socio !== 0)
          .map((s) => [`${s.cognome} ${s.nome}${s.numero_tessera ? ` · tessera ${s.numero_tessera}` : ''}`, s.id]),
      ),
    [soci.data],
  );

  useEffect(() => () => void (linkAnteprima && URL.revokeObjectURL(linkAnteprima)), [linkAnteprima]);

  const scegliSocio = async (utente: number) => {
    setLavoro('socio');
    setErrore(null);
    try {
      const s = await api<DatiSocio>(`/api/admin/ricevute/socio/${utente}`);
      setSocio(s);
      setCampi({
        nome: s.nome,
        cognome: s.cognome,
        codice_fiscale: s.codice_fiscale ?? '',
        indirizzo: s.indirizzo ?? '',
        numero_tessera: s.numero_tessera ?? '',
      });
    } catch (e) {
      setErrore({ campo: null, testo: messaggioDi(e) });
    }
    setLavoro(null);
  };

  // dal rinnovo: socio già scelto
  useEffect(() => {
    if (iniziale.socio) void scegliSocio(iniziale.socio);
    // solo all'apertura
  }, []);

  const cambiaTessera = (t: Tessera) => {
    setTessera(t);
    if (!importoToccato) setImporto(String(IMPORTI[t] * (altri.length + 1)));
  };
  const cambiaTipo = (t: TipoRicevuta) => {
    setTipo(t);
    setErrore(null);
    if (!importoToccato) setImporto(t === 'quota' ? String(IMPORTI[tessera] * (altri.length + 1)) : '');
  };
  const cambiaAltri = (nuovi: { nome: string; tessera: string }[]) => {
    setAltri(nuovi);
    if (!importoToccato) setImporto(String(IMPORTI[tessera] * (nuovi.length + 1)));
  };

  const corpo = () => {
    const f = form.current;
    const v = (n: string) => String((f && new FormData(f).get(n)) ?? '');
    return {
      tipo,
      utente_id: socio?.id ?? null,
      nome: campi.nome,
      cognome: campi.cognome,
      codice_fiscale: normalizzaCodiceFiscale(campi.codice_fiscale),
      indirizzo: tipo === 'donazione' ? campi.indirizzo : '',
      numero_tessera: campi.numero_tessera,
      tessera: tipo === 'quota' ? tessera : null,
      anno_sociale: tipo === 'quota' ? v('anno_sociale') : null,
      altri_soci: tipo === 'quota' ? altri.filter((a) => a.nome.trim()) : [],
      versamento: v('versamento'),
      importo_cent: centesimi(importo) ?? -1,
      mezzo,
    };
  };

  /** Errore del server: messaggio sotto il campo, aria-invalid e focus sul campo (guida accessible-error-announcement). */
  const mostra = (e: unknown) => {
    const campo = e instanceof ErroreCampo ? (e.campo ?? null) : null;
    setErrore({ campo, testo: messaggioDi(e) });
    if (campo) setTimeout(() => form.current?.querySelector<HTMLElement>(`[name="${campo}"]`)?.focus(), 0);
  };
  const controllaPrima = (): boolean => {
    if (!form.current?.reportValidity()) return false;
    if (centesimi(importo) === null) {
      mostra(new ErroreCampo('Scrivi l’importo in euro, per esempio 50 oppure 12,50.', 400, 'importo'));
      return false;
    }
    return true;
  };

  const anteprima = async () => {
    if (!controllaPrima()) return;
    setLavoro('anteprima');
    setErrore(null);
    try {
      const pdf = await chiediPdf('/api/admin/ricevute/anteprima', corpo());
      setLinkAnteprima(URL.createObjectURL(pdf));
    } catch (e) {
      mostra(e);
    }
    setLavoro(null);
  };

  const emetti = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (!controllaPrima()) return;
    const b = corpo();
    const ok = await chiedi({
      titolo: `Emettere la ricevuta di ${b.nome} ${b.cognome}?`.replace(/\s+\?$/, '?'),
      testo: `${NOME_TIPO[tipo]} di ${euro(b.importo_cent)}. La ricevuta prende il numero successivo della serie ${
        tipo === 'donazione' ? 'D' : 'A'
      } e non si può modificare: un errore si corregge annullandola ed emettendone un’altra.`,
      conferma: 'Emetti la ricevuta',
    });
    if (!ok) return;
    setLavoro('emetti');
    setErrore(null);
    try {
      const r = await inviaJson<{ ricevuta: RicevutaElenco }>('/api/admin/ricevute', b);
      emessa(r.ricevuta);
    } catch (e) {
      mostra(e);
      setLavoro(null);
    }
  };

  const err = (campo: string) => (errore?.campo === campo ? errore.testo : null);
  const attr = (campo: string) => ({
    name: campo,
    'aria-invalid': errore?.campo === campo,
    'aria-describedby': errore?.campo === campo ? `${id}-${campo}-err` : undefined,
  });
  const campo = (k: keyof typeof campi) => ({
    value: campi[k],
    onChange: (e: { target: { value: string } }) => {
      setCampi((c) => ({ ...c, [k]: e.target.value }));
      if (errore?.campo === k) setErrore(null);
    },
  });
  const contanti = mezzo === 'contanti';

  return (
    <Modale chiudi={chiudi} larga>
      <h2>Nuova ricevuta</h2>
      <form
        ref={form}
        className="modulo-ricevuta"
        onSubmit={(ev) => void emetti(ev)}
        // un'anteprima vale per i dati da cui è nata: a ogni modifica si toglie, così non si controlla un PDF vecchio
        onChange={() => setLinkAnteprima(null)}
      >
        <fieldset className="gruppo-ricevuta">
          <legend>Tipo di ricevuta</legend>
          <div className="si-no">
            {(['donazione', 'quota'] as const).map((t) => (
              <label key={t}>
                <input type="radio" name="tipo" checked={tipo === t} onChange={() => cambiaTipo(t)} />
                {NOME_TIPO[t]}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="gruppo-ricevuta">
          <legend>{tipo === 'donazione' ? 'Chi dona' : 'Socio'}</legend>
          <label htmlFor={`${id}-cerca`}>Cerca tra i soci {tipo === 'donazione' && '(facoltativo)'}</label>
          <p className="meta suggerimento" id={`${id}-cerca-aiuto`}>
            Scegli un socio per prendere tessera, codice fiscale e indirizzo dal Libro Soci.
            {tipo === 'donazione' && ' Chi non è socio si scrive a mano qui sotto.'}
          </p>
          <div className="ricerca-socio">
            <input
              id={`${id}-cerca`}
              list={`${id}-soci`}
              autoComplete="off"
              aria-describedby={`${id}-cerca-aiuto`}
              placeholder={soci.isPending ? 'Caricamento dei soci…' : 'Cognome e nome'}
              onChange={(e) => {
                const u = etichette.get(e.target.value);
                if (u) {
                  e.target.value = '';
                  void scegliSocio(u);
                }
              }}
            />
            <datalist id={`${id}-soci`}>
              {[...etichette.keys()].map((k) => (
                <option key={k} value={k} />
              ))}
            </datalist>
          </div>
          {lavoro === 'socio' && <p className="meta">Leggo i dati dal Libro Soci…</p>}
          {socio && (
            <p className="meta socio-scelto">
              Socio scelto: {socio.nome} {socio.cognome}.{' '}
              <button
                type="button"
                className="link"
                onClick={() => {
                  setSocio(null);
                  setCampi({ nome: '', cognome: '', codice_fiscale: '', indirizzo: '', numero_tessera: '' });
                }}
              >
                Togli il socio
              </button>
            </p>
          )}
          {socio?.avviso && <p className="avviso-socio">{socio.avviso}</p>}
          <div className="riga">
            <div>
              <label htmlFor={`${id}-nome`}>Nome</label>
              <input
                id={`${id}-nome`}
                {...attr('nome')}
                {...campo('nome')}
                required
                maxLength={LIMITI_RICEVUTA.nome}
                autoComplete="off"
              />
              <ErroreDi id={`${id}-nome-err`} testo={err('nome')} />
            </div>
            <div>
              <label htmlFor={`${id}-cognome`}>Cognome</label>
              <input
                id={`${id}-cognome`}
                {...attr('cognome')}
                {...campo('cognome')}
                maxLength={LIMITI_RICEVUTA.cognome}
                autoComplete="off"
              />
              <ErroreDi id={`${id}-cognome-err`} testo={err('cognome')} />
            </div>
          </div>
          <label htmlFor={`${id}-cf`}>Codice fiscale {tipo === 'quota' || contanti ? '(facoltativo)' : ''}</label>
          <input
            id={`${id}-cf`}
            {...attr('codice_fiscale')}
            {...campo('codice_fiscale')}
            required={tipo === 'donazione' && !contanti}
            maxLength={16}
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
          />
          <ErroreDi id={`${id}-codice_fiscale-err`} testo={err('codice_fiscale')} />
          {tipo === 'donazione' ? (
            <>
              <label htmlFor={`${id}-indirizzo`}>Indirizzo (facoltativo)</label>
              <input
                id={`${id}-indirizzo`}
                {...attr('indirizzo')}
                {...campo('indirizzo')}
                maxLength={LIMITI_RICEVUTA.indirizzo}
                autoComplete="off"
                placeholder="Via, numero, CAP, comune (provincia)"
              />
            </>
          ) : (
            <div className="riga">
              <div>
                <label htmlFor={`${id}-tessera`}>Numero di tessera</label>
                <input
                  id={`${id}-tessera`}
                  {...attr('numero_tessera')}
                  {...campo('numero_tessera')}
                  maxLength={LIMITI_RICEVUTA.tessera}
                  autoComplete="off"
                  inputMode="numeric"
                />
              </div>
              <div>
                <label htmlFor={`${id}-anno`}>Anno sociale</label>
                <input
                  id={`${id}-anno`}
                  {...attr('anno_sociale')}
                  defaultValue={annoSociale(oggi)}
                  required
                  pattern="\d{4}(/\d{2})?"
                  maxLength={7}
                  autoComplete="off"
                  inputMode="numeric"
                />
                <ErroreDi id={`${id}-anno_sociale-err`} testo={err('anno_sociale')} />
              </div>
            </div>
          )}
        </fieldset>

        {tipo === 'quota' && (
          <fieldset className="gruppo-ricevuta">
            <legend>Tessera</legend>
            <div className="si-no">
              {(['partecipante', 'sostenitore'] as const).map((t) => (
                <label key={t}>
                  <input type="radio" name="tessera" checked={tessera === t} onChange={() => cambiaTessera(t)} />
                  {t === 'partecipante' ? 'Partecipante' : 'Sostenitore'} ({IMPORTI[t]} €)
                </label>
              ))}
            </div>
            {altri.length > 0 && <p className="meta">Altri soci pagati con lo stesso versamento:</p>}
            {altri.map((a, i) => (
              <div className="riga altro-socio" key={i}>
                <div>
                  <label htmlFor={`${id}-altro-${i}`}>Nome e cognome</label>
                  <input
                    id={`${id}-altro-${i}`}
                    value={a.nome}
                    maxLength={120}
                    autoComplete="off"
                    onChange={(e) => cambiaAltri(altri.map((x, j) => (j === i ? { ...x, nome: e.target.value } : x)))}
                  />
                </div>
                <div>
                  <label htmlFor={`${id}-altro-t-${i}`}>Tessera n.</label>
                  <input
                    id={`${id}-altro-t-${i}`}
                    value={a.tessera}
                    maxLength={LIMITI_RICEVUTA.tessera}
                    autoComplete="off"
                    inputMode="numeric"
                    onChange={(e) =>
                      cambiaAltri(altri.map((x, j) => (j === i ? { ...x, tessera: e.target.value } : x)))
                    }
                  />
                </div>
                <button
                  type="button"
                  className="btn sec pic"
                  onClick={() => cambiaAltri(altri.filter((_, j) => j !== i))}
                >
                  Togli<span className="solo-lettori"> il socio {i + 2}</span>
                </button>
              </div>
            ))}
            {altri.length < LIMITI_RICEVUTA.altriSoci && (
              <button
                type="button"
                className="link aggiungi-socio"
                onClick={() => cambiaAltri([...altri, { nome: '', tessera: '' }])}
              >
                + Un altro socio pagato con lo stesso versamento
              </button>
            )}
          </fieldset>
        )}

        <fieldset className="gruppo-ricevuta">
          <legend>Pagamento</legend>
          <div className="riga">
            <div>
              <label htmlFor={`${id}-data`}>Data del pagamento</label>
              <input id={`${id}-data`} type="date" {...attr('versamento')} defaultValue={oggi} max={oggi} required />
              <ErroreDi id={`${id}-versamento-err`} testo={err('versamento')} />
            </div>
            <div>
              <label htmlFor={`${id}-importo`}>Importo in euro</label>
              <input
                id={`${id}-importo`}
                {...attr('importo')}
                value={importo}
                onChange={(e) => {
                  setImporto(e.target.value);
                  setImportoToccato(true);
                  if (errore?.campo === 'importo') setErrore(null);
                }}
                required
                inputMode="decimal"
                autoComplete="off"
                placeholder="50,00"
                maxLength={12}
              />
              <ErroreDi id={`${id}-importo-err`} testo={err('importo')} />
            </div>
          </div>
          <fieldset className="mezzi">
            <legend>Mezzo di pagamento</legend>
            <div className="si-no">
              {MEZZI.map((m) => (
                <label key={m}>
                  <input type="radio" name="mezzo" checked={mezzo === m} onChange={() => setMezzo(m)} />
                  {NOME_MEZZO[m]}
                </label>
              ))}
            </div>
          </fieldset>
          {tipo === 'donazione' && contanti && (
            <p className="meta">
              Le donazioni in contanti non sono detraibili: la ricevuta lo scrive e non spiega le agevolazioni.
            </p>
          )}
        </fieldset>

        <div role="status">
          {errore && !errore.campo && <Messaggio testo={errore.testo} />}
          {errore?.campo && <p className="solo-lettori">{errore.testo}</p>}
          {lavoro === 'anteprima' && <p className="meta">Preparo l’anteprima…</p>}
          {lavoro === 'emetti' && <p className="meta">Emetto la ricevuta…</p>}
        </div>
        {linkAnteprima && (
          <p className="anteprima-pronta">
            <a className="btn sec" href={linkAnteprima} target="_blank" rel="noopener">
              Apri l’anteprima (PDF)
            </a>
            <span className="meta"> Controlla i dati: il numero si assegna solo all’emissione.</span>
          </p>
        )}
        <div className="azioni-modulo">
          <button type="button" className="btn sec" onClick={chiudi}>
            Chiudi
          </button>
          <button type="button" className="btn sec" onClick={() => void anteprima()} disabled={lavoro !== null}>
            Anteprima
          </button>
          <button type="submit" className="btn" disabled={lavoro !== null}>
            Emetti la ricevuta
          </button>
        </div>
      </form>
    </Modale>
  );
}

/** Nome del presidente, data della delibera delle quote e firma stampata sulle ricevute. */
function FirmaPresidente({ imp, aggiorna }: { imp: Impostazioni; aggiorna: () => Promise<unknown> }) {
  const chiedi = useConferma();
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const [versione, setVersione] = useState(0);
  const [lavoro, setLavoro] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  // l'immagine arriva con fetch e non con un indirizzo diretto: è privata e così si vede anche nell'anteprima
  const immagine = useQuery({
    queryKey: ['admin', 'ricevute', 'firma', versione, imp.firma],
    queryFn: async () => {
      const r = await fetch('/api/admin/ricevute/firma', { credentials: 'same-origin' });
      return r.ok ? r.blob() : null;
    },
    enabled: imp.firma,
  });
  // l'indirizzo blob nasce e muore con il componente: nella cache resta il file, che sopravvive al cambio di pagina
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    if (!immagine.data) return setSrc(null);
    const url = URL.createObjectURL(immagine.data);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [immagine.data]);

  const salva = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    try {
      await inviaJson(
        '/api/admin/ricevute/impostazioni',
        { presidente: f.get('presidente'), delibera: f.get('delibera') },
        'PUT',
      );
      setMsg({ testo: 'Salvato. Vale per le ricevute emesse da ora in poi.', ok: true });
      await aggiorna();
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    }
  };

  const carica = async (scelto: File | undefined) => {
    if (!scelto) return;
    if (!['image/png', 'image/jpeg'].includes(scelto.type) || scelto.size > LIMITI_RICEVUTA.firma) {
      setMsg({ testo: 'La firma deve essere un’immagine PNG o JPG fino a 1 MB.' });
      return;
    }
    setLavoro(true);
    setMsg(null);
    try {
      const jpeg = await firmaSuBianco(scelto);
      const r = await fetch('/api/admin/ricevute/firma', {
        method: 'PUT',
        headers: { 'content-type': 'image/jpeg' },
        body: jpeg,
        credentials: 'same-origin',
      });
      const d = (await r.json().catch(() => ({}))) as { errore?: string };
      if (!r.ok) throw new ErroreApi(d.errore ?? 'Errore di rete', r.status);
      setMsg({ testo: 'Firma salvata. Vale per le ricevute emesse da ora in poi.', ok: true });
      setVersione((v) => v + 1);
      await aggiorna();
    } catch (e) {
      setMsg({ testo: e instanceof Error && !(e instanceof TypeError) ? e.message : SERVE_RETE });
    }
    setLavoro(false);
    if (file.current) file.current.value = '';
  };

  const togli = async () => {
    const ok = await chiedi({
      titolo: 'Togliere la firma dalle prossime ricevute?',
      testo: 'Le ricevute già emesse restano con la loro firma. Le nuove avranno la riga vuota da firmare a mano.',
      conferma: 'Togli la firma',
    });
    if (!ok) return;
    try {
      await api('/api/admin/ricevute/firma', { method: 'DELETE' });
      setMsg({ testo: 'Firma tolta.', ok: true });
      await aggiorna();
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    }
  };

  return (
    <div className="card">
      <h3>Firma e presidente</h3>
      <p className="meta">
        Nome e firma del presidente e legale rappresentante stampati sulle ricevute. Ogni ricevuta ricorda quelli del
        giorno in cui è stata emessa. La firma resta in uno spazio privato del sito, visibile solo al direttivo.
      </p>
      <form onSubmit={(ev) => void salva(ev)} key={`${imp.presidente}|${imp.delibera}`}>
        <div className="riga">
          <div>
            <label htmlFor="ric-presidente">Presidente e legale rappresentante</label>
            <input
              id="ric-presidente"
              name="presidente"
              defaultValue={imp.presidente}
              required
              maxLength={LIMITI_RICEVUTA.presidente}
              autoComplete="off"
            />
          </div>
          <div>
            <label htmlFor="ric-delibera">Data della delibera delle quote (facoltativa)</label>
            <input id="ric-delibera" name="delibera" type="date" defaultValue={imp.delibera} max={oggiRoma()} />
          </div>
        </div>
        <button className="btn" style={{ marginTop: '.7rem' }}>
          Salva
        </button>
      </form>
      <div className="firma-riquadro">
        <p className="etichetta-gruppo">Firma</p>
        {imp.firma ? (
          src ? (
            <img className="firma-attuale" src={src} alt="Firma attuale del presidente" />
          ) : (
            <p className="meta">Caricamento della firma…</p>
          )
        ) : (
          <p className="meta">Nessuna firma: le ricevute escono con la riga vuota, da firmare a mano.</p>
        )}
        <label htmlFor="ric-firma" className="btn sec pic carica-firma">
          {imp.firma ? 'Cambia la firma' : 'Carica la firma'}
        </label>
        <input
          ref={file}
          id="ric-firma"
          type="file"
          accept="image/png,image/jpeg"
          className="solo-lettori"
          disabled={lavoro}
          onChange={(e) => void carica(e.target.files?.[0])}
        />
        {imp.firma && (
          <button type="button" className="btn sec pic" onClick={() => void togli()}>
            Togli la firma
          </button>
        )}
        <p className="meta">
          Una foto o una scansione della firma su carta bianca, PNG o JPG fino a 1 MB: il sito la ritaglia e la mette su
          fondo bianco.
        </p>
      </div>
      <div role="status">
        {lavoro && <p className="meta">Preparo la firma…</p>}
        {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
      </div>
    </div>
  );
}

/**
 * Firma pronta per il PDF: disegnata su fondo bianco (il PDF non gestisce la trasparenza), ritagliata ai bordi
 * dell'inchiostro con un piccolo margine, al massimo 1200 px di larghezza, in JPEG.
 */
async function firmaSuBianco(f: File): Promise<Blob> {
  const img = await createImageBitmap(f);
  const tela = document.createElement('canvas');
  tela.width = img.width;
  tela.height = img.height;
  const cx = tela.getContext('2d');
  if (!cx) throw new Error('Il browser non riesce a leggere l’immagine.');
  cx.fillStyle = '#fff';
  cx.fillRect(0, 0, tela.width, tela.height);
  cx.drawImage(img, 0, 0);
  const { data } = cx.getImageData(0, 0, tela.width, tela.height);
  let [x0, y0, x1, y1] = [tela.width, tela.height, -1, -1];
  for (let y = 0; y < tela.height; y++)
    for (let x = 0; x < tela.width; x++) {
      const i = (y * tela.width + x) * 4;
      // inchiostro: tutto ciò che è chiaramente più scuro della carta
      if ((data[i] ?? 255) + (data[i + 1] ?? 255) + (data[i + 2] ?? 255) < 600) {
        if (x < x0) x0 = x;
        if (y < y0) y0 = y;
        if (x > x1) x1 = x;
        if (y > y1) y1 = y;
      }
    }
  if (x1 < 0) throw new Error('Nell’immagine non si vede nessuna firma.');
  const margine = Math.round(Math.max(x1 - x0, y1 - y0) * 0.04) + 2;
  x0 = Math.max(0, x0 - margine);
  y0 = Math.max(0, y0 - margine);
  x1 = Math.min(tela.width - 1, x1 + margine);
  y1 = Math.min(tela.height - 1, y1 + margine);
  const l = x1 - x0 + 1;
  const a = y1 - y0 + 1;
  const scala = Math.min(1, 1200 / l);
  const fuori = document.createElement('canvas');
  fuori.width = Math.round(l * scala);
  fuori.height = Math.round(a * scala);
  const fx = fuori.getContext('2d');
  if (!fx) throw new Error('Il browser non riesce a preparare la firma.');
  fx.fillStyle = '#fff';
  fx.fillRect(0, 0, fuori.width, fuori.height);
  fx.imageSmoothingQuality = 'high';
  fx.drawImage(tela, x0, y0, l, a, 0, 0, fuori.width, fuori.height);
  return new Promise((ok, no) =>
    fuori.toBlob((b) => (b ? ok(b) : no(new Error('Firma non preparata.'))), 'image/jpeg', 0.92),
  );
}
