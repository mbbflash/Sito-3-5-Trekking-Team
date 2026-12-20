import { Link } from 'react-router';
import { Principale } from '../componenti/Pagina';
import { INFORMATIVA, INFORMATIVA_AGGIORNATA, REGOLAMENTO_URL, STATUTO_SINTESI, STATUTO_URL } from '../dati';
import { titoloPagina } from '../../shared/titoli';
import { useTitolo } from '../titolo';
import { htmlFidato } from '../fidato';

// Informativa e statuto (change privacy-e-statuto, spec privacy): testi fissi con qualche <b> e link, scritti nel codice.
const Html = ({ html }: { html: string }) => <p dangerouslySetInnerHTML={{ __html: htmlFidato(html) }} />;
const idSezione = (i: number) => `privacy-${i + 1}`;

export function Privacy() {
  useTitolo(titoloPagina('Informativa privacy'));
  return (
    <Principale>
      <div className="testo-legale">
        <h2>Informativa privacy</h2>
        <p className="meta">Ultimo aggiornamento: {INFORMATIVA_AGGIORNATA}</p>
        {/* indice: link che scorrono alla sezione senza toccare l'indirizzo (in anteprima il # è del router).
            div con ruolo e non <nav>: le regole di nav sono quelle della barra in alto */}
        <div className="indice-legale" role="navigation" aria-label="Indice dell'informativa">
          <b>In questa pagina</b>
          <ol>
            {INFORMATIVA.map(([titolo], i) => (
              <li key={titolo}>
                <a
                  href={`#${idSezione(i)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    const sezione = document.getElementById(idSezione(i));
                    sezione?.scrollIntoView({ block: 'start' });
                    sezione?.focus({ preventScroll: true });
                  }}
                >
                  {titolo}
                </a>
              </li>
            ))}
          </ol>
        </div>
        {INFORMATIVA.map(([titolo, paragrafi], i) => (
          <section key={titolo}>
            <h3 id={idSezione(i)} tabIndex={-1}>
              {titolo}
            </h3>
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
  useTitolo(titoloPagina('Statuto'));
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
