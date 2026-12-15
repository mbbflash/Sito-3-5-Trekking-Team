import { SulleMontagne, filo, ritardo, sulCrinale } from './comune';
import './natale.css';

// Natale (change tema-stagionale): lucine lungo il crinale che si accendono una per volta, stella sulla vetta.

const DA = 460;
const A = 1000;
const PASSI = 26;
const SU = 9;
const COLORI = ['oro', 'rosa', 'bianca'];

export default function Natale() {
  const lucine = Array.from({ length: PASSI / 2 + 1 }, (_, i) => DA + ((A - DA) * i * 2) / PASSI);
  return (
    <>
      <SulleMontagne>
        <path className="st-filo" d={filo(DA, A, SU, PASSI)} />
      </SulleMontagne>
      {lucine.map((x, i) => (
        <span
          key={x}
          className={'st lucina ' + COLORI[i % COLORI.length]}
          style={sulCrinale(x, SU - 4, ritardo((i * 0.37) % 2.4))}
        />
      ))}
      <svg className="st stella" viewBox="0 0 24 24" style={sulCrinale(700, 20)}>
        <path d="M12 1.5l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.6l-6.4 3.5L7 14l-5.3-5 7.2-.9z" />
      </svg>
    </>
  );
}
