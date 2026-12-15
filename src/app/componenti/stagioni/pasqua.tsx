import { inCielo, ritardo, sulCrinale } from './comune';
import './pasqua.css';

// Pasqua (change tema-stagionale): uova col segnavia bianco-rosso-bianco appoggiate al crinale e un rametto d'ulivo.

function Uovo({ x, r }: { x: number; r: number }) {
  return (
    <svg className="st uovo" viewBox="0 0 24 30" style={sulCrinale(x, 0, ritardo(r))}>
      <path className="guscio" d="M12 1C6 1 1.5 10 1.5 18a10.5 10.5 0 0021 0C22.5 10 18 1 12 1z" />
      <path className="segno" d="M1.9 13.2h20.2v5.6H1.9z" />
    </svg>
  );
}

export default function Pasqua() {
  return (
    <>
      <Uovo x={330} r={0.2} />
      <Uovo x={500} r={0.6} />
      <Uovo x={780} r={1} />
      <Uovo x={920} r={1.4} />
      <svg className="st cielo ulivo solo-largo" viewBox="0 0 120 30" style={inCielo(78, 223)}>
        <path className="ramo" d="M2 18c30-2 70-4 116-8" />
        {[14, 30, 46, 62, 78].map((x, i) => (
          <ellipse
            key={x}
            className="foglia"
            cx={x}
            cy={i % 2 ? 22 : 12}
            rx="9"
            ry="3.4"
            transform={`rotate(${i % 2 ? 18 : -18} ${x} ${i % 2 ? 22 : 12})`}
          />
        ))}
      </svg>
    </>
  );
}
