import { useId } from 'react';
import { COLORI, COLORI_CAPELLI, MAGLIE, PELLI, decodificaAvatar, type Avatar as DatiAvatar } from '../shared/quiz';

// Avatar da escursionista in SVG (change quiz-annuale, design "Avatar"): stesso disegno per telefono, proiettore,
// salita e Story. Riceve il valore codificato (v2: o custom:) e lo legge con le regole del server.

const SFONDI: Record<DatiAvatar['sfondo'], [string, string, string]> = {
  bosco: ['#CFE8D6', '#2F6B45', '#1F4D31'],
  vetta: ['#BFE0F4', '#730B2D', '#FFFFFF'],
  lago: ['#D8EEF9', '#3C8DBF', '#2F6B45'],
  tramonto: ['#F9D9A8', '#B4476A', '#F2B632'],
};

function Capelli({ a, c }: { a: DatiAvatar; c: string }) {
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

function Cappello({ a }: { a: DatiAvatar }) {
  const c = COLORI[a.coloreCappello] ?? '#730B2D';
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
          <path d="M28 35 Q34 17 52 18 Q66 19 72 35Z" fill="#3F5B3A" />
          <path d="M62 22 Q76 6 80 4 Q74 14 66 24Z" fill="#1F1B1A" />
          <rect x="30" y="31" width="40" height="4" fill={c} />
        </g>
      );
    case 'paglia':
      return (
        <g fill="#E5C46A">
          <ellipse cx="50" cy="33" rx="27" ry="5" />
          <path d="M37 33 Q38 18 50 18 Q62 18 63 33Z" />
          <rect x="37" y="28" width="26" height="4" fill={c} />
        </g>
      );
    case 'pompon':
      return (
        <g fill={c}>
          <circle cx="50" cy="13" r="5" fill="#FFFFFF" />
          <path d="M32 36 Q32 16 50 16 Q68 16 68 36Z" />
          <rect x="31" y="32" width="38" height="7" rx="3" fill="#FFFFFF" opacity="0.9" />
        </g>
      );
  }
}

function Viso({ a }: { a: DatiAvatar }) {
  const occhi =
    a.espressione === 'occhiolino' ? (
      <g stroke="#2B1D22" strokeWidth="2" strokeLinecap="round" fill="#2B1D22">
        <circle cx="43" cy="44" r="2.2" />
        <path d="M54 44 L60 44" fill="none" />
      </g>
    ) : a.espressione === 'concentrato' ? (
      <g stroke="#2B1D22" strokeWidth="2" strokeLinecap="round">
        <path d="M40 41 L46 43" />
        <path d="M60 41 L54 43" />
        <circle cx="43" cy="45" r="1.8" fill="#2B1D22" />
        <circle cx="57" cy="45" r="1.8" fill="#2B1D22" />
      </g>
    ) : (
      <g fill="#2B1D22">
        <circle cx="43" cy="44" r="2.2" />
        <circle cx="57" cy="44" r="2.2" />
      </g>
    );
  const bocca =
    a.espressione === 'risata' ? (
      <path d="M42 53 Q50 63 58 53Z" fill="#7A1F2B" />
    ) : a.espressione === 'concentrato' ? (
      <path d="M45 55 L55 55" stroke="#2B1D22" strokeWidth="2" strokeLinecap="round" />
    ) : (
      <path d="M43 53 Q50 59 57 53" stroke="#2B1D22" strokeWidth="2" fill="none" strokeLinecap="round" />
    );
  return (
    <>
      {occhi}
      {bocca}
    </>
  );
}

function Accessorio({ a }: { a: DatiAvatar }) {
  switch (a.accessorio) {
    case 'nessuno':
      return null;
    case 'borraccia':
      return (
        <g>
          <rect x="70" y="72" width="8" height="16" rx="3" fill="#0369A1" />
          <rect x="71.5" y="69" width="5" height="4" fill="#334155" />
        </g>
      );
    case 'binocolo':
      return (
        <g fill="#2B1D22">
          <rect x="40" y="70" width="8" height="10" rx="2" />
          <rect x="52" y="70" width="8" height="10" rx="2" />
          <rect x="47" y="73" width="6" height="3" />
        </g>
      );
    case 'mappa':
      return (
        <g>
          <path d="M66 72 L74 70 L82 72 L82 88 L74 86 L66 88Z" fill="#FEF3C7" stroke="#B5472A" strokeWidth="1" />
          <path d="M68 80 Q74 76 80 82" stroke="#730B2D" strokeWidth="1.2" fill="none" strokeDasharray="2 1.5" />
        </g>
      );
    case 'fiore':
      return (
        <g>
          {[0, 72, 144, 216, 288].map((r) => (
            <ellipse key={r} cx="38" cy="70" rx="2.2" ry="4" fill="#FFFFFF" transform={`rotate(${r} 38 74)`} />
          ))}
          <circle cx="38" cy="74" r="2" fill="#F2B632" />
        </g>
      );
  }
}

