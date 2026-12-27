import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api } from '../api';
import { amicoSalvato } from '../amico';
import { REGOLAMENTO_URL } from '../dati';
import { dataIt } from '../date';
import { ATTENDI_TURNSTILE, AntiRobot, tokenPronto } from './AntiRobot';
import { PulsanteGoogle, useEsitoAccesso, useMe } from './Google';
import { LinkScheda, Messaggio } from './Pagina';
import { CaricaRicevuta, Copia, erroreRicevuta, PagaConPaypal } from './Ricevuta';
import { useImpostazioni } from '../query';
import { causale as causaleDi } from '../../shared/ricevute';
import { codiceFiscaleValido, normalizzaCodiceFiscale } from '../../shared/codice-fiscale';
import type { Tessera } from '../../shared/tipi';

// Modulo d'iscrizione in 3 passaggi (change modulo-iscrizione-integrato), come attivaModuloIscrizione del sito storico.
// I campi restano "non controllati": i valori vivono nel form e passano al server con FormData (ricevuta compresa).

import { IBAN } from '../../shared/solleciti';
const PASSO_DI: Record<string, number> = {
  email: 1,
  tessera: 1,
  maggiorenne: 1,
  nome: 2,
  cognome: 2,
  luogo_nascita: 2,
  data_nascita: 2,
  indirizzo: 2,
  cap: 2,
  comune: 2,
  provincia: 2,
  codice_fiscale: 2,
  telefono: 2,
  accetta_condizioni: 3,
  foto_riprese: 3,
  pubblicazione: 3,
  bonifico_confermato: 3,
  ricevuta: 3,
};

type Errore = [campo: string, testo: string];
interface Esito {
  causale: string;
  intestatario: string;
  iban: string;
  emailRicevute: string;
  ricevuta_caricata: boolean;
  /** è partita (o sta partendo) l'email con questi dati (change email-conferme-iscrizioni) */
  email?: boolean;
}

/** Controlli del passaggio, gli stessi del server (che resta l'ultima parola). */
function controlla(f: HTMLFormElement, n: number): Errore | null {
  const el = (k: string) => f.elements.namedItem(k) as HTMLInputElement | null;
  const v = (k: string) => (el(k)?.value ?? '').trim();
  const scelto = (k: string) => !!f.querySelector(`[name=${k}]:checked`);
  if (n === 1) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('email'))) return ['email', 'Scrivi un indirizzo email valido.'];
    if (!el('maggiorenne')?.checked)
      return ['maggiorenne', 'Conferma di essere maggiorenne (se sei minorenne scrivici).'];
  }
  if (n === 2) {
    const obbligatori: [string, string][] = [
      ['nome', 'il nome'],
      ['cognome', 'il cognome'],
      ['luogo_nascita', 'la città di nascita'],
      ['data_nascita', 'la data di nascita'],
      ['indirizzo', "l'indirizzo"],
      ['comune', 'il comune'],
    ];
    for (const [k, t] of obbligatori) if (!v(k)) return [k, 'Scrivi ' + t + '.'];
    if (!/^\d{5}$/.test(v('cap'))) return ['cap', 'Il CAP deve avere 5 cifre.'];
    if (!/^[A-Za-z]{2}$/.test(v('provincia')))
      return ['provincia', 'Scrivi la sigla della provincia (2 lettere, es. LU).'];
    if (!codiceFiscaleValido(normalizzaCodiceFiscale(v('codice_fiscale'))))
      return ['codice_fiscale', 'Il codice fiscale non è valido: controlla le 16 lettere e cifre.'];
    if (!/^\+?[\d\s]{6,20}$/.test(v('telefono'))) return ['telefono', 'Scrivi un numero di telefono valido.'];
  }
  if (n === 3) {
    if (!el('accetta_condizioni')?.checked)
      return ['accetta_condizioni', "Per iscriverti devi accettare le condizioni e l'informativa."];
    if (!scelto('foto_riprese')) return ['foto_riprese', 'Indica se autorizzi foto e riprese.'];
    if (!scelto('pubblicazione')) return ['pubblicazione', 'Indica se autorizzi la pubblicazione.'];
    const r = erroreRicevuta(el('ricevuta')?.files?.[0]);
    if (r) return ['ricevuta', r];
    if (!el('bonifico_confermato')?.checked) return ['bonifico_confermato', 'Conferma il pagamento della quota.'];
  }
  return null;
}

