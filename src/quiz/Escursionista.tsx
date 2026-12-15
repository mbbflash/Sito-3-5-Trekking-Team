import type { CSSProperties, ReactNode } from 'react';
import {
  COLORI,
  COLORI_CAPELLI,
  COLORI_PANTALONI,
  COLORI_SCARPONI,
  MAGLIE,
  PELLI,
  decodificaAvatar,
  type Avatar as DatiAvatar,
} from '../shared/quiz/avatar';
import { Capelli, Cappello, SFONDI, Viso } from './Testa';
import { COLORI as T } from '../shared/colori';

// Escursionista a figura intera (change quiz-annuale, design "Avatar (escursionista a figura intera)"): stesso
// disegno in ogni schermata, con una posa che segue il gioco. "busto" è il ritaglio tondo per gli elenchi piccoli.

export type Posa =
  'fermo' | 'cammina' | 'veloce' | 'siede' | 'salta' | 'gratta' | 'applaude' | 'saluta' | 'mappa' | 'busto';

const SPALLA_S = '28px 74px';
const SPALLA_D = '72px 74px';
const ANCA_S = '43px 104px';
const ANCA_D = '57px 104px';

/** Rotazione fissa delle braccia per posa (gradi; positivo = in senso orario). */
const BRACCIA: Partial<Record<Posa, [number, number]>> = {
  salta: [150, -150],
  siede: [0, 140],
  saluta: [0, -150],
  gratta: [0, 165],
  applaude: [-30, 30],
  mappa: [0, 40],
};

function Gamba({
  x,
  a,
  classe,
  origine,
  seduto,
}: {
  x: number;
  a: DatiAvatar;
  classe: string;
  origine: string;
  seduto: boolean;
}) {
  const pant = COLORI_PANTALONI[a.colorePantaloni] ?? T.illPietra;
  const pelle = PELLI[a.pelle] ?? PELLI[1];
  const scarpone = COLORI_SCARPONI[a.coloreScarponi] ?? T.illTerra;
  const stile: CSSProperties = { transformOrigin: origine, ...(seduto ? { transform: 'scaleY(0.5)' } : {}) };
  return (
    <g className={`arto ${classe}`} style={stile}>
      {a.pantaloni === 'corti' ? (
        <>
          <rect x={x} y="104" width="12" height="22" rx="4" fill={pant} />
          <rect x={x + 1.5} y="124" width="9" height="24" rx="3" fill={pelle} />
        </>
      ) : (
        <rect x={x} y="104" width="12" height="44" rx="4" fill={pant} />
      )}
      {a.pantaloni === 'zip' && <rect x={x} y="125" width="12" height="2" fill={T.inchiostro} opacity="0.35" />}
      <path d={`M${x - 2} 146 h15 q4 0 4 5 v4 h-19Z`} fill={scarpone} />
      <rect x={x - 2} y="153" width="19" height="2.5" fill={T.inchiostro} />
    </g>
  );
}

function Braccio({ lato, a, angolo, extra }: { lato: 's' | 'd'; a: DatiAvatar; angolo: number; extra?: ReactNode }) {
  const x = lato === 's' ? 23 : 67;
  const mano = lato === 's' ? 28 : 72;
  const stile: CSSProperties = {
    transformOrigin: lato === 's' ? SPALLA_S : SPALLA_D,
    ...(angolo ? { transform: `rotate(${angolo}deg)` } : {}),
  };
  return (
    <g className={`arto braccio-${lato}`} style={stile}>
      <rect x={x} y="72" width="10" height="34" rx="5" fill={MAGLIE[a.maglia] ?? T.illBordeaux} />
      <circle cx={mano} cy="108" r="4.6" fill={PELLI[a.pelle] ?? PELLI[1]} />
      {a.bastoncini && (
        <path
          d={`M${mano} 104 L${mano + (lato === 's' ? -7 : 7)} 160`}
          stroke={T.illPietra}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      )}
      {extra}
    </g>
  );
}

