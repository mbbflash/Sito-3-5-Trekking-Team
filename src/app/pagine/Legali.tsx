import { Link } from 'react-router';
import { Principale } from '../componenti/Pagina';
import { INFORMATIVA, INFORMATIVA_AGGIORNATA, REGOLAMENTO_URL, STATUTO_SINTESI, STATUTO_URL } from '../dati';
import { titoloPagina } from '../../shared/titoli';
import { useTitolo } from '../titolo';

// Informativa e statuto (change privacy-e-statuto, spec privacy): testi fissi con qualche <b> e link, scritti nel codice.
const Html = ({ html }: { html: string }) => <p dangerouslySetInnerHTML={{ __html: html }} />;

export function Privacy() {
  useTitolo(titoloPagina('Informativa privacy'));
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
