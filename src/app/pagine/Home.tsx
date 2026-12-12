import { img, inquadratura } from '../img';
import { Link } from 'react-router';
import { Icona } from '../componenti/Icona';
import { Fascia, Hero, Messaggio, Principale, Segnaposto } from '../componenti/Pagina';
import { CardEvento, Cartello } from '../componenti/Uscite';
import { MESI, dataIt, giorno } from '../date';
import { useArchivio, useEventi, useImpostazioni, useNumeri } from '../query';

/** Home: stessi contenuti di pagHome del sito storico. */
export function Home() {
  const eventi = useEventi();
  const archivio = useArchivio();
  const numeri = useNumeri();
  const impostazioni = useImpostazioni().data;
  const ev = eventi.data ?? [];
  const prima = ev[0];
  const anni = new Date().getFullYear() - 2018;
  const n = numeri.data;
  const cifre: [number, string][] = n
    ? (
        [
          [anni, 'anni sui sentieri'],
          [n.uscite, 'escursioni nel nostro archivio'],
          [n.soci, 'soci'],
          [n.presenze, 'presenze alle uscite'],
        ] as [number, string][]
      ).filter(([x], k) => (k === 0 ? x > 0 : x >= 10))
    : [];
  const ultima = archivio.data?.find((x) => x.tipo !== 'evento');

  return (
    <>
      <Hero
        titolo="Camminiamo insieme dal 2018. Vieni anche tu."
        testo="Siamo un gruppo di appassionati di montagna di Lucca e dintorni. Non siamo guide: siamo compagni di sentiero, e chi inizia da zero è il benvenuto."
        foto={img('home.jpg')}
        laterale={
          prima || impostazioni?.quizPulsante ? (
            <>
              {prima && <Cartello e={prima} />}
              {impostazioni?.quizPulsante && (
                // riquadro del quiz sotto il cartello (change quiz-annuale)
                <a className="riquadro-quiz" href={impostazioni.quizIndirizzo}>
                  <strong>Quiz della serata</strong>
                  <span>Il sentiero dei quiz è aperto: entra con il codice che ti danno in sala.</span>
                </a>
              )}
            </>
          ) : undefined
        }
      >
        <div className="pulsanti">
          <Link className="btn" to="/associazione#adesione">
            Diventa socio
          </Link>
          <Link className="btn sec" to="/uscite">
            Tutte le uscite
          </Link>
        </div>
      </Hero>
      <Principale>
        <div className="sezione punti">
          <div className="punto">
            <Icona nome="scarpone" />
            <div>
              <h2>Mai camminato in montagna?</h2>
              <p>
                Siamo nati per chi vuole iniziare e non ha compagni con cui farlo. Ti aiutiamo con attrezzatura,
                abbigliamento e tecnica in salita e in discesa.
              </p>
            </div>
          </div>
          <div className="punto">
            <Icona nome="calendario" />
            <div>
              <h2>Escursioni gratuite</h2>
              <p>
                Ogni fine mese pubblichiamo il programma del mese dopo. Per i soci le uscite sono gratuite: serve solo
                la tessera annuale con assicurazione.
              </p>
            </div>
          </div>
          <div className="punto">
            <Icona nome="idea" />
            <div>
              <h2>Proponi un percorso</h2>
              <p>
                I soci possono proporre un&apos;escursione dall&apos;<Link to="/area">area soci</Link>. Il direttivo la
                valuta e la mette in calendario.
              </p>
            </div>
          </div>
        </div>
        <div className="numeri">
          {cifre.map(([x, t]) => (
            <div key={t}>
              <b>{x}</b>
              <span>{t}</span>
            </div>
          ))}
        </div>
        <Fascia nome="fascia-valle" />
        <div className="sezione">
          <h2>Le uscite successive</h2>
          {eventi.isPending ? (
            <Segnaposto quante={2} />
          ) : eventi.isError ? (
            <Messaggio testo={eventi.error.message} />
          ) : ev.length > 1 ? (
            <>
              <div className="fila" tabIndex={0} role="region" aria-label="Le uscite successive">
                {ev.slice(1, 7).map((e) => (
                  <CardEvento key={e.id} e={e} />
                ))}
              </div>
              {ev.length > 3 && (
                <Link className="btn sec" to="/uscite">
                  Vedi tutte le {ev.length} uscite in programma
                </Link>
              )}
            </>
          ) : ev.length ? (
            <div className="card vuoto-msg">Le altre uscite del mese arrivano a fine mese.</div>
          ) : (
            <div className="card vuoto-msg">
              Il programma del prossimo mese arriva a fine mese: seguici sul canale Telegram per non perderlo.
            </div>
          )}
        </div>
        <Fascia nome="fascia-crinale" />
        <div className="sezione">
          <h2>Ultima escursione</h2>
          {ultima && (
            <div className="card evento">
              <div className="data">
                <b>{giorno(ultima.data).getDate()}</b>
                <span>{MESI[giorno(ultima.data).getMonth()]}</span>
              </div>
              <div style={{ flex: 1 }}>
                <h3>{ultima.titolo}</h3>
                <div className="meta">{dataIt(ultima.data)}</div>
                <img
                  src={img('ultima.jpg')}
                  alt=""
                  style={{
                    width: '100%',
                    maxHeight: 340,
                    objectFit: 'cover',
                    objectPosition: inquadratura('ultima.jpg'),
                    borderRadius: 'var(--r-s)',
                    marginTop: '.6rem',
                  }}
                  onError={(e) => e.currentTarget.remove()}
                />
                <div style={{ marginTop: '.6rem' }}>
                  <Link className="btn sec pic" to="/uscite?vista=archivio">
                    Archivio escursioni
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </Principale>
    </>
  );
}
