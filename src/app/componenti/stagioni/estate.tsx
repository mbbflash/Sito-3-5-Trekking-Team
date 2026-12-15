import { SulleMontagne, sulCrinale } from './comune';
import './estate.css';

// Estate (change tema-stagionale): il sole spunta dietro la cima di destra e i raggi girano piano.

const RAGGI = Array.from({ length: 16 }, (_, i) => (i * 360) / 16);

export default function Estate() {
  return (
    <>
      <svg className="st sole" viewBox="-60 -60 120 120" style={sulCrinale(700, -60)}>
        <g className="raggi">
          {RAGGI.map((g) => (
            <line key={g} x1="0" y1="-34" x2="0" y2={g % 45 ? -44 : -52} transform={`rotate(${g})`} />
          ))}
        </g>
        <circle r="26" />
      </svg>
      {/* la vetta torna davanti al sole */}
      <SulleMontagne>
        <path className="st-davanti" d="M0 120V95l150-40 120 35 160-50 140 50 130-25 300 55z" />
      </SulleMontagne>
    </>
  );
}
