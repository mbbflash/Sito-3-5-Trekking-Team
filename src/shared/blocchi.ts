import { fotoDelSito, testo, urlSicuro } from './testo';

// Modello a blocchi delle pagine delle uscite (spec pagine-uscite).

export const TIPI_BLOCCO = [
  'titolo',
  'testo',
  'foto',
  'galleria',
  'pulsante',
  'separatore',
  'dati',
  'riquadro',
  'grafica',
] as const;
export const ICONE_OK = [
  '',
  'scarpone',
  'zaino',
  'acqua',
  'attenzione',
  'orologio',
  'sole',
  'pioggia',
  'neve',
  'montagna',
  'info',
  'cibo',
  'bussola',
  'sentiero',
  'auto',
  'luogo',
  'calendario',
  'foto',
  'persone',
  'idea',
  'cuore',
  'stella',
] as const;
export const STILI_OK = ['info', 'attenzione', 'consiglio'] as const;
export const GRAFICHE_OK = ['montagne', 'sentiero', 'bosco', 'segnavia'] as const;

type Allinea = '' | 'centro' | 'destra';
export type Blocco = (
  | { tipo: 'titolo'; testo: string; icona: string; allinea: Allinea }
  | { tipo: 'riquadro'; testo: string; icona: string; stile: string }
  | { tipo: 'grafica'; nome: string }
  | { tipo: 'testo'; testo: string; allinea: Allinea; dim: '' | 'grande' | 'piccolo' }
  | { tipo: 'foto'; url: string; didascalia: string }
  | { tipo: 'galleria'; foto: { url: string; didascalia: string }[] }
  | { tipo: 'pulsante'; testo: string; url: string }
  | { tipo: 'dati'; durata: string; quota_max: string; quota_min: string }
  | { tipo: 'separatore' }
) & { nome?: string };

type Grezzo = Record<string, unknown>;

const tra = <T extends string>(v: unknown, ammessi: readonly T[], altrimenti: T): T =>
  (ammessi as readonly unknown[]).includes(v) ? (v as T) : altrimenti;
const allinea = (v: unknown): Allinea => tra(v, ['centro', 'destra'] as const, '');

function pulisciUno(b: Grezzo): Blocco {
  switch (b.tipo) {
    case 'titolo':
      return {
        tipo: 'titolo',
        testo: testo(b.testo, 150),
        icona: tra(b.icona, ICONE_OK, ''),
        allinea: allinea(b.allinea),
      };
    case 'riquadro':
      return {
        tipo: 'riquadro',
        testo: testo(b.testo, 3000),
        icona: tra(b.icona, ICONE_OK, 'info'),
        stile: tra(b.stile, STILI_OK, 'info'),
      };
    case 'grafica':
      return { tipo: 'grafica', nome: tra(b.nome, GRAFICHE_OK, 'montagne') };
    case 'testo':
      return {
        tipo: 'testo',
        testo: testo(b.testo, 6000),
        allinea: allinea(b.allinea),
        dim: tra(b.dim, ['grande', 'piccolo'] as const, ''),
      };
    case 'foto':
      return { tipo: 'foto', url: fotoDelSito(b.url) ? b.url : '', didascalia: testo(b.didascalia, 200) };
    case 'galleria': {
      const foto = Array.isArray(b.foto) ? (b.foto as unknown[]) : [];
      return {
        tipo: 'galleria',
        foto: foto
          .filter((f): f is Grezzo & { url: string } => !!f && typeof f === 'object' && fotoDelSito((f as Grezzo).url))
          .slice(0, 40)
          .map((f) => ({ url: f.url, didascalia: testo(f.didascalia, 200) })),
      };
    }
    case 'pulsante':
      return { tipo: 'pulsante', testo: testo(b.testo, 60) || 'Apri', url: urlSicuro(b.url) ? b.url : '' };
    case 'dati':
      return {
        tipo: 'dati',
        durata: testo(b.durata, 30),
        quota_max: testo(b.quota_max, 20),
        quota_min: testo(b.quota_min, 20),
      };
    default:
      return { tipo: 'separatore' };
  }
}

/** Tiene al massimo 80 blocchi dei tipi ammessi, con campi limitati e URL sicure. */
export function pulisciBlocchi(arr: unknown): Blocco[] {
  if (!Array.isArray(arr)) return [];
  return (arr as unknown[])
    .slice(0, 80)
    .filter(
      (b): b is Grezzo =>
        !!b && typeof b === 'object' && (TIPI_BLOCCO as readonly unknown[]).includes((b as Grezzo).tipo),
    )
    .map((b) => {
      const r = pulisciUno(b);
      if (b.nome && b.tipo !== 'grafica') r.nome = testo(b.nome, 60);
      return r;
    });
}
