import { COLORI, type Avatar as DatiAvatar } from '../shared/quiz/avatar';
import { COLORI as T, mescola } from '../shared/colori';

// Parti della testa dell'escursionista (capelli, cappello, viso) e colori degli sfondi, usate da Escursionista.tsx.

export const SFONDI: Record<DatiAvatar['sfondo'], [string, string, string]> = {
  bosco: [T.boscoTenue, T.illBosco, T.illAbete],
  vetta: [T.cielo, T.illBordeaux, T.bianco],
  lago: [T.cieloChiaro, T.illLago, T.illBosco],
  tramonto: [T.tramonto, T.tramontoRosa, T.sole],
};

export function Capelli({ a, c }: { a: DatiAvatar; c: string }) {
  switch (a.capelli) {
    case 'bald':
      return null;
    case 'short':
      return <path d="M33 40 Q34 24 50 23 Q66 24 67 40 Q60 31 50 31 Q40 31 33 40Z" fill={c} />;
    case 'side':
      return <path d="M32 42 Q32 22 52 22 Q68 24 68 38 Q56 28 44 36 Q38 38 32 42Z" fill={c} />;
    case 'long':
      return (
        <path
          d="M31 44 Q30 22 50 22 Q70 22 69 44 L71 66 Q66 60 64 48 Q60 32 50 32 Q40 32 36 48 Q34 60 29 66Z"
          fill={c}
        />
      );
    case 'bob':
      return <path d="M31 50 Q29 22 50 22 Q71 22 69 50 L64 52 Q63 33 50 32 Q37 33 36 52Z" fill={c} />;
    case 'curly':
      return (
        <g fill={c}>
          {[34, 40, 46, 52, 58, 64].map((x) => (
            <circle key={x} cx={x} cy={x % 12 ? 28 : 25} r="6" />
          ))}
          <circle cx="32" cy="36" r="5" />
          <circle cx="68" cy="36" r="5" />
        </g>
      );
    case 'afro':
      return <circle cx="50" cy="34" r="22" fill={c} />;
    case 'bun':
      return (
        <g fill={c}>
          <circle cx="50" cy="18" r="7" />
          <path d="M33 40 Q34 24 50 23 Q66 24 67 40 Q60 31 50 31 Q40 31 33 40Z" />
        </g>
      );
    case 'braids':
      return (
        <g fill={c}>
          <path d="M33 40 Q34 24 50 23 Q66 24 67 40 Q60 31 50 31 Q40 31 33 40Z" />
          <rect x="29" y="40" width="6" height="26" rx="3" />
          <rect x="65" y="40" width="6" height="26" rx="3" />
        </g>
      );
    case 'hijab':
      return <path d="M28 70 Q26 20 50 20 Q74 20 72 70 L64 70 Q66 34 50 33 Q34 34 36 70Z" fill={c} />;
  }
}

export function Cappello({ a }: { a: DatiAvatar }) {
  const c = COLORI[a.coloreCappello] ?? T.illBordeaux;
  switch (a.cappello) {
    case 'none':
      return null;
    case 'cap':
      return (
        <g fill={c}>
          <path d="M33 34 Q34 20 50 20 Q66 20 67 34Z" />
          <rect x="50" y="31" width="24" height="5" rx="2.5" />
        </g>
      );
    case 'beanie':
      return (
        <g fill={c}>
          <path d="M32 36 Q32 16 50 16 Q68 16 68 36Z" />
          <rect x="31" y="32" width="38" height="7" rx="3" opacity="0.85" />
        </g>
      );
    case 'bucket':
      return <path d="M26 36 L36 22 Q50 16 64 22 L74 36Z" fill={c} />;
    case 'headband':
      return <rect x="32" y="30" width="36" height="6" rx="3" fill={c} />;
    case 'alpino':
      return (
        <g>
          <path d="M28 35 Q34 17 52 18 Q66 19 72 35Z" fill={T.illAbete} />
          <path d="M62 22 Q76 6 80 4 Q74 14 66 24Z" fill={T.inchiostro} />
          <rect x="30" y="31" width="40" height="4" fill={c} />
        </g>
      );
    case 'paglia':
      return (
        <g fill={mescola(T.sole, T.cremaFesta, 0.35)}>
          <ellipse cx="50" cy="33" rx="27" ry="5" />
          <path d="M37 33 Q38 18 50 18 Q62 18 63 33Z" />
          <rect x="37" y="28" width="26" height="4" fill={c} />
        </g>
      );
    case 'pompon':
      return (
        <g fill={c}>
          <circle cx="50" cy="13" r="5" fill={T.bianco} />
          <path d="M32 36 Q32 16 50 16 Q68 16 68 36Z" />
          <rect x="31" y="32" width="38" height="7" rx="3" fill={T.bianco} opacity="0.9" />
        </g>
      );
  }
}

export function Viso({ a }: { a: DatiAvatar }) {
  const occhi =
    a.espressione === 'occhiolino' ? (
      <g stroke={T.inchiostro} strokeWidth="2" strokeLinecap="round" fill={T.inchiostro}>
        <circle cx="43" cy="44" r="2.2" />
        <path d="M54 44 L60 44" fill="none" />
      </g>
    ) : a.espressione === 'concentrato' ? (
      <g stroke={T.inchiostro} strokeWidth="2" strokeLinecap="round">
        <path d="M40 41 L46 43" />
        <path d="M60 41 L54 43" />
        <circle cx="43" cy="45" r="1.8" fill={T.inchiostro} />
        <circle cx="57" cy="45" r="1.8" fill={T.inchiostro} />
      </g>
    ) : (
      <g fill={T.inchiostro}>
        <circle cx="43" cy="44" r="2.2" />
        <circle cx="57" cy="44" r="2.2" />
      </g>
    );
  const bocca =
    a.espressione === 'risata' ? (
      <path d="M42 53 Q50 63 58 53Z" fill={mescola(T.illBordeaux, T.profondo, 0.3)} />
    ) : a.espressione === 'concentrato' ? (
      <path d="M45 55 L55 55" stroke={T.inchiostro} strokeWidth="2" strokeLinecap="round" />
    ) : (
      <path d="M43 53 Q50 59 57 53" stroke={T.inchiostro} strokeWidth="2" fill="none" strokeLinecap="round" />
    );
  return (
    <>
      {occhi}
      {bocca}
    </>
  );
}
