import { inCielo, ritardo } from './comune';
import './capodanno.css';

// Capodanno (change tema-stagionale): tre fuochi d'artificio che si aprono una volta sola, poi restano fermi.

const RAGGI = Array.from({ length: 12 }, (_, i) => (i * 360) / 12);

function Fuoco({ classe, stile }: { classe: string; stile: ReturnType<typeof inCielo> }) {
  return (
    <svg className={'st cielo fuoco ' + classe} viewBox="-50 -50 100 100" style={stile}>
      {RAGGI.map((g) => (
        <line key={g} x1="0" y1="-14" x2="0" y2="-44" transform={`rotate(${g})`} />
      ))}
      <circle r="4" />
    </svg>
  );
}

export default function Capodanno() {
  return (
    <>
      <Fuoco classe="oro" stile={inCielo(80, 240, ritardo(0.2))} />
      <Fuoco classe="rosa solo-largo" stile={inCielo(86, 223, ritardo(1.1))} />
      <Fuoco classe="bianco solo-largo" stile={inCielo(64, 187, ritardo(2))} />
    </>
  );
}
