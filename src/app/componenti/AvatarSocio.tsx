// Avatar del socio (change area-socio-arricchita, spec area-soci "Dove compare l'avatar"): il busto dell'escursionista
// disegnato con lo stesso codice del quiz oppure, senza avatar, un cerchio bordeaux con le iniziali.

import { lazy, Suspense } from 'react';

// Il disegno dell'escursionista (codice del quiz) si scarica solo quando c'è un avatar da mostrare; nell'attesa
// restano le iniziali (change primo-caricamento-170).
const Escursionista = lazy(() => import('../../quiz/Escursionista').then((m) => ({ default: m.Escursionista })));

export const iniziali = (nome: string, cognome: string): string =>
  ((nome.trim()[0] ?? '') + (cognome.trim()[0] ?? '')).toUpperCase() || '?';

export function AvatarSocio({
  nome,
  cognome,
  avatar,
  dimensione = 40,
  className = '',
}: {
  nome: string;
  cognome: string;
  avatar?: string | null;
  dimensione?: number;
  className?: string;
}) {
  const stile = { width: dimensione, height: dimensione, fontSize: Math.round(dimensione * 0.4) };
  const soloIniziali = (
    <span className={`avatar-socio avatar-iniziali ${className}`} style={stile} aria-hidden="true">
      {iniziali(nome, cognome)}
    </span>
  );
  if (!avatar) return soloIniziali;
  return (
    <Suspense fallback={soloIniziali}>
      <span className={`avatar-socio ${className}`} style={stile} aria-hidden="true">
        <Escursionista valore={avatar} posa="busto" altezza={dimensione} />
      </span>
    </Suspense>
  );
}
