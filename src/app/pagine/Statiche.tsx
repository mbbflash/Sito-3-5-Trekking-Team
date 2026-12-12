import { img } from '../img';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Icona } from '../componenti/Icona';
import { ModuloAdesione } from '../componenti/ModuloAdesione';
import { Hero, Principale } from '../componenti/Pagina';
import {
  CONVENZIONI,
  DIRETTIVO,
  FAQ,
  FONDATORI,
  INFORMATIVA,
  INFORMATIVA_AGGIORNATA,
  REGOLAMENTO_URL,
  STATUTO_SINTESI,
  STATUTO_URL,
  TELEGRAM_CHAT,
} from '../dati';

// Pagine con contenuti fissi, stessi testi del sito storico.

const iniziali = (n: string) =>
  n
    .split(' ')
    .map((x) => x[0])
    .slice(0, 2)
    .join('');

// Foto del membro del direttivo; senza foto, o se non si carica, le iniziali (change direttivo-con-foto).
function FotoMembro({ nome, foto }: { nome: string; foto?: string }) {
  const [rotta, setRotta] = useState(false);
  if (!foto || rotta) return <div className="iniz">{iniziali(nome)}</div>;
  return (
    <img
      className="iniz foto"
      src={img(foto)}
      alt={nome}
      width={64}
      height={64}
      loading="lazy"
      onError={() => setRotta(true)}
    />
  );
}

export function Associazione() {
  const { hash, key } = useLocation();
  // "Diventa socio" (menu, home, fascia in fondo) porta qui con #adesione: il modulo deve essere già in vista.
  // Il ritardo lascia passare lo scorrimento in cima che il layout fa a ogni cambio di pagina.
  useEffect(() => {
    if (hash !== '#adesione') return;
    const t = setTimeout(() => document.getElementById('adesione')?.scrollIntoView({ block: 'start' }), 60);
    return () => clearTimeout(t);
  }, [hash, key]);
  return (
    <>
      <Hero
        titolo="Diventa socio e cammina con noi"
        testo="La tessera dura un anno: copre l'assicurazione per le uscite e ti dà accesso agli sconti dei partner e all'area soci."
        foto={img('associazione.jpg')}
        classe="hero-corto"
      >
        <div className="pulsanti">
          <a
            className="btn"
            href="#adesione"
            onClick={(e) => {
              e.preventDefault();
              document.getElementById('adesione')?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            Vai al modulo
          </a>
        </div>
      </Hero>
      <Principale classe="pag-associazione">
        <div className="sezione iscr-griglia">
          <ModuloAdesione />
          <aside className="iscr-lato">
            <div className="card">
              <h3>Cosa comprende la tessera</h3>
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
              <h3>Dubbi?</h3>
              <p style={{ margin: 0 }}>
                Leggi le <Link to="/faq">domande frequenti</Link> oppure scrivici a trequintitrekking@gmail.com.
              </p>
            </div>
          </aside>
        </div>
        <div className="sezione griglia">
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
            {DIRETTIVO.map((m) => (
              <div key={m.nome} className="card persona">
                <FotoMembro nome={m.nome} foto={m.foto} />
                <div>
                  <b>{m.nome}</b>
                  <div className="meta">{m.ruolo}</div>
                </div>
              </div>
            ))}
          </div>
          <p className="meta">Soci fondatori: i membri del direttivo e {FONDATORI.join(' e ')}.</p>
        </div>
      </Principale>
    </>
  );
}

export function Convenzioni() {
  return (
    <>
      <Hero
        titolo="Convenzioni"
        testo={
          <>
            Riservate ai soci con tessera valida. Sei un&apos;attività e vuoi diventare partner?{' '}
            <Link to="/contatti">Scrivici</Link>.
          </>
        }
        foto={img('fascia-pianoro.jpg')}
        classe="hero-corto"
      />
      <Principale>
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
    </>
  );
}

export function Faq() {
  return (
    <>
      <Hero
        titolo="Domande frequenti"
        testo="Come funzionano uscite, tessera e iscrizioni: le risposte alle domande che ci fanno più spesso."
        foto={img('fascia-valle.jpg')}
        classe="hero-corto"
      />
      <Principale>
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
    </>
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
    <>
      <Hero
        titolo="Contatti e social"
        testo="Scrivici o seguici sui canali: lì arrivano il programma del mese e le foto delle uscite."
        foto={img('associazione.jpg')}
        classe="hero-corto"
      />
      <Principale>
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
    </>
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

// Informativa e statuto (change privacy-e-statuto, spec privacy): testi fissi con qualche <b> e link, scritti nel codice.
const Html = ({ html }: { html: string }) => <p dangerouslySetInnerHTML={{ __html: html }} />;

export function Privacy() {
  return (
    <Principale>
      <div className="testo-legale">
        <h2>Informativa privacy</h2>
        <p className="meta">Ultimo aggiornamento: {INFORMATIVA_AGGIORNATA}</p>
        {INFORMATIVA.map(([titolo, paragrafi]) => (
          <section key={titolo}>
            <h3>{titolo}</h3>
            {paragrafi.map((p) => (
              <Html key={p} html={p} />
            ))}
          </section>
        ))}
      </div>
    </Principale>
  );
}

export function Statuto() {
  return (
    <Principale>
      <div className="testo-legale">
        <h2>Statuto e regolamento</h2>
        {STATUTO_SINTESI.map((p) => (
          <Html key={p} html={p} />
        ))}
        <p style={{ display: 'flex', gap: '.6rem', flexWrap: 'wrap' }}>
          <a className="btn" href={STATUTO_URL} target="_blank" rel="noopener">
            Leggi lo statuto
          </a>
          <a className="btn sec" href={REGOLAMENTO_URL} target="_blank" rel="noopener">
            Leggi il regolamento escursioni
          </a>
        </p>
        <p className="meta">
          Per i dati personali vedi l&apos;<Link to="/privacy">informativa privacy</Link>.
        </p>
      </div>
    </Principale>
  );
}
