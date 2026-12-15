import { SulleMontagne, filo, ritardo, sulCrinale } from './comune';
import './festone.css';

// Festone sul crinale per il compleanno dell'associazione e per la ricorrenza a scelta (change tema-stagionale).

const DA = 300;
const A = 1000;
const PASSI = 28;
const SU = 14;
const COLORI = ['oro', 'bianco', 'rosa', 'verde'];

export default function Festone() {
  const punti = Array.from({ length: PASSI / 2 }, (_, i) => DA + ((A - DA) * (i * 2 + 1)) / PASSI);
  return (
    <>
      <SulleMontagne>
        <path className="st-filo" d={filo(DA, A, SU, PASSI)} />
      </SulleMontagne>
      {punti.map((x, i) => (
        <span
          key={x}
          className={'st bandierina ' + COLORI[i % 4]}
          // il punto dispari del filo pende di 3: la bandierina parte da lì
          style={sulCrinale(x, SU - 3 - 12, ritardo(i * 0.1))}
        />
      ))}
    </>
  );
}
