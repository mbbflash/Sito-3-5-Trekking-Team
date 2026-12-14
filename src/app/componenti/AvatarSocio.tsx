// Avatar del socio (change area-socio-arricchita, spec area-soci "Dove compare l'avatar"): il busto dell'escursionista
// disegnato con lo stesso codice del quiz oppure, senza avatar, un cerchio bordeaux con le iniziali.

import { Escursionista } from '../../quiz/Escursionista';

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
  if (!avatar)
    return (
      <span className={`avatar-socio avatar-iniziali ${className}`} style={stile} aria-hidden="true">
        {iniziali(nome, cognome)}
      </span>
    );
  return (
    <span className={`avatar-socio ${className}`} style={stile} aria-hidden="true">
      <Escursionista valore={avatar} posa="busto" altezza={dimensione} />
    </span>
  );
}
