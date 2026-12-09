import { Link } from 'react-router';
import { Icona } from '../componenti/Icona';
import { Hero, Principale } from '../componenti/Pagina';
import { CONVENZIONI, DIRETTIVO, FAQ, FONDATORI, TELEGRAM_CHAT } from '../dati';

// Pagine con contenuti fissi, stessi testi di src/pagina.html.

const iniziali = (n: string) =>
  n
    .split(' ')
    .map((x) => x[0])
    .slice(0, 2)
    .join('');

export function Associazione() {
  return (
    <>
      <Hero
        titolo="Diventa socio e cammina con noi"
        testo="La tessera dura un anno: copre l'assicurazione per le uscite e ti dà accesso agli sconti dei partner e all'area soci."
        foto="/img/associazione.jpg"
      >
        <div className="pulsanti">
          <a className="btn" href="/#associazione">
            Diventa socio
          </a>
        </div>
      </Hero>
      <Principale classe="pag-associazione">
        <div className="sezione">
          <h2>Le tessere</h2>
          <p className="meta">
            Valide 365 giorni. Includono l&apos;affiliazione ad{' '}
            <a href="https://www.aics.it/" target="_blank" rel="noopener">
              AICS
            </a>
            .
          </p>
          <div className="griglia">
            <div className="tessera">
              <h3>Socio partecipante</h3>
              <div className="prezzo">15 €</div>
              <p>
                Per chi viene alle escursioni. <b>Include l&apos;assicurazione RC e infortuni</b>, obbligatoria per
                partecipare alle uscite, più tutti i vantaggi dei soci.
              </p>
            </div>
            <div className="tessera" style={{ borderColor: 'var(--bordo)' }}>
              <h3>Socio sostenitore</h3>
              <div className="prezzo">10 €</div>
              <p>
                Per chi vuole sostenerci e avere i vantaggi dei soci, <b>senza assicurazione</b>. Si può trasformare in
                tessera partecipante aggiungendo l&apos;assicurazione (5,50 €).
              </p>
            </div>
          </div>
        </div>
        <div className="sezione griglia">
          <div className="card">
            <h3>Cosa comprende</h3>
            <ul style={{ paddingLeft: '1.1rem', margin: 0 }}>
              <li>Partecipazione a tutte le escursioni, gratuite</li>
              <li>Assicurazione RC e infortuni (tessera partecipante)</li>
              <li>Sconti AICS su viaggi e negozi</li>
              <li>
                Prezzi speciali dai nostri <Link to="/convenzioni">partner convenzionati</Link>
              </li>
              <li>Possibilità di proporre escursioni</li>
              <li>Consulenza gratuita sul trekking</li>
              <li>Eventi riservati ai soci e accesso all&apos;area soci</li>
            </ul>
          </div>
          <div className="card">
            <h3>Perché in gruppo</h3>
            <p>
              Chi conosce il sentiero lo spiega a chi non c&apos;è mai stato, ci si aspetta sulle salite e si
              organizzano i passaggi in auto.
            </p>
            <h3>La nostra missione</h3>
            <p style={{ margin: 0 }}>
              Valorizzare il territorio toscano e non solo, promuovere l&apos;educazione ambientale e
              l&apos;escursionismo come strada per il benessere. In futuro vogliamo recuperare vecchi sentieri insieme a
              enti pubblici e privati. Siamo accompagnatori, non guide ambientali o alpine.
            </p>
          </div>
        </div>
        <div className="sezione">
          <h2>La nostra storia</h2>
          <div className="card">
            <p>
              Tutto comincia il <b>21 aprile 2018</b>: Edo, Delpi e Busi salgono sul Monte Corchia, 1200 metri di
              dislivello. Seguono altre uscite; gli amici vedono le foto e chiedono di venire, poi arrivano gli amici
              degli amici.
            </p>
            <p>
              Da lì nasce l&apos;idea: un gruppo per chi non sa da dove iniziare o con chi camminare. Negli anni abbiamo
              percorso la Via degli Dei, la Via Francigena, le Alpi Apuane e l&apos;Appennino, di giorno e di notte, con
              il sole e con la pioggia.
            </p>
            <p style={{ margin: 0 }}>
              Oggi siamo un&apos;associazione di promozione sociale riconosciuta, iscritta al RUNTS.
            </p>
          </div>
        </div>
        <div className="sezione">
          <h2>Comitato direttivo</h2>
          <div className="griglia">
            {DIRETTIVO.map(([n, r]) => (
              <div key={n} className="card persona">
                <div className="iniz">{iniziali(n)}</div>
                <div>
                  <b>{n}</b>
                  <div className="meta">{r}</div>
                </div>
              </div>
            ))}
          </div>
          <p className="meta">Soci fondatori: i membri del direttivo e {FONDATORI.join(' e ')}.</p>
        </div>
        <div className="sezione" id="adesione">
          <div className="card">
            <h2>Richiesta di iscrizione</h2>
            <p>
              Il modulo in tre passaggi arriva in questa versione nella prossima fase. Per ora si compila nel sito
              attuale.
            </p>
            <a className="btn" href="/#associazione">
              Compila il modulo
            </a>
          </div>
        </div>
      </Principale>
    </>
  );
}