export function Avatar({ valore, dimensione = 64, titolo }: { valore: string; dimensione?: number; titolo?: string }) {
  const a = decodificaAvatar(valore);
  const clip = useId();
  const [cielo, monte, dettaglio] = SFONDI[a.sfondo];
  const pelle = PELLI[a.pelle] ?? '#F3C6A5';
  const capelli = COLORI_CAPELLI[a.coloreCapelli] ?? '#4A2E1B';
  const maglia = MAGLIE[a.maglia] ?? '#720D2A';
  const zaino = COLORI[a.coloreZaino] ?? '#2F6B45';
  return (
    <svg
      viewBox="0 0 100 100"
      width={dimensione}
      height={dimensione}
      role={titolo ? 'img' : undefined}
      aria-label={titolo}
      aria-hidden={titolo ? undefined : true}
      className="shrink-0"
    >
      <clipPath id={clip}>
        <circle cx="50" cy="50" r="50" />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect width="100" height="100" fill={cielo} />
        <path d="M0 70 L25 40 L42 58 L62 30 L82 52 L100 42 L100 100 L0 100Z" fill={monte} opacity="0.55" />
        <path d="M62 30 L56 38 L60 37 L63 41 L66 37 L69 38Z" fill={dettaglio} opacity="0.8" />
        {a.zaino !== 'nessuno' && (
          <rect
            x={a.zaino === 'grande' ? 24 : 28}
            y={a.zaino === 'grande' ? 58 : 64}
            width={a.zaino === 'grande' ? 52 : 44}
            height="40"
            rx="10"
            fill={zaino}
          />
        )}
        {a.capelli === 'long' || a.capelli === 'braids' ? <Capelli a={a} c={capelli} /> : null}
        <path d="M24 100 Q26 70 50 68 Q74 70 76 100Z" fill={maglia} />
        {a.zaino !== 'nessuno' && (
          <g stroke={zaino} strokeWidth="5" strokeLinecap="round">
            <path d="M38 72 L36 100" />
            <path d="M62 72 L64 100" />
          </g>
        )}
        <rect x="45" y="58" width="10" height="12" fill={pelle} />
        <ellipse cx="50" cy="45" rx="17" ry="19" fill={pelle} />
        {a.capelli !== 'long' && a.capelli !== 'braids' ? <Capelli a={a} c={capelli} /> : null}
        {a.barba === 'short' && (
          <path d="M35 50 Q37 64 50 65 Q63 64 65 50 Q62 58 50 58 Q38 58 35 50Z" fill={capelli} opacity="0.75" />
        )}
        {a.barba === 'full' && <path d="M33 46 Q33 70 50 70 Q67 70 67 46 Q63 58 50 58 Q37 58 33 46Z" fill={capelli} />}
        <Viso a={a} />
        {a.occhiali === 'round' && (
          <g stroke="#2B1D22" strokeWidth="1.6" fill="none">
            <circle cx="43" cy="44" r="5" />
            <circle cx="57" cy="44" r="5" />
            <path d="M48 44 L52 44" />
          </g>
        )}
        {a.occhiali === 'sun' && (
          <g fill="#1F1B1A">
            <rect x="36.5" y="40" width="12" height="7" rx="3" />
            <rect x="51.5" y="40" width="12" height="7" rx="3" />
            <rect x="48" y="42" width="4" height="1.6" />
          </g>
        )}
        <Cappello a={a} />
        {a.bastoncini && (
          <g stroke="#475569" strokeWidth="2.4" strokeLinecap="round">
            <path d="M18 64 L12 100" />
            <path d="M82 64 L88 100" />
            <path d="M15 64 L21 64" stroke="#2B1D22" />
            <path d="M79 64 L85 64" stroke="#2B1D22" />
          </g>
        )}
        <Accessorio a={a} />
      </g>
    </svg>
  );
}
