import type { ComponentType } from 'react';
import type { Decorazione } from '../../../shared/decorazioni';

// Un file per ogni decorazione di stagione (change tema-stagionale): si scarica solo quella del giorno.
const DECORAZIONI: Record<Decorazione, () => Promise<{ default: ComponentType }>> = {
  natale: () => import('./natale'),
  capodanno: () => import('./capodanno'),
  inverno: () => import('./inverno'),
  carnevale: () => import('./carnevale'),
  pasqua: () => import('./pasqua'),
  primavera: () => import('./primavera'),
  estate: () => import('./estate'),
  sanlorenzo: () => import('./sanlorenzo'),
  autunno: () => import('./autunno'),
  montagna: () => import('./montagna'),
  festone: () => import('./festone'),
};

export const carica = (d: Decorazione) => DECORAZIONI[d]();