export function Convenzioni() {
  return (
    <Principale>
      <h2>Convenzioni</h2>
      <p className="meta">
        Riservate ai soci con tessera valida. Sei un&apos;attività e vuoi diventare partner?{' '}
        <Link to="/contatti">Scrivici</Link>.
      </p>
      <div className="griglia">
        {CONVENZIONI.map((c) => (
          <div key={c.nome} className="card">
            <h3>{c.nome}</h3>
            <div className="meta">{c.tipo}</div>
            <p style={{ margin: '.7rem 0' }}>
              <span className="tag terra">offerta</span> {c.offerta}
            </p>
            <p className="meta" style={{ margin: '.3rem 0' }}>
              Come: {c.come}
            </p>
            {c.indirizzo && (
              <p className="meta" style={{ margin: '.3rem 0' }}>
                <Icona nome="luogo" /> {c.indirizzo}
              </p>
            )}
            {c.tel && (
              <p className="meta" style={{ margin: '.3rem 0' }}>
                <Icona nome="telefono" /> <a href={'tel:' + c.tel.replace(/ /g, '')}>{c.tel}</a>
              </p>
            )}
            <div>
              {c.link.map(([n, u]) => (
                <a key={u} href={u} target="_blank" rel="noopener" style={{ marginRight: '.7rem' }}>
                  {n}
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Principale>
  );
}

export function Faq() {
  return (
    <Principale>
      <h2>Domande frequenti</h2>
      <div className="faq">
        {FAQ.map(([d, r], i) => (
          <details key={d} open={i === 0}>
            <summary>{d}</summary>
            {/* testi fissi scritti nel codice, con qualche <b> */}
            <p style={{ margin: '.6rem 0 0' }} dangerouslySetInnerHTML={{ __html: r }} />
          </details>
        ))}
      </div>
      <p className="meta">
        Non trovi la risposta? <Link to="/contatti">Contattaci</Link>.
      </p>
    </Principale>
  );
}

const CANALI: [string, string, string, string][] = [
  [
    'megafono',
    'https://t.me/trequintitrek',
    'Canale news Telegram',
    'Solo annunci degli organizzatori: ogni nuova escursione arriva qui.',
  ],
  ['chat', TELEGRAM_CHAT, 'Gruppo chat e foto', 'Foto delle uscite, anticipazioni e accordi per i passaggi in auto.'],
  ['foto', 'https://www.instagram.com/trequintitrek/', 'Instagram', '@trequintitrek'],
  ['persone', 'https://www.facebook.com/trequintitrek/', 'Facebook', 'Tre Quinti Trek'],
];

export function Contatti() {
  return (
    <Principale>
      <h2>Contatti e social</h2>
      <div className="griglia">
        <div className="card">
          <h3>Scrivici</h3>
          <p>
            <Icona nome="posta" /> <a href="mailto:trequintitrekking@gmail.com">trequintitrekking@gmail.com</a>
            <br />
            <Icona nome="telefono" /> <a href="tel:+393336717844">+39 333 671 7844</a>
            <br />
            PEC: trequintitrekking@pec.it
          </p>
          <p className="meta" style={{ margin: 0 }}>
            Tre Quinti Trekking APS, 55100 Lucca
            <br />
            C.F. 92073950468
          </p>
        </div>
        {CANALI.map(([ico, url, titolo, testo]) => (
          <a key={url} className="card canale" href={url} target="_blank" rel="noopener">
            <Icona nome={ico} />
            <div>
              <h3 style={{ margin: 0 }}>{titolo}</h3>
              <div className="meta">{testo}</div>
            </div>
          </a>
        ))}
      </div>
    </Principale>
  );
}

/** Segnaposto: l'area soci arriva nelle prossime PR della fase 2. */
export function Area() {
  return (
    <Principale classe="area">
      <div className="card">
        <h2>Area soci</h2>
        <p>
          L&apos;area soci di questa nuova versione è in costruzione. Intanto si usa quella del sito attuale, con le
          stesse credenziali.
        </p>
        <a className="btn" href="/#area">
          Vai all&apos;area soci
        </a>
      </div>
    </Principale>
  );
}

export function NonTrovata() {
  return (
    <Principale>
      <div className="card">
        <h2>Pagina non trovata</h2>
        <p>
          L&apos;indirizzo non corrisponde a nessuna pagina. <Link to="/">Torna alla home</Link>.
        </p>
      </div>
    </Principale>
  );
}
