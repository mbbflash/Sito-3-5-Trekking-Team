// Scudo dei badge (change livelli-badge-sfide, DESIGN.md "Badge"): disegnato nel codice con l'icona del set del sito.
// Gradi: 1 una banda bordeaux, 2 due bande, ultimo grado scudo pieno con il segnavia bianco in testa; da prendere
// tratteggiato. Le sfide dell'anno usano --accento e hanno l'anno in basso; i badge speciali hanno una stellina.

import { ICONE } from './icone-svg';

export interface PropsScudo {
  icona: string;
  /** 0 da prendere */
  grado: number;
  gradi: number;
  anno?: number;
  speciale?: boolean;
  classe?: string;
}

export function Scudo({ icona, grado, gradi, anno, speciale, classe = '' }: PropsScudo) {
  const pieno = grado > 0 && grado >= gradi;
  const off = grado === 0;
  const tono = anno ? 'var(--accento)' : 'var(--primario)';
  const marchio = anno ? 'var(--accento)' : 'var(--marchio)';
  const fondo = off ? 'none' : pieno ? marchio : anno ? 'var(--accento-bg)' : 'var(--tenue)';
  const tratto = off ? 'var(--grigio)' : pieno ? 'var(--bianco)' : tono;
  const bande = !pieno && grado > 0 ? grado : 0;
  return (
    <svg className={`scudo ${off ? 'scudo-off' : ''} ${classe}`} viewBox="0 0 80 88" aria-hidden="true">
      <path
        d="M40 3l33 12v28c0 20-15 34-33 42C22 77 7 63 7 43V15z"
        fill={fondo}
        stroke={off ? 'var(--bordo)' : pieno ? marchio : tono}
        strokeWidth="2.5"
        strokeDasharray={off ? '5 4' : undefined}
      />
      {Array.from({ length: bande }, (_, i) => (
        <rect
          key={i}
          x={bande === 1 ? 28 : 21 + i * 21}
          y="11"
          width={bande === 1 ? 24 : 17}
          height="5"
          rx="1"
          fill={tono}
        />
      ))}
      {pieno && !speciale && (
        <>
          <path d="M15 13h50" stroke="var(--bianco)" strokeWidth="3" opacity=".9" />
          <rect x="31" y="10.5" width="18" height="5" fill={anno ? 'var(--bianco)' : 'var(--rosso-segnavia)'} />
        </>
      )}
      {speciale && !off && (
        <path d="M40 4.5l2.2 4.4 4.8.7-3.5 3.4.8 4.8-4.3-2.3-4.3 2.3.8-4.8-3.5-3.4 4.8-.7z" fill="var(--bianco)" />
      )}
      <svg
        x="22"
        y={anno ? 24 : 27}
        width="36"
        height="36"
        viewBox="0 0 24 24"
        fill="none"
        stroke={tratto}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        dangerouslySetInnerHTML={{ __html: ICONE[icona] ?? ICONE.stella ?? '' }}
      />
      {anno && (
        <text
          x="40"
          y="74"
          textAnchor="middle"
          fontFamily="'Barlow Semi Condensed', sans-serif"
          fontWeight="700"
          fontSize="12"
          fill={pieno ? 'var(--bianco)' : tono}
        >
          {anno}
        </text>
      )}
    </svg>
  );
}
