import { useEffect, useState, type ReactNode } from 'react';
import type { Riconoscimento, RigaClassifica } from '../shared/quiz';
import { Busto, Escursionista } from './Escursionista';
import { COLORI as T, mescola } from '../shared/colori';

// Il mondo del quiz (change quiz-annuale, design "Mondo del quiz"): paesaggio a strati con parallasse, sole che
// tramonta come timer, classifica come salita, podio a tre cime. Animazioni solo CSS, spente con "riduci movimento".

export function Paesaggio({
  sole,
  altezza = 230,
  children,
}: {
  sole?: number | null;
  altezza?: number;
  children?: ReactNode;
}) {
  // sole: frazione di tempo rimasto (1 appena aperta, 0 scaduta); null = sole fermo in alto
  const y = 70 + (1 - (sole ?? 1)) * 90;
  return (
    <div
      className="relative overflow-hidden bg-linear-to-b from-(--cielo) to-(--cielo-chiaro)"
      style={{ height: altezza }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 390 230"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 size-full"
      >
        <g className="nuvole">
          <ellipse cx="60" cy="40" rx="26" ry="9" fill={T.bianco} opacity="0.9" />
          <ellipse cx="300" cy="28" rx="34" ry="10" fill={T.bianco} opacity="0.8" />
        </g>
        <circle cx="195" cy={y} r="30" fill={T.sole} style={{ transition: 'cy 1s linear' }} />
        <path
          className="strato-lontano"
          d="M-20 150 L60 105 L120 135 L180 95 L250 130 L320 100 L410 140 L410 230 L-20 230Z"
          fill={T.tramontoRosa}
          opacity="0.45"
        />
        <path d="M0 165 L80 105 L140 145 L195 82 L260 140 L320 108 L390 155 L390 230 L0 230Z" fill={T.illBordeaux} />
        <path d="M195 82 L179.3 100 L186 97 L192 104 L199 97 L206 102 L216.3 101Z" fill={T.bianco} />
        <path className="strato-vicino" d="M-20 205 Q110 172 210 198 T410 188 L410 230 L-20 230Z" fill={T.illBosco} />
        {[30, 70, 330, 360].map((x) => (
          <path key={x} d={`M${x} 214 l8 -22 l8 22Z`} fill={T.illAbete} />
        ))}
      </svg>
      <div className="relative h-full">{children}</div>
    </div>
  );
}

/** Segnavia bianco-rosso-bianco, usato come contatore delle tappe. */
export function Segnavia() {
  return (
    <span aria-hidden="true" className="inline-flex h-3 w-4 flex-col overflow-hidden rounded-xs border border-bordo">
      <span className="flex-1 bg-white" />
      <span className="flex-1 bg-bordeaux" />
      <span className="flex-1 bg-white" />
    </span>
  );
}

export function Pillola({ children, scura }: { children: ReactNode; scura?: boolean }) {
  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 font-display text-base font-bold ${
        scura ? 'bg-inchiostro text-white' : 'bg-white text-inchiostro'
      }`}
    >
      {children}
    </div>
  );
}

/** Classifica come salita: più punti, più in alto sul sentiero. */
// Punti e posizioni mostrati l'ultima volta: alla classifica successiva gli escursionisti partono da lì e salgono,
// e chi ha sorpassato qualcuno fa uno scatto.
const ultimiPunti = new Map<string, number>();
const ultimePosizioni = new Map<string, number>();

export function Salita({ righe, io, grande }: { righe: RigaClassifica[]; io?: string | undefined; grande?: boolean }) {
  const [partiti, setPartiti] = useState(false);
  const [arrivati, setArrivati] = useState(false);
  const [sorpassi] = useState(
    () => new Set(righe.filter((r) => r.posizione < (ultimePosizioni.get(r.id) ?? r.posizione)).map((r) => r.id)),
  );
  useEffect(() => {
    const t = requestAnimationFrame(() => setPartiti(true));
    const fermi = setTimeout(() => setArrivati(true), 2200);
    return () => {
      cancelAnimationFrame(t);
      clearTimeout(fermi);
      for (const r of righe) {
        ultimiPunti.set(r.id, r.punti);
        ultimePosizioni.set(r.id, r.posizione);
      }
    };
  }, [righe]);
  const punti = (r: RigaClassifica) => (partiti ? r.punti : (ultimiPunti.get(r.id) ?? 0));
  const massimo = Math.max(1, ...righe.map((r) => r.punti));
  const mostrati = righe.slice(0, grande ? 12 : 8);
  const mia = righe.find((r) => r.id === io);
  return (
    <div className="grid gap-3">
      <div
        className="relative overflow-hidden rounded-3xl bg-linear-to-b from-(--cielo) to-(--cielo-chiaro)"
        style={{ height: grande ? 420 : 300 }}
      >
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
          <path d="M0 100 L50 8 L100 100Z" fill={T.illBordeaux} opacity="0.9" />
          <path d="M50 8 L43.5 20 L48 19 L50 24 L53 19 L57.1 21Z" fill={T.bianco} />
          <path
            d="M20 100 Q35 70 45 60 T52 30 T50 10"
            stroke={T.bianco}
            strokeWidth="0.8"
            strokeDasharray="2 2"
            fill="none"
          />
        </svg>
        {mostrati.map((r, i) => {
          const f = punti(r) / massimo;
          const top = 92 - f * 78;
          const left = 22 + f * 26 + ((i % 3) - 1) * 9;
          return (
            <div
              key={r.id}
              className="salita-avatar absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
              style={{ top: `${top}%`, left: `${left}%`, transitionDelay: `${i * 80}ms` }}
            >
              <div className={r.id === io ? 'rounded-2xl bg-sole/50 px-1' : ''}>
                <Escursionista
                  valore={r.avatar}
                  posa={arrivati ? 'fermo' : sorpassi.has(r.id) ? 'veloce' : 'cammina'}
                  altezza={grande ? 90 : 64}
                />
              </div>
              <span className="mt-0.5 max-w-24 truncate rounded-full bg-white/90 px-2 text-xs font-bold">{r.nome}</span>
            </div>
          );
        })}
      </div>
      <ol className="grid gap-1.5">
        {mostrati.map((r) => (
          <li
            key={r.id}
            className={`flex items-center gap-3 rounded-2xl px-3 py-2 ${r.id === io ? 'bg-sole/30 ring-2 ring-sole' : 'bg-white'}`}
          >
            <span className="w-6 text-center font-display text-lg font-bold text-bordeaux">{r.posizione}</span>
            <Busto valore={r.avatar} dimensione={32} />
            <span className="flex-1 truncate font-semibold">{r.nome}</span>
            <span className="font-display font-bold">{r.punti}</span>
          </li>
        ))}
        {mia && !mostrati.includes(mia) && (
          <li className="flex items-center gap-3 rounded-2xl bg-sole/30 px-3 py-2 ring-2 ring-sole">
            <span className="w-6 text-center font-display text-lg font-bold text-bordeaux">{mia.posizione}</span>
            <Busto valore={mia.avatar} dimensione={32} />
            <span className="flex-1 truncate font-semibold">{mia.nome}</span>
            <span className="font-display font-bold">{mia.punti}</span>
          </li>
        )}
      </ol>
    </div>
  );
}

/** Podio a tre cime al tramonto, con foglie che cadono e i riconoscimenti speciali. */
export function Podio({
  righe,
  riconoscimenti,
  grande,
}: {
  righe: RigaClassifica[];
  riconoscimenti: Riconoscimento[];
  grande?: boolean;
}) {
  const ordine = [righe[1], righe[0], righe[2]];
  const nome = (id: string) => righe.find((r) => r.id === id)?.nome ?? '';
  // gli altri, seduti sul prato sotto le cime
  const altri = righe.slice(3, grande ? 13 : 8);
  // altezze in pixel: la cima del primo prende tutto lo spazio sotto escursionista, nome e salto; le altre scalano
  const alto = grande ? 460 : 360;
  const sopra = (grande ? 130 : 92) + 28 + 36;
  const spazio = alto - sopra - (altri.length > 0 ? 56 : 0);
  const altezze = [spazio * 0.72, spazio, spazio * 0.5];
  return (
    <div className="grid gap-4">
      <div
        className="relative overflow-hidden rounded-3xl bg-linear-to-b from-(--tramonto) via-(--tramonto-pesca) to-(--tramonto-rosa)"
        style={{ height: alto }}
      >
        <Foglie />
        <div
          className="absolute inset-x-0 flex items-end justify-center gap-2 px-3"
          style={{ bottom: altri.length > 0 ? 56 : 0 }}
        >
          {ordine.map((r, i) =>
            r ? (
              <div
                key={r.id}
                className="cima flex w-1/3 max-w-52 flex-col items-center"
                style={{ animationDelay: `${[300, 900, 0][i]}ms` }}
              >
                <Escursionista
                  valore={r.avatar}
                  posa={(['applaude', 'salta', 'saluta'] as const)[i]}
                  bandiera={i === 1}
                  altezza={grande ? 130 : 92}
                />
                <span className="mt-1 max-w-full truncate rounded-full bg-white/90 px-2 text-sm font-bold">
                  {r.nome}
                </span>
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="w-full"
                  style={{ height: altezze[i] ?? spazio * 0.5 }}
                  aria-hidden="true"
                >
                  <path
                    d="M0 100 L50 0 L100 100Z"
                    fill={[mescola(T.illBordeaux, T.profondo, 0.3), T.illBordeaux, T.primario2][i]}
                  />
                  <path d="M50 0 L41 18 L47 16 L50 24 L54 16 L59.5 19Z" fill={T.bianco} />
                </svg>
                <span className="-mt-10 mb-3 font-display text-3xl font-bold text-white">{[2, 1, 3][i]}</span>
              </div>
            ) : (
              <div key={i} className="w-1/3 max-w-52" />
            ),
          )}
        </div>
        {altri.length > 0 && (
          <div className="absolute inset-x-0 bottom-0 flex h-14 items-end justify-center gap-1 bg-bosco px-2 pb-1">
            {altri.map((r) => (
              <Escursionista key={r.id} valore={r.avatar} posa="siede" altezza={52} titolo={r.nome} />
            ))}
          </div>
        )}
      </div>
      {riconoscimenti.length > 0 && (
        <ul className="grid gap-2">
          {riconoscimenti.map((r) => (
            <li key={r.chiave} className="rounded-2xl border-2 border-sole bg-white p-3">
              <p className="font-display text-xs font-bold uppercase tracking-wide text-bosco">
                Riconoscimento speciale
              </p>
              <p className="font-display text-lg font-bold">
                {r.titolo}: {nome(r.giocatore)}
              </p>
              <p className="text-sm text-grigio">{r.descrizione}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Foglie() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 12 }, (_, i) => (
        <span
          key={i}
          className="foglia absolute -top-4 block size-3 rounded-[0_70%]"
          style={{
            left: `${(i * 37) % 100}%`,
            background: [T.sole, T.illRuggine, T.illBosco, T.illOcra][i % 4],
            animationDelay: `${(i * 0.7) % 5}s`,
            animationDuration: `${5 + (i % 4)}s`,
          }}
        />
      ))}
    </div>
  );
}
