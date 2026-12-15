import { ritardo, sulCrinale } from './comune';
import './primavera.css';

// Primavera (change tema-stagionale): fiori che spuntano sui prati del crinale, una volta sola.

const FIORI = [40, 110, 190, 240, 330, 380, 470, 520, 600, 650, 720, 790, 850, 900, 960];

export default function Primavera() {
  return (
    <>
      {FIORI.map((x, i) => (
        <svg
          key={x}
          className={'st fiore ' + (i % 3 === 1 ? 'lilla' : i % 3 === 2 ? 'giallo' : 'rosa')}
          viewBox="-10 -10 20 20"
          style={sulCrinale(x, -10 - (i % 3) * 4, ritardo(i * 0.18))}
        >
          {[0, 72, 144, 216, 288].map((g) => (
            <ellipse key={g} className="petalo" cx="0" cy="-5" rx="3.6" ry="4.6" transform={`rotate(${g})`} />
          ))}
          <circle className="cuore" r="2.6" />
        </svg>
      ))}
    </>
  );
}
