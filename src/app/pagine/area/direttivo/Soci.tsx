// Pannello del direttivo, scheda Soci: elenco, filtri, ruoli e scheda del socio.
// Diviso da Direttivo.tsx senza cambiare nulla (change componenti-divisi).
import { plurale } from '../../../../shared/formatta';
import { avvisa } from '../../../componenti/Avvisi';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useConferma, type RichiestaConferma } from '../../../componenti/Conferma';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  dataAccesso,
  etichettaInvito,
  METODI_ACCESSO,
  metodoAccesso,
  puoRicevereInvito,
} from '../../../../shared/accesso';
import { dataIt as dataItIso, NOME_CANALE, type CanaleSollecito } from '../../../../shared/solleciti';
import { oggiRoma } from '../../../../shared/testo';
import { inRegola } from '../../../../shared/tessera';
import { motivoDisattivato } from '../../../../shared/unione';
import { api, messaggioDi } from '../../../api';
import { Icona } from '../../../componenti/Icona';
import { CON_POPOVER, useMenuSopra } from '../../../componenti/menuSopra';
import { Messaggio } from '../../../componenti/Pagina';
import { usePrimeRighe } from '../../../componenti/MostraTutto';
import {
  AvvisoSenzaQuota,
  AvvisoSenzaScadenza,
  BadgeTessera,
  Cruscotto,
  csvSoci,
  ETICHETTA_CARTACEA,
  filtraSoci,
  FILTRI_INIZIALI,
  ordinaSoci,
  SchedaSocio,
  Scadenza,
  SollecitoGruppo,
  tesseraDi,
  type FiltroCartacea,
  type FiltroStato,
  type Filtri,
  type Ordine,
} from '../SociDirettivo';
import { giornoRoma } from '../../../date';
import type { Credenziali, Socio } from '../../../tipi';
import { avvisaErrore, Stato, inviaInvito, CredenzialiCreate } from './comuni';
import { InvitiPrimoAccesso, PossibiliDoppioni, EmailPersona, UnisciPersone } from './StrumentiSoci';
import { INTERRUTTORE } from '../../../componenti/interruttore';