const Mappa = ({ x }: { x: number }) => (
  <path
    d={`M${x - 2} 102 L${x + 6} 100 L${x + 14} 102 L${x + 14} 116 L${x + 6} 114 L${x - 2} 116Z`}
    fill={T.cremaFesta}
    stroke={T.illRuggine}
    strokeWidth="1"
  />
);

/** Bandierina Tre Quinti nella mano sinistra: con il braccio alzato l'asta punta in alto. */
const Bandiera = () => (
  <g>
    <path d="M28 104 L28 136" stroke={T.inchiostro} strokeWidth="1.6" />
    <path d="M28 136 L28 124 L44 128 L28 132Z" fill={T.illBordeaux} transform="rotate(180 34 130)" />
    <path d="M30 125 L38 127" stroke={T.bianco} strokeWidth="1.4" transform="rotate(180 34 130)" />
  </g>
);

export function Escursionista({
  valore,
  posa = 'fermo',
  altezza = 120,
  titolo,
  sfondo = false,
  bandiera = false,
  className = '',
}: {
  valore: string;
  posa?: Posa;
  /** Altezza in pixel (per "busto" è il lato del tondo). */
  altezza?: number;
  titolo?: string;
  sfondo?: boolean;
  bandiera?: boolean;
  className?: string;
}) {
  const a = decodificaAvatar(valore);
  const busto = posa === 'busto';
  const [cielo, monte] = SFONDI[a.sfondo];
  const pelle = PELLI[a.pelle] ?? PELLI[1];
  const capelli = COLORI_CAPELLI[a.coloreCapelli] ?? T.illTerra;
  const zaino = COLORI[a.coloreZaino] ?? T.illBosco;
  const pant = COLORI_PANTALONI[a.colorePantaloni] ?? T.illPietra;
  const [bs, bd] = BRACCIA[posa] ?? [0, 0];
  const seduto = posa === 'siede';
  const dietro = a.capelli === 'long' || a.capelli === 'braids';
  const classePosa = posa === 'veloce' ? 'esc-cammina esc-veloce' : `esc-${posa}`;
  return (
    <svg
      viewBox={busto ? '14 10 72 72' : '0 0 100 170'}
      width={busto ? altezza : Math.round((altezza * 100) / 170)}
      height={altezza}
      role={titolo ? 'img' : undefined}
      aria-label={titolo}
      aria-hidden={titolo ? undefined : true}
      className={`esc ${classePosa} shrink-0 overflow-visible ${className}`}
    >
      {(sfondo || busto) && (
        <g>
          <rect x="0" y="0" width="100" height="170" rx={busto ? 0 : 16} fill={cielo} />
          <path d="M0 120 L22 84 L40 104 L62 70 L84 96 L100 86 L100 170 L0 170Z" fill={monte} opacity="0.5" />
          {busto && <path d="M0 74 L30 40 L50 58 L72 32 L100 60 L100 170 L0 170Z" fill={monte} opacity="0.45" />}
        </g>
      )}
      {seduto && <ellipse cx="50" cy="146" rx="24" ry="9" fill={T.segnaposto} />}
      {!busto && <ellipse cx="50" cy="160" rx="26" ry="4" fill={T.profondo} opacity="0.18" />}
      <g className="corpo" style={seduto ? { transform: 'translateY(14px)' } : undefined}>
        {a.zaino === 'grande' && (
          <g fill={zaino}>
            <rect x="25" y="64" width="50" height="46" rx="10" />
            <rect x="31" y="58" width="38" height="10" rx="5" />
          </g>
        )}
        {a.zaino === 'piccolo' && <rect x="30" y="70" width="40" height="34" rx="9" fill={zaino} />}
        {dietro && <Capelli a={a} c={capelli} />}
        <Gamba x={37} a={a} classe="gamba-s" origine={ANCA_S} seduto={seduto} />
        <Gamba x={51} a={a} classe="gamba-d" origine={ANCA_D} seduto={seduto} />
        <Braccio lato="s" a={a} angolo={bs} extra={bandiera ? <Bandiera /> : null} />
        <rect x="33" y="100" width="34" height="9" rx="3" fill={pant} />
        <path d="M33 106 L34 74 Q50 64 66 74 L67 106Z" fill={MAGLIE[a.maglia] ?? T.illBordeaux} />
        {a.zaino !== 'nessuno' && (
          <g stroke={zaino} strokeWidth="4.5" strokeLinecap="round">
            <path d="M39 70 L38 104" />
            <path d="M61 70 L62 104" />
          </g>
        )}
        {a.accessorio === 'borraccia' && !seduto && (
          <g>
            <rect x="62" y="92" width="7" height="14" rx="3" fill={T.illLago} />
            <rect x="63.5" y="89" width="4" height="3.5" fill={T.illPietra} />
          </g>
        )}
        {a.accessorio === 'binocolo' && (
          <g fill={T.inchiostro}>
            <rect x="42" y="76" width="7" height="9" rx="2" />
            <rect x="51" y="76" width="7" height="9" rx="2" />
            <rect x="48" y="79" width="4" height="2.5" />
          </g>
        )}
        {a.accessorio === 'fiore' && (
          <g>
            <circle cx="42" cy="78" r="3.6" fill={T.bianco} />
            <circle cx="42" cy="78" r="1.8" fill={T.sole} />
          </g>
        )}
        <Braccio
          lato="d"
          a={a}
          angolo={bd}
          extra={
            seduto ? (
              <g>
                <rect x="69" y="104" width="7" height="14" rx="3" fill={T.illLago} />
                <rect x="70.5" y="117" width="4" height="3.5" fill={T.illPietra} />
              </g>
            ) : a.accessorio === 'mappa' || posa === 'mappa' ? (
              <Mappa x={72} />
            ) : null
          }
        />
        <rect x="45" y="58" width="10" height="12" fill={pelle} />
        <ellipse cx="50" cy="45" rx="17" ry="19" fill={pelle} />
        {!dietro && <Capelli a={a} c={capelli} />}
        {a.capelli === 'braids' && (
          <path d="M33 40 Q34 24 50 23 Q66 24 67 40 Q60 31 50 31 Q40 31 33 40Z" fill={capelli} />
        )}
        {a.barba === 'short' && (
          <path d="M35 50 Q37 64 50 65 Q63 64 65 50 Q62 58 50 58 Q38 58 35 50Z" fill={capelli} opacity="0.75" />
        )}
        {a.barba === 'full' && <path d="M33 46 Q33 70 50 70 Q67 70 67 46 Q63 58 50 58 Q37 58 33 46Z" fill={capelli} />}
        <Viso a={a} />
        {a.occhiali === 'round' && (
          <g stroke={T.inchiostro} strokeWidth="1.6" fill="none">
            <circle cx="43" cy="44" r="5" />
            <circle cx="57" cy="44" r="5" />
            <path d="M48 44 L52 44" />
          </g>
        )}
        {a.occhiali === 'sun' && (
          <g fill={T.inchiostro}>
            <rect x="36.5" y="40" width="12" height="7" rx="3" />
            <rect x="51.5" y="40" width="12" height="7" rx="3" />
            <rect x="48" y="42" width="4" height="1.6" />
          </g>
        )}
        <Cappello a={a} />
      </g>
    </svg>
  );
}

/** Busto tondo per gli elenchi piccoli (stanza, classifica, schermo). */
export function Busto({ valore, dimensione = 40, titolo }: { valore: string; dimensione?: number; titolo?: string }) {
  return (
    <span
      className="inline-flex shrink-0 overflow-hidden rounded-full"
      style={{ width: dimensione, height: dimensione }}
    >
      <Escursionista valore={valore} posa="busto" altezza={dimensione} titolo={titolo} />
    </span>
  );
}
