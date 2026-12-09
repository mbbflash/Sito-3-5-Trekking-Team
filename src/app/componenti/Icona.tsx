import { GRAFICHE, ICONE } from './icone-svg';

export function Icona({ nome }: { nome: string }) {
  const svg = ICONE[nome];
  if (!svg) return null;
  return <svg className="ico" viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />;
}

export function Grafica({ nome }: { nome: string }) {
  const svg = GRAFICHE[nome];
  if (!svg) return null;
  return <div className={`grafica grafica-${nome}`} dangerouslySetInnerHTML={{ __html: svg }} />;
}

export const esisteIcona = (nome: string | undefined): nome is string => !!nome && nome in ICONE;
