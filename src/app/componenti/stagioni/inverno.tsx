import { inCielo, ritardo } from './comune';
import './inverno.css';

// Inverno (change tema-stagionale): neve che scende piano, trenta fiocchi al massimo, nella metà destra.

// posizioni fisse (x in %, y in px, dimensione, ritardo): il disegno fermo è uguale per tutti
const FIOCCHI: [number, number, number, number][] = [
  [58, 236, 4, 0],
  [62, 196, 3, 3.1],
  [66, 250, 5, 1.2],
  [69, 156, 3, 5.4],
  [72, 218, 4, 2.2],
  [75, 178, 6, 0.7],
  [78, 241, 3, 4.6],
  [81, 142, 4, 1.8],
  [83, 205, 5, 6.2],
  [86, 248, 3, 2.9],
  [88, 169, 4, 0.3],
  [90, 228, 6, 4.1],
  [92, 128, 3, 3.5],
  [94, 192, 4, 1.5],
  [96, 243, 5, 5.8],
  [98, 156, 3, 2.5],
  [60, 120, 4, 6.8],
  [73, 110, 3, 3.8],
  [85, 102, 5, 0.9],
  [64, 218, 3, 7.2],
];

export default function Inverno() {
  return (
    <>
      {FIOCCHI.map(([x, y, d, r], i) => (
        <span
          key={i}
          className={'st cielo fiocco' + (y > 200 ? ' solo-largo' : '')}
          style={inCielo(x, y, ritardo(-r, { width: d, height: d }))}
        />
      ))}
    </>
  );
}
