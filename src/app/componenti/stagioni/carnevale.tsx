import { inCielo, ritardo, sulCrinale } from './comune';
import './carnevale.css';

// Carnevale (change tema-stagionale): coriandoli nei colori del sito che cadono una volta e restano fermi.

const COLORI = ['oro', 'rosa', 'bianco', 'verde'];
// x in %, y in px dall'alto, rotazione
const NEL_CIELO: [number, number, number][] = [
  [60, 232, 20],
  [64, 178, -35],
  [68, 210, 60],
  [72, 146, 10],
  [76, 246, -15],
  [79, 187, 45],
  [83, 223, -60],
  [86, 160, 25],
  [89, 241, 70],
  [92, 196, -20],
  [95, 142, 35],
  [97, 228, -45],
];
const SUL_CRINALE = [520, 580, 640, 690, 760, 830, 880, 940, 980];

export default function Carnevale() {
  return (
    <>
      {NEL_CIELO.map(([x, y, g], i) => (
        <span
          key={'c' + i}
          className={`st cielo coriandolo ${COLORI[i % 4]}${y > 200 ? ' solo-largo' : ''}`}
          style={inCielo(x, y, ritardo(i * 0.15, { rotate: `${g}deg` }))}
        />
      ))}
      {SUL_CRINALE.map((x, i) => (
        <span
          key={'p' + x}
          className={`st coriandolo ${COLORI[(i + 1) % 4]}`}
          style={sulCrinale(x, 2, ritardo(0.4 + i * 0.12, { rotate: `${(i * 47) % 90}deg` }))}
        />
      ))}
    </>
  );
}