/** Valore di un campo di testo del modulo (i campi non sono controllati da React). */
const campo = (f: HTMLFormElement | null, k: string): string =>
  ((f?.elements.namedItem(k) as HTMLInputElement | null)?.value ?? '').trim();
const tesseraScelta = (f: HTMLFormElement | null): Tessera =>
  f?.querySelector<HTMLInputElement>('[name=tessera]:checked')?.value === 'sostenitore'
    ? 'sostenitore'
    : 'partecipante';

const PASSI = ['Tessera', 'Dati personali', 'Dichiarazioni e pagamento'];

interface DatiGoogle {
  nome: string;
  cognome: string;
  email: string | null;
}

export function ModuloAdesione() {
  const form = useRef<HTMLFormElement>(null);
  const radice = useRef<HTMLDivElement>(null);
  const [passo, setPasso] = useState(1);
  const [msg, setMsg] = useState('');
  const [invio, setInvio] = useState(false);
  const [fatto, setFatto] = useState<{ d: Esito; v: Record<string, string> } | null>(null);
  // adesione con Google (change accesso-google): nome, cognome ed email presi dall'account Google
  const me = useMe();
  // controllo anti-robot all'ultimo passaggio (change moduli-anti-robot); giro cambia dopo un invio non riuscito
  const chiaveTurnstile = me.data?.turnstile ?? null;
  const [giro, setGiro] = useState(0);
  const [esito] = useEsitoAccesso();
  const [google, setGoogle] = useState<DatiGoogle | null>(null);
  // "Non sono io": su un dispositivo condiviso i dati di Google possono essere di chi l'ha usato prima
  // (change limiti-moduli-pubblici)
  const [senzaGoogle, setSenzaGoogle] = useState(false);
  // pagamento con PayPal solo se il direttivo l'ha acceso (change rinnovo-con-ricevuta)
  const paypal = useImpostazioni().data?.paypal ?? null;
  const [modo, setModo] = useState<'bonifico' | 'paypal'>('bonifico');
  const conPaypal = !!paypal && modo === 'paypal';
  // tessera e nome per la nota di PayPal, letti dal modulo a ogni cambio di passaggio
  const [chi, setChi] = useState<{ tessera: Tessera; nome: string; cognome: string }>({
    tessera: 'partecipante',
    nome: '',
    cognome: '',
  });
  useEffect(() => {
    if (esito !== 'google' && esito !== 'non-socio') return;
    api<{ dati: DatiGoogle | null }>('/api/auth/google/adesione')
      .then((r) => setGoogle(r.dati))
      .catch(() => undefined);
  }, [esito]);
  // i dati di Google riempiono solo i campi ancora vuoti (l'email è sempre quella di Google): il modulo non si
  // rimonta e non perde quello che si è già scritto
  useEffect(() => {
    const f = form.current;
    if (!google || !f) return;
    const metti = (nome: string, valore: string | null | undefined, sempre = false) => {
      const el = f.elements.namedItem(nome);
      if (valore && el instanceof HTMLInputElement && (sempre || !el.value.trim())) el.value = valore;
    };
    metti('email', google.email, true);
    metti('nome', google.nome);
    metti('cognome', google.cognome);
  }, [google]);

  const nonSonoIo = () => {
    const f = form.current;
    const svuota = (nome: string, valore: string | null | undefined) => {
      const el = f?.elements.namedItem(nome);
      if (el instanceof HTMLInputElement && valore && el.value === valore) el.value = '';
    };
    svuota('email', google?.email);
    svuota('nome', google?.nome);
    svuota('cognome', google?.cognome);
    setGoogle(null);
    setSenzaGoogle(true);
    vai(1, false);
    // il server usa quei dati solo se il modulo lo dichiara: se la richiesta non riesce scadono da soli
    void api('/api/auth/google/adesione', { method: 'DELETE' }).catch(() => undefined);
    // il pulsante sparisce: chi usa la tastiera riparte dall'email
    setTimeout(() => (f?.elements.namedItem('email') as HTMLInputElement | null)?.focus(), 0);
  };
  const vai = (n: number, scorri = true) => {
    const f = form.current;
    setChi({ tessera: tesseraScelta(f), nome: campo(f, 'nome'), cognome: campo(f, 'cognome') });
    setPasso(n);
    setMsg('');
    if (scorri) radice.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const evidenzia = ([campo, testo]: Errore) => {
    const p = PASSO_DI[campo];
    if (p && p !== passo) vai(p);
    setMsg(testo);
    const el = form.current?.querySelector<HTMLInputElement>(`[name="${campo}"]`);
    if (el) {
      el.setAttribute('aria-invalid', 'true');
      // il fieldset del passaggio diventa visibile al render successivo
      setTimeout(() => el.focus(), 0);
      el.addEventListener('input', () => el.removeAttribute('aria-invalid'), { once: true });
    }
  };
  const avanti = () => {
    const f = form.current;
    if (!f) return;
    const e = controlla(f, passo);
    if (e) evidenzia(e);
    else vai(passo + 1);
  };
  const invia = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const f = ev.currentTarget;
    for (const n of [1, 2, 3]) {
      const e = controlla(f, n);
      if (e) return evidenzia(e);
    }
    if (!tokenPronto(chiaveTurnstile, f)) return setMsg(ATTENDI_TURNSTILE);
    setInvio(true);
    try {
      const dati = new FormData(f);
      // arrivato dal link "Porta un amico" di un socio (change area-soci-nuove-funzioni)
      const amico = amicoSalvato();
      if (amico) dati.set('amico', amico);
      const r = await fetch('/api/richiesta', { method: 'POST', body: dati, credentials: 'same-origin' });
      let d: Partial<Esito> & { errore?: string; campo?: string } = {};
      try {
        d = (await r.json()) as typeof d;
      } catch {
        // risposta senza JSON
      }
      if (!r.ok) {
        // il token è già stato usato (o rifiutato): se ne chiede uno nuovo per il prossimo invio
        setGiro((g) => g + 1);
        if (d.campo) evidenzia([d.campo, d.errore || 'Controlla i dati.']);
        else setMsg(d.errore || 'Invio non riuscito, riprova.');
        return;
      }
      const v: Record<string, string> = {};
      dati.forEach((x, k) => {
        if (typeof x === 'string') v[k] = x;
      });
      // la richiesta è arrivata anche se la risposta non si legge: i dati per pagare sono sempre gli stessi
      setFatto({
        d: {
          causale: `${v.tessera === 'sostenitore' ? 'Sostenitore' : 'Partecipante'} - ${v.nome} ${v.cognome}`,
          intestatario: 'Tre Quinti Trekking APS',
          iban: IBAN,
          emailRicevute: 'trequintitrekking@gmail.com',
          ricevuta_caricata: false,
          ...d,
        },
        v,
      });
      radice.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch {
      setMsg('Connessione assente: la richiesta non è partita. Riprova quando sei online.');
    } finally {
      setInvio(false);
    }
  };

  if (fatto) return <Conferma {...fatto} radice={radice} paypal={conPaypal ? paypal : null} />;

  return (
    <div className="card modulo-isc" id="adesione" ref={radice}>
      <h2>Iscriviti a Tre Quinti Trekking</h2>
      <p className="meta">
        Prima di inviare leggi lo <LinkScheda a="/statuto">Statuto</LinkScheda> e il{' '}
        <a href={REGOLAMENTO_URL} target="_blank" rel="noopener">
          Regolamento escursioni
        </a>
        : servono circa 3 minuti.
      </p>
      {esito === 'non-socio' && !senzaGoogle && (
        <Messaggio testo="Non risulta un socio con questo account Google. Se sei già socio entra con email e password e poi usa Collega Google dal Profilo. Se vuoi iscriverti, completa la richiesta qui sotto: i dati del tuo account Google sono già inseriti." />
      )}
      {google ? (
        <>
          <Messaggio
            ok
            testo={
              google.email
                ? `Stai usando l'account Google ${google.email}. Con questo account entrerai nell'area soci dopo l'approvazione del direttivo.`
                : 'Nome e cognome sono presi dal tuo account Google.'
            }
          />
          <p>
            <button type="button" className="btn sec pic" onClick={nonSonoIo}>
              Non sono io, compilo a mano
            </button>
          </p>
        </>
      ) : (
        me.data?.google && (
          <>
            <PulsanteGoogle scopo="adesione" testo="Compila con Google" />
            <p className="oppure">oppure compila a mano</p>
          </>
        )
      )}
      <ol className="passi" aria-label="Avanzamento">
        {PASSI.map((t, i) => (
          <li
            key={t}
            className={i + 1 === passo ? 'on' : i + 1 < passo ? 'fatto' : ''}
            aria-current={i + 1 === passo ? 'step' : undefined}
          >
            {t}
          </li>
        ))}
      </ol>
      <form ref={form} onSubmit={invia} noValidate>
        <fieldset className={passo === 1 ? '' : 'nascosto'}>
          <legend className="nascosto">Tessera</legend>
          <label htmlFor="i-email">Email *</label>
          <input
            id="i-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            defaultValue={google?.email ?? undefined}
            readOnly={!!google?.email}
          />
          <p className="etichetta">Quale tessera vuoi? *</p>
          <div className="scelte-tessera">
            <label className="scelta">
              <input type="radio" name="tessera" value="partecipante" required defaultChecked />
              <span>
                <b>Partecipante – 15 €</b>
                <br />
                Per le escursioni. Dura 365 giorni e comprende l&apos;assicurazione RCT e infortuni AICS.
              </span>
            </label>
            <label className="scelta">
              <input type="radio" name="tessera" value="sostenitore" />
              <span>
                <b>Sostenitore – 10 €</b>
                <br />
                Per sostenerci, senza assicurazione. Diventa partecipante aggiungendo 5,50 €.
              </span>
            </label>
          </div>
          <p className="meta">
            Per un&apos;escursione che parte tra meno di 4 giorni l&apos;assicurazione potrebbe non attivarsi in tempo:
            in quel caso si firma una liberatoria.
          </p>
          <label className="check">
            <input type="checkbox" name="maggiorenne" required /> Dichiaro di essere maggiorenne. Se sei minorenne
            scrivici a trequintitrekking@gmail.com: ti spieghiamo come fare.
          </label>
        </fieldset>
        <fieldset className={passo === 2 ? '' : 'nascosto'}>
          <legend className="nascosto">Dati personali</legend>
          <div className="riga">
            <div>
              <label htmlFor="i-nome">Nome *</label>
              <input
                id="i-nome"
                name="nome"
                required
                maxLength={80}
                autoComplete="given-name"
                defaultValue={google?.nome || undefined}
              />
            </div>
            <div>
              <label htmlFor="i-cognome">Cognome *</label>
              <input
                id="i-cognome"
                name="cognome"
                required
                maxLength={80}
                autoComplete="family-name"
                defaultValue={google?.cognome || undefined}
              />
            </div>
          </div>
          <div className="riga">
            <div>
              <label htmlFor="i-luogo">Città di nascita *</label>
              <input id="i-luogo" name="luogo_nascita" required maxLength={80} />
            </div>
            <div>
              <label htmlFor="i-nascita">Data di nascita *</label>
              <input id="i-nascita" name="data_nascita" type="date" required autoComplete="bday" />
            </div>
          </div>
          <label htmlFor="i-ind">Indirizzo di residenza (via e numero civico) *</label>
          <input id="i-ind" name="indirizzo" required maxLength={150} autoComplete="street-address" />
          <div className="riga">
            <div>
              <label htmlFor="i-cap">CAP *</label>
              <input
                id="i-cap"
                name="cap"
                required
                inputMode="numeric"
                maxLength={5}
                pattern="\d{5}"
                autoComplete="postal-code"
              />
            </div>
            <div>
              <label htmlFor="i-comune">Comune *</label>
              <input id="i-comune" name="comune" required maxLength={80} autoComplete="address-level2" />
            </div>
            <div>
              <label htmlFor="i-prov">Provincia (sigla) *</label>
              <input
                id="i-prov"
                name="provincia"
                required
                maxLength={2}
                placeholder="LU"
                style={{ textTransform: 'uppercase' }}
              />
            </div>
          </div>
          <div className="riga">
            <div>
              <label htmlFor="i-cf">Codice fiscale *</label>
              <input
                id="i-cf"
                name="codice_fiscale"
                required
                maxLength={16}
                style={{ textTransform: 'uppercase' }}
                autoComplete="off"
              />
            </div>
            <div>
              <label htmlFor="i-tel">Telefono *</label>
              <input id="i-tel" name="telefono" type="tel" required maxLength={20} autoComplete="tel" />
            </div>
          </div>
        </fieldset>
        <fieldset className={passo === 3 ? '' : 'nascosto'}>
          <legend className="nascosto">Dichiarazioni e pagamento</legend>
          <div className="riq riq-info">
            <div>
              <p>
                Chiedo di iscrivermi a Tre Quinti Trekking APS e dichiaro di aver letto lo Statuto e il Regolamento
                interno, di accettarli e rispettarli e di impegnarmi a versare la quota annuale.
              </p>
              <details>
                <summary>Informativa sul trattamento dei dati personali</summary>
                <p>
                  Titolare del trattamento è Tre Quinti Trekking APS, 55100 Lucca, C.F. 92073950468
                  (trequintitrekking@gmail.com). I dati del modulo servono a gestire l&apos;iscrizione e il rapporto
                  associativo: libro soci, assicurazione AICS, comunicazioni sulle attività. La base giuridica è
                  l&apos;adesione all&apos;associazione e gli obblighi di legge per gli enti del Terzo settore (art. 6,
                  par. 1, lett. b e c del Regolamento UE 2016/679). I dati sono letti solo dal direttivo, sono
                  trascritti nel registro dei soci e non vengono ceduti a terzi, salvo l&apos;ente assicurativo per la
                  copertura. Sul sito i dati anagrafici restano al massimo 12 mesi dopo l&apos;esame della richiesta;
                  nel registro dei soci per il tempo richiesto dalla legge. Puoi chiedere accesso, rettifica o
                  cancellazione scrivendo all&apos;indirizzo sopra e puoi presentare reclamo al Garante per la
                  protezione dei dati personali.
                </p>
                <p>
                  Il consenso a foto e riprese e quello alla pubblicazione sono facoltativi, non influiscono
                  sull&apos;iscrizione e si possono revocare in ogni momento.
                </p>
              </details>
            </div>
          </div>
          <label className="check">
            <input type="checkbox" name="accetta_condizioni" required /> Ho letto e accetto le condizioni e l&apos;
            <LinkScheda a="/privacy">informativa</LinkScheda>. *
          </label>
          <p className="etichetta">Foto e riprese durante le attività, per i soli fini dello Statuto *</p>
          <div className="si-no">
            <label>
              <input type="radio" name="foto_riprese" value="si" required /> Autorizzo
            </label>
            <label>
              <input type="radio" name="foto_riprese" value="no" /> Non autorizzo
            </label>
          </div>
          <p className="etichetta">Pubblicazione di foto e video in cui sono riconoscibile, sul sito e sui social *</p>
          <div className="si-no">
            <label>
              <input type="radio" name="pubblicazione" value="si" required /> Autorizzo
            </label>
            <label>
              <input type="radio" name="pubblicazione" value="no" /> Non autorizzo
            </label>
          </div>
          <div className="pagamento">
            <h3>Pagamento della quota</h3>
            {paypal && (
              <fieldset className="domanda">
                <legend>Come paghi?</legend>
                <div className="si-no">
                  <label>
                    <input
                      type="radio"
                      name="pagamento"
                      value="bonifico"
                      checked={modo === 'bonifico'}
                      onChange={() => setModo('bonifico')}
                    />{' '}
                    Bonifico
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="pagamento"
                      value="paypal"
                      checked={modo === 'paypal'}
                      onChange={() => setModo('paypal')}
                    />{' '}
                    PayPal
                  </label>
                </div>
              </fieldset>
            )}
            {conPaypal && paypal ? (
              <PagaConPaypal
                nome={paypal}
                tessera={chi.tessera}
                causale={causaleDi(chi.tessera, chi.nome || 'Nome', chi.cognome || 'Cognome')}
              />
            ) : (
              <>
                <p>
                  Bonifico a <b>Tre Quinti Trekking APS</b>
                  <br />
                  IBAN <b className="iban">{IBAN}</b> <Copia testo={IBAN} />
                </p>
                <p className="meta">
                  Causale: &quot;Partecipante - Nome Cognome&quot; oppure &quot;Sostenitore - Nome Cognome&quot;, con il
                  nome di chi paga. Un bonifico può coprire più tessere, ma ogni persona compila il proprio modulo.
                </p>
              </>
            )}
            <p className="etichetta">Ricevuta del pagamento (facoltativa)</p>
            <CaricaRicevuta id="i-ric" avvisa={setMsg} />
            <p className="meta">
              Se non la carichi ora, mandala a trequintitrekking@gmail.com con oggetto &quot;Ricevuta pagamento - Nome
              Cognome&quot;.
            </p>
          </div>
          <label className="check">
            <input type="checkbox" name="bonifico_confermato" required />{' '}
            {conPaypal ? 'Confermo di aver pagato con PayPal' : 'Confermo di aver fatto il bonifico'} (o che lo faccio
            ora): senza pagamento la richiesta non viene accolta. *
          </label>
          {passo === 3 && <AntiRobot chiave={chiaveTurnstile} giro={giro} />}
        </fieldset>
        {google?.email && <input type="hidden" name="con_google" value="1" />}
        <input name="sito" className="nascosto" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        <div role="alert">{msg && <div className="msg err">{msg}</div>}</div>
        <div className="passi-nav">
          {passo > 1 && (
            <button type="button" className="btn sec" onClick={() => vai(passo - 1)}>
              Indietro
            </button>
          )}
          {passo < 3 ? (
            <button type="button" className="btn" id="adAvanti" onClick={avanti}>
              Avanti
            </button>
          ) : (
            <button className="btn" id="adInvia" disabled={invio}>
              {invio ? 'Invio in corso…' : 'Invia la richiesta'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

function Conferma({
  d,
  v,
  radice,
  paypal,
}: {
  d: Esito;
  v: Record<string, string>;
  radice: React.RefObject<HTMLDivElement | null>;
  /** nome paypal.me se la persona ha scelto PayPal */
  paypal: string | null;
}) {
  const riepilogo: [string, string][] = [
    ['Tessera', v.tessera === 'sostenitore' ? 'Sostenitore – 10 €' : 'Partecipante – 15 €'],
    ['Nome', `${v.nome} ${v.cognome}`],
    ['Email', v.email ?? ''],
    ['Nascita', `${v.luogo_nascita}, ${v.data_nascita ? dataIt(v.data_nascita) : ''}`],
    ['Residenza', `${v.indirizzo}, ${v.cap} ${v.comune} (${(v.provincia ?? '').toUpperCase()})`],
    ['Codice fiscale', (v.codice_fiscale ?? '').toUpperCase()],
    ['Telefono', v.telefono ?? ''],
    ['Foto e riprese', v.foto_riprese === 'si' ? 'Autorizzo' : 'Non autorizzo'],
    ['Pubblicazione', v.pubblicazione === 'si' ? 'Autorizzo' : 'Non autorizzo'],
  ];
  return (
    <div className="card modulo-isc" ref={radice}>
      <h2>Richiesta inviata</h2>
      <p>
        Grazie {v.nome}! Il direttivo controlla il pagamento e poi ti scrive un&apos;email per entrare nell&apos;area
        soci.
      </p>
      {d.email && (
        <p className="meta">Ti abbiamo mandato un&apos;email con questi dati. Se non la trovi, guarda nello spam.</p>
      )}
      <div className="pagamento">
        <h3>Se non hai ancora pagato</h3>
        {paypal ? (
          <PagaConPaypal
            nome={paypal}
            tessera={v.tessera === 'sostenitore' ? 'sostenitore' : 'partecipante'}
            causale={d.causale}
          />
        ) : (
          <>
            <p>
              Bonifico a <b>{d.intestatario}</b>
              <br />
              IBAN <b className="iban">{d.iban}</b> <Copia testo={d.iban} etichetta="Copia IBAN" />
            </p>
            <p>
              Causale <b>{d.causale}</b> <Copia testo={d.causale} etichetta="Copia causale" />
            </p>
          </>
        )}
        {d.ricevuta_caricata ? (
          <p className="meta">Ricevuta caricata: non serve mandarla per email.</p>
        ) : (
          <p className="meta">
            Manda la ricevuta a {d.emailRicevute} con oggetto &quot;Ricevuta pagamento - {v.nome} {v.cognome}&quot;.
          </p>
        )}
      </div>
      <h3>Riepilogo</h3>
      <dl className="riepilogo">
        {riepilogo.map(([a, b]) => (
          <div key={a} style={{ display: 'contents' }}>
            <dt>{a}</dt>
            <dd>{b}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
