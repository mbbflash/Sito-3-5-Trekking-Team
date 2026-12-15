import { inCielo, ritardo } from './comune';
import './autunno.css';

// Autunno (change tema-stagionale): foglie ocra e ruggine che scendono lente, nella metà destra.

const COLORI = ['ocra', 'ruggine', 'oro'];
const FOGLIE: [number, number, number][] = [
  [60, 228, 0],
  [65, 174, 4.2],
  [69, 241, 1.6],
  [73, 142, 6.1],
  [77, 205, 2.8],
  [81, 236, 5.3],
  [84, 164, 0.9],
  [88, 218, 3.7],
  [91, 133, 7],
  [94, 246, 2.1],
  [97, 187, 4.8],
  [63, 115, 5.9],
  [79, 110, 1.2],
  [86, 102, 3.3],
];

export default function Autunno() {
  return (
    <>
      {FOGLIE.map(([x, y, r], i) => (
        <svg
          key={i}
          className={`st cielo foglia ${COLORI[i % 3]}${y > 200 ? ' solo-largo' : ''}`}
          viewBox="0 0 20 20"
          style={inCielo(x, y, ritardo(-r, { rotate: `${(i * 53) % 180}deg` }))}
        >
          <path d="M10 1C4 5 2 11 4 17c4 1 10-1 13-6 1-3 0-7-7-10zM4 17l8-9" />
        </svg>
      ))}
    </>
  );
}
