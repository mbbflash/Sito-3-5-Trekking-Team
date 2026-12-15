import { inCielo, ritardo } from './comune';
import './sanlorenzo.css';

// Notte di San Lorenzo (change tema-stagionale): cielo più scuro, luna, stelle e qualche stella cadente.

const STELLE: [number, number][] = [
  [57, 241],
  [61, 200],
  [65, 228],
  [68, 160],
  [71, 248],
  [74, 187],
  [77, 218],
  [80, 138],
  [82, 236],
  [85, 174],
  [88, 205],
  [91, 151],
  [94, 223],
  [97, 182],
  [63, 128],
  [76, 115],
];

export default function SanLorenzo() {
  return (
    <>
      {STELLE.map(([x, y], i) => (
        <span
          key={i}
          className={'st cielo stellina' + (y > 200 ? ' solo-largo' : '')}
          style={inCielo(x, y, ritardo((i * 0.7) % 4))}
        />
      ))}
      <svg className="st cielo luna" viewBox="0 0 40 40" style={inCielo(88, 249)}>
        <path d="M27 3a17 17 0 1 0 10 27A14 14 0 0 1 27 3z" />
      </svg>
      <span className="st cielo cadente solo-largo" style={inCielo(66, 232, ritardo(2))} />
      <span className="st cielo cadente solo-largo" style={inCielo(78, 192, ritardo(7))} />
      <span className="st cielo cadente" style={inCielo(72, 246, ritardo(13))} />
    </>
  );
}