export function Soci() {
  const qc = useQueryClient();
  const chiedi = useConferma();
  const s = useQuery({ queryKey: ['admin', 'soci'], queryFn: () => api<Socio[]>('/api/admin/soci') });
  const [cred, setCred] = useState<Credenziali | null>(null);
  const [msg, setMsg] = useState('');
  const [filtri, setFiltri] = useState<Filtri>(FILTRI_INIZIALI);
  const [metodo, setMetodo] = useState('');
  // finestre Email e Unisci (change persone-email-ruoli)
  const [emailDi, setEmailDi] = useState<number | null>(null);
  const [unione, setUnione] = useState<{ a: number; b?: number } | null>(null);
  const [ordine, setOrdine] = useState<{ o: Ordine; verso: 1 | -1 }>({ o: 'nome', verso: 1 });
  const [aperto, setAperto] = useState<number | null>(null);
  const filtra = (f: Partial<Filtri>) => setFiltri((x) => ({ ...x, ...f }));
  const aggiorna = () => qc.invalidateQueries({ queryKey: ['admin', 'soci'] });
  const oggi = oggiRoma();
  const crea = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const form = ev.currentTarget;
    try {
      setCred(
        await api<Credenziali>('/api/admin/soci', { method: 'POST', body: Object.fromEntries(new FormData(form)) }),
      );
      form.reset();
      setMsg('');
      await aggiorna();
    } catch (e) {
      setMsg(messaggioDi(e));
    }
  };
  const cambia = async (id: number, body: Record<string, unknown>, ricarica = false): Promise<boolean> => {
    try {
      await api(`/api/admin/soci/${id}`, { method: 'POST', body });
      if (ricarica) await aggiorna();
      return true;
    } catch (e) {
      avvisaErrore(e);
      await aggiorna();
      return false;
    }
  };
  // L'anno della quota si salva quando si esce dal campo (o con Invio), non a ogni cifra: quattro invii con 2, 20,
  // 202 e 2026 potevano arrivare in disordine e lasciare salvato un anno sbagliato.
  const salvaAnno = async (id: number, prima: number | null, campo: HTMLInputElement) => {
    const v = campo.value.trim();
    if (v !== '' && !/^\d{4}$/.test(v)) {
      avvisaErrore(new Error('Scrivi l’anno della quota con quattro cifre, per esempio 2026.'));
      return;
    }
    if (v === String(prima ?? '')) return;
    if (!(await cambia(id, { quota_anno: v }, true))) campo.value = String(prima ?? '');
  };
  const reset = async (id: number) => {
    const ok = await chiedi({
      titolo: 'Generare una nuova password temporanea?',
      testo:
        'Serve anche se qualcuno è entrato al posto suo. Smettono di valere la password attuale, i dispositivi collegati, Google, gli inviti e il link del calendario; Google si ricollega dal Profilo.',
      conferma: 'Genera password',
    });
    if (!ok) return;
    try {
      setCred(await api<Credenziali>(`/api/admin/soci/${id}/reset`, { method: 'POST' }));
      await aggiorna();
    } catch (e) {
      avvisaErrore(e);
    }
  };
  const rimuoviGoogle = async (id: number) => {
    const ok = await chiedi({
      titolo: 'Rimuovere il collegamento Google?',
      testo:
        'I dispositivi del socio escono e la sua password viene sostituita da una temporanea, che vedrai subito dopo. Potrà ricollegare Google dal suo Profilo.',
      conferma: 'Rimuovi',
      pericolo: true,
    });
    if (!ok) return;
    try {
      setCred(
        await api<Credenziali>(`/api/admin/soci/${id}/collegamenti/google`, {
          method: 'DELETE',
        }),
      );
      await aggiorna();
    } catch (e) {
      avvisaErrore(e);
    }
  };
  const cambiaAttivo = async (x: Socio) => {
    const ok =
      !x.attivo ||
      (await chiedi({
        titolo: `Disattivare ${x.nome} ${x.cognome}?`,
        testo:
          'Esce subito da tutti i dispositivi e non può più entrare. Dopo 30 giorni si cancella il suo contatto di emergenza; il resto rimane e puoi riattivarlo da questo menu.',
        conferma: 'Disattiva',
      }));
    if (ok) await cambia(x.id, { attivo: x.attivo ? 0 : 1 }, true);
  };
  const invita = async (x: Socio) => {
    const ok = await chiedi(
      x.invito_stato
        ? {
            titolo: `Reinviare l'email di primo accesso a ${x.nome}?`,
            testo: "Il link precedente smette di valere. Una volta partita l'email non si può ritirare.",
            conferma: "Reinvia l'email",
          }
        : {
            titolo: `Inviare l'email di primo accesso a ${x.nome}?`,
            testo: "Parte subito un'email con il link per entrare; una volta partita non si può ritirare.",
            conferma: "Invia l'email",
          },
    );
    if (!ok) return;
    avvisa((await inviaInvito(x.id)).testo);
    await qc.invalidateQueries({ queryKey: ['admin', 'inviti'] });
    await aggiorna();
  };
  const lista = s.data ?? [];
  const persona = (id: number | null | undefined) => lista.find((x) => x.id === id);
  const mostrati = ordinaSoci(
    filtraSoci(lista, filtri).filter((x) => !metodo || metodoAccesso(x) === metodo),
    ordine.o,
    ordine.verso,
  );
  // prime 10 righe e "Mostra tutto" (change direttivo-liste-corte)
  const { visibili: sociVisibili, pulsante: mostraTuttiSoci } = usePrimeRighe(mostrati, 10, 'soci');
  // da telefono ogni socio è una riga compatta: i dettagli si aprono al tocco
  const [espansi, setEspansi] = useState<Set<number>>(new Set());
  const espandi = (id: number) =>
    setEspansi((v) => {
      const n = new Set(v);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const tipi = [...new Set(lista.map((x) => x.tessera))].sort();
  const daSollecitareGruppo = ['in_scadenza', 'scaduta', 'da_sollecitare'].includes(filtri.stato);
  const scheda = lista.find((x) => x.id === aperto);
  /** Pulsante che ordina l'elenco: un secondo clic inverte. Funzione e non componente definito qui dentro, che a ogni
   * render sarebbe un tipo nuovo: il pulsante verrebbe ricreato e perderebbe il focus. */
  const ordina = (o: Ordine, children: string) => (
    <button
      type="button"
      className="ordina"
      aria-label={`Ordina per ${children.toLowerCase()}`}
      aria-pressed={ordine.o === o}
      onClick={() => setOrdine((x) => ({ o, verso: x.o === o ? (-x.verso as 1 | -1) : 1 }))}
    >
      {children}
      {ordine.o === o ? (ordine.verso === 1 ? ' ▲' : ' ▼') : ''}
    </button>
  );
  // conteggi per metodo di accesso sui soci attivi (change accessi-soci-direttivo); i metodi a zero non compaiono
  const conteggi = METODI_ACCESSO.map((m) => ({
    m,
    n: lista.filter((x) => x.attivo && x.socio !== 0 && metodoAccesso(x) === m).length,
  })).filter((c) => c.n > 0);
  return (
    <>
      {!s.data ? (
        <Stato q={s} />
      ) : (
        <div className="card scorri">
          <h3>
            Soci ({lista.filter((x) => x.attivo && x.socio !== 0).length} attivi ·{' '}
            {
              lista.filter(
                (x) =>
                  x.attivo &&
                  x.socio !== 0 &&
                  inRegola({ scadenza: x.scadenza ?? null, quota_anno: x.quota_anno }, oggi),
              ).length
            }{' '}
            in regola)
          </h3>
          <PossibiliDoppioni lista={lista} unisci={(a, b) => setUnione({ a, b })} />
          <p data-testid="conteggi-accesso">
            <small>Accesso dei soci attivi: {conteggi.map((c) => `${c.m} ${c.n}`).join(' · ') || 'nessuno'}</small>
          </p>
          <AvvisoSenzaScadenza lista={lista} />
          <AvvisoSenzaQuota lista={lista} />
          <Cruscotto lista={lista} attivo={filtri.stato} scegli={(stato) => filtra({ stato })} />
          <div className="riga filtri-soci" style={{ marginBottom: '.6rem' }}>
            <input
              placeholder="Cerca nome, tessera, email, telefono…"
              aria-label="Cerca socio"
              data-cerca
              value={filtri.cerca}
              onChange={(e) => filtra({ cerca: e.target.value })}
            />
            <select
              aria-label="Stato della tessera"
              value={filtri.stato}
              onChange={(e) => filtra({ stato: e.target.value as FiltroStato })}
            >
              <option value="non_scadute">Non scadute</option>
              <option value="attiva">Solo attive</option>
              <option value="in_scadenza">In scadenza</option>
              <option value="scaduta">Scadute</option>
              <option value="da_sollecitare">Da sollecitare</option>
              <option value="tutti">Tutti</option>
            </select>
            <select aria-label="Tipo di tessera" value={filtri.tipo} onChange={(e) => filtra({ tipo: e.target.value })}>
              <option value="">Tutti i tipi</option>
              {tipi.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <select
              aria-label="Tessera cartacea"
              value={filtri.cartacea}
              onChange={(e) => filtra({ cartacea: e.target.value as FiltroCartacea })}
            >
              <option value="">Tessera cartacea: tutte</option>
              {Object.entries(ETICHETTA_CARTACEA).map(([v, t]) => (
                <option key={v} value={v}>
                  {t}
                </option>
              ))}
            </select>
            <select aria-label="Metodo di accesso" value={metodo} onChange={(e) => setMetodo(e.target.value)}>
              <option value="">Tutti i metodi</option>
              {METODI_ACCESSO.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
            <button
              type="button"
              className="btn sec pic"
              onClick={() => {
                setFiltri(FILTRI_INIZIALI);
                setMetodo('');
                setOrdine({ o: 'nome', verso: 1 });
              }}
            >
              Reset filtri
            </button>
            <a
              className="btn sec pic"
              download={`soci-${oggiRoma()}.csv`}
              href={'data:text/csv;charset=utf-8,' + encodeURIComponent(csvSoci(mostrati))}
            >
              Esporta CSV
            </a>
          </div>
          {daSollecitareGruppo && <SollecitoGruppo soci={mostrati} fatto={aggiorna} />}
          <p className="meta">{plurale(mostrati.length, 'socio mostrato', 'soci mostrati')}</p>
          <table className="tabella-schede tabella-soci">
            <thead>
              <tr>
                <th>{ordina('nome', 'Socio')}</th>
                <th>
                  Tessera: {ordina('numero', 'N°')} · {ordina('scadenza', 'Scadenza')} · {ordina('stato', 'Stato')}
                </th>
                <th>Tipo e quota</th>
                <th>{ordina('sollecito', 'Sollecito')}</th>
                <th>Accesso</th>
                <th>Ruoli</th>
                <th>
                  <span className="solo-lettori">Azioni</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {sociVisibili.map((x) => {
                const t = tesseraDi(x);
                const metodo = metodoAccesso(x);
                const ultimo = dataAccesso(x.ultimo_accesso);
                const invito = etichettaInvito(x.invito_stato, x.invito_data);
                return (
                  <tr
                    key={x.id}
                    className={`riga-socio${espansi.has(x.id) ? ' aperta' : ''}${x.attivo ? '' : ' disattivata'}`}
                  >
                    <td data-etichetta="Socio" className="col-socio">
                      <button
                        type="button"
                        className="btn sec pic apri-socio"
                        aria-expanded={espansi.has(x.id)}
                        onClick={() => espandi(x.id)}
                      >
                        {espansi.has(x.id) ? 'Meno' : 'Dettagli'}
                      </button>
                      <button type="button" className="link-socio" onClick={() => setAperto(x.id)}>
                        {x.cognome} {x.nome}
                      </button>
                      {x.nota && (
                        <>
                          {' '}
                          <span className="tag" title={x.nota}>
                            nota
                          </span>
                        </>
                      )}
                      {/* mai solo la trasparenza della riga: il motivo si legge (change disattivazioni-del-direttivo) */}
                      {!x.attivo && (
                        <>
                          {' '}
                          <span className="tag dato">{motivoDisattivato(x)}</span>
                        </>
                      )}
                      {/* contatti sotto il nome, uno per riga e mai spezzati a metà (change tabella-soci-leggibile) */}
                      <span className="contatto" title={x.email}>
                        {x.email}
                      </span>
                      {(x.email_altre ?? []).map((e) => (
                        <span key={e} className="contatto altra" title={e}>
                          {e}
                        </span>
                      ))}
                      {x.telefono && <span className="contatto">{x.telefono}</span>}
                    </td>
                    <td data-etichetta="Tessera">
                      {x.numero_tessera ? `n° ${x.numero_tessera} · ` : ''}
                      <Scadenza t={t} />
                      <br />
                      <BadgeTessera t={t} />
                      <br />
                      <small>
                        cartacea:{' '}
                        {x.tessera_consegnata ? 'consegnata' : x.tessera_preparata ? 'preparata' : 'da preparare'}
                      </small>
                    </td>
                    <td data-etichetta="Tipo e quota" className="col-tipo">
                      {/* etichette visibili sopra i due campi, non solo per i lettori di schermo (change direttivo-ordinato) */}
                      <label className="campo-cella">
                        <span>Tessera</span>
                        <select
                          aria-label="Tessera"
                          defaultValue={x.tessera}
                          onChange={(e) => {
                            const campo = e.currentTarget;
                            // non salvata: nella cella torna quella di prima
                            void cambia(x.id, { tessera: campo.value }, true).then((ok) => {
                              if (!ok) campo.value = x.tessera;
                            });
                          }}
                        >
                          <option value="partecipante">Partecipante</option>
                          <option value="sostenitore">Sostenitore</option>
                        </select>
                      </label>
                      <label className="campo-cella">
                        <span>Quota (anno)</span>
                        <input
                          type="number"
                          aria-label="Quota (anno)"
                          defaultValue={x.quota_anno ?? ''}
                          onBlur={(e) => void salvaAnno(x.id, x.quota_anno, e.currentTarget)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') e.currentTarget.blur();
                          }}
                        />
                      </label>
                    </td>
                    <td data-etichetta="Sollecito" className="col-sollecito">
                      {x.sollecito_data ? (
                        <small>
                          {dataItIso(giornoRoma(x.sollecito_data))}
                          <br />
                          {NOME_CANALE[x.sollecito_canale as CanaleSollecito] ?? x.sollecito_canale}
                        </small>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td data-etichetta="Accesso" className="col-accesso">
                      <span className={metodo === 'Mai entrato' ? 'tag terra' : 'tag'}>{metodo}</span>
                      {!!x.google && x.google_email && (
                        <small className="contatto" title={x.google_email}>
                          {x.google_email}
                        </small>
                      )}
                      {(ultimo || metodo !== 'Mai entrato') && (
                        <small className="dato">
                          Ultimo accesso:{' '}
                          {ultimo ? `${ultimo} con ${x.ultimo_metodo === 'google' ? 'Google' : 'password'}` : '—'}
                        </small>
                      )}
                      {invito && (
                        <small className="dato" data-testid="stato-invito">
                          {invito}
                        </small>
                      )}
                      {puoRicevereInvito(x) && (
                        <button className="btn sec pic" onClick={() => void invita(x)}>
                          <Icona nome="posta" />{' '}
                          {x.invito_stato && x.invito_stato !== 'annullato' ? 'Reinvia email' : 'Invia email'}
                        </button>
                      )}
                    </td>
                    <td data-etichetta="Ruoli">
                      {/* ruoli combinabili (change persone-email-ruoli) */}
                      <div className="ruoli" role="group" aria-label="Ruoli">
                        <CasellaRuolo
                          etichetta="Socio"
                          valore={x.socio !== 0}
                          salva={(v) => cambia(x.id, { socio: v }, true)}
                          conferma={(v) =>
                            v
                              ? null
                              : {
                                  titolo: `Togliere ${x.nome} ${x.cognome} dai soci?`,
                                  testo:
                                    'Non conterà più tra i soci attivi né per le uscite riservate ai soci. Puoi rimettere la spunta in qualsiasi momento.',
                                  conferma: 'Togli dai soci',
                                }
                          }
                        />
                        <CasellaRuolo
                          etichetta="Direttivo"
                          valore={x.ruolo === 'direttivo'}
                          salva={(v) => cambia(x.id, { direttivo: v }, true)}
                          conferma={(v) => ({
                            titolo: v
                              ? `Dare a ${x.nome} ${x.cognome} l'accesso al direttivo?`
                              : `Togliere ${x.nome} ${x.cognome} dal direttivo?`,
                            testo: v
                              ? 'Vedrà i dati di tutti i soci, le richieste e le impostazioni del sito, e potrà modificarli. Dovrà rientrare una volta.'
                              : "Non vedrà più l'area del direttivo. Puoi ridare l'accesso in qualsiasi momento.",
                            conferma: v ? "Dai l'accesso" : 'Togli dal direttivo',
                          })}
                        />
                        <CasellaRuolo
                          etichetta="Volontario"
                          nota={x.volontario_foglio ? 'dal foglio' : undefined}
                          valore={!!x.volontario}
                          bloccata={!!x.volontario_foglio}
                          salva={(v) => cambia(x.id, { volontario: v }, true)}
                        />
                      </div>
                    </td>
                    <td className="col-azioni">
                      {/* azioni meno frequenti raccolte in un menu, per non far uscire la riga dalla pagina */}
                      <MenuAzioni
                        nome={`${x.cognome} ${x.nome}`}
                        azioni={[
                          { testo: 'Altre email', fai: () => setEmailDi(x.id) },
                          { testo: 'Unisci', fai: () => setUnione({ a: x.id }) },
                          { testo: 'Nuova password', fai: () => void reset(x.id) },
                          ...(x.google ? [{ testo: 'Rimuovi Google', fai: () => void rimuoviGoogle(x.id) }] : []),
                          {
                            testo: x.attivo ? 'Disattiva' : 'Riattiva',
                            fai: () => void cambiaAttivo(x),
                          },
                        ]}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {mostraTuttiSoci}
        </div>
      )}
      {/* strumenti usati di rado, chiusi in fondo (change direttivo-snello) */}
      <details className="card strumenti-soci">
        <summary>Strumenti: aggiungi socio a mano, email di primo accesso</summary>
        <div className="card">
          <h3>Aggiungi socio a mano</h3>
          <p className="meta">
            Serve per chi è già nel Libro Soci e non ha ancora l&apos;account sul sito. Un socio nuovo, anche se si
            iscrive di persona, passa dal modulo &quot;Diventa socio&quot; (lo può compilare uno di voi per lui): così
            finisce nel Libro Soci con tutti i dati.
          </p>
          <form className="riga" onSubmit={crea}>
            <div>
              <label htmlFor="n-nome">Nome</label>
              <input id="n-nome" name="nome" required />
            </div>
            <div>
              <label htmlFor="n-cognome">Cognome</label>
              <input id="n-cognome" name="cognome" required />
            </div>
            <div>
              <label htmlFor="n-email">Email</label>
              <input id="n-email" name="email" type="email" required />
            </div>
            <div>
              <label htmlFor="n-tel">Telefono</label>
              <input id="n-tel" name="telefono" />
            </div>
            <div style={{ alignSelf: 'end' }}>
              <button className="btn">Crea credenziali</button>
            </div>
          </form>
          {msg && <Messaggio testo={msg} />}
        </div>
        <InvitiPrimoAccesso aggiorna={aggiorna} />
      </details>
      {scheda && <SchedaSocio x={scheda} tutti={lista} chiudi={() => setAperto(null)} />}
      {cred && <CredenzialiCreate d={cred} chiudi={() => setCred(null)} />}
      {persona(emailDi) && (
        <EmailPersona p={persona(emailDi) as Socio} aggiorna={aggiorna} chiudi={() => setEmailDi(null)} />
      )}
      {unione && (
        <UnisciPersone lista={lista} a={unione.a} b={unione.b} aggiorna={aggiorna} chiudi={() => setUnione(null)} />
      )}
    </>
  );
}

/** Casella di un ruolo: cambia subito e torna com'era se il server rifiuta (change persone-email-ruoli). */
function CasellaRuolo({
  etichetta,
  valore,
  salva,
  bloccata = false,
  nota,
  conferma,
}: {
  etichetta: string;
  valore: boolean;
  salva: (v: boolean) => Promise<boolean>;
  bloccata?: boolean;
  nota?: string;
  /** finestra di conferma prima di salvare (ruoli che cambiano cosa vede la persona); null = nessuna */
  conferma?: (nuovo: boolean) => RichiestaConferma | null;
}) {
  const chiedi = useConferma();
  const [v, setV] = useState(valore);
  const [prima, setPrima] = useState(valore);
  // il valore del server è cambiato (ricarica dell'elenco): si riparte da quello
  if (prima !== valore) {
    setPrima(valore);
    setV(valore);
  }
  return (
    <label title={nota ? 'Dalla scheda dei volontari del foglio soci' : undefined}>
      <input
        type="checkbox"
        {...INTERRUTTORE}
        checked={v}
        disabled={bloccata}
        onChange={(e) => {
          const nuovo = e.currentTarget.checked;
          const domanda = conferma?.(nuovo);
          void (async () => {
            if (domanda && !(await chiedi(domanda))) return;
            setV(nuovo);
            if (!(await salva(nuovo))) setV(!nuovo);
          })();
        }}
      />{' '}
      {etichetta}
      {nota ? <small> ({nota})</small> : null}
    </label>
  );
}

/**
 * Menu "Azioni" di una riga dell'elenco soci (change tabella-soci-leggibile): un pulsante apre l'elenco delle azioni,
 * che si chiude dopo la scelta, con Esc o con un clic fuori.
 */
function MenuAzioni({ nome, azioni }: { nome: string; azioni: { testo: string; fai: () => void }[] }) {
  const [aperto, setAperto] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const pulsante = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLUListElement>(null);
  const idMenu = useId();
  useMenuSopra(menu, pulsante, aperto, setAperto);
  // senza `popover` (iPhone prima di iOS 18.3) si chiude a mano con Esc o toccando fuori
  useEffect(() => {
    if (CON_POPOVER || !aperto) return;
    const fuori = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setAperto(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAperto(false);
    };
    document.addEventListener('pointerdown', fuori);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', fuori);
      document.removeEventListener('keydown', esc);
    };
  }, [aperto]);
  return (
    <div className="menu-azioni" ref={box}>
      <button
        ref={pulsante}
        type="button"
        className="btn sec pic"
        aria-expanded={aperto}
        aria-label={`Azioni per ${nome}`}
        popoverTarget={CON_POPOVER ? idMenu : undefined}
        onClick={CON_POPOVER ? undefined : () => setAperto(!aperto)}
      >
        Azioni <Icona nome="giu" />
      </button>
      {(CON_POPOVER || aperto) && (
        <ul id={idMenu} ref={menu} popover={CON_POPOVER ? 'auto' : undefined}>
          {azioni.map((a) => (
            <li key={a.testo}>
              <button
                type="button"
                onClick={() => {
                  setAperto(false);
                  a.fai();
                }}
              >
                {a.testo}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
