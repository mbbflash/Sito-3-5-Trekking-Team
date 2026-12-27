// Suoni del quiz generati al momento con Web Audio (nessun file): passo di scarponi, campanaccio, fanfara.
// Spenti di default fino al primo tocco; si possono silenziare (preferenza nel telefono).

import { leggi, scrivi } from './memoria';

let contesto: AudioContext | null = null;
const CHIAVE = 'tq-quiz-muto';

export const muto = (): boolean => leggi(CHIAVE) === '1';
export const impostaMuto = (si: boolean): void => scrivi(CHIAVE, si ? '1' : '0');

function nota(freq: number, inizio: number, durata: number, tipo: OscillatorType = 'sine', volume = 0.15) {
  if (!contesto) return;
  const o = contesto.createOscillator();
  const g = contesto.createGain();
  o.type = tipo;
  o.frequency.value = freq;
  const t = contesto.currentTime + inizio;
  g.gain.setValueAtTime(volume, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + durata);
  o.connect(g).connect(contesto.destination);
  o.start(t);
  o.stop(t + durata);
}

/** Da chiamare dentro un tocco: i browser fanno partire l'audio solo dopo un gesto. */
export function sveglia(): void {
  if (!contesto) contesto = new AudioContext();
  void contesto.resume();
}

export function suona(tipo: 'passo' | 'giusta' | 'sbagliata' | 'podio'): void {
  if (muto() || !contesto) return;
  if (tipo === 'passo') nota(90, 0, 0.08, 'triangle', 0.2);
  if (tipo === 'giusta') [880, 1320, 880].forEach((f, i) => nota(f, i * 0.12, 0.5, 'sine', 0.12));
  if (tipo === 'sbagliata') nota(160, 0, 0.35, 'sawtooth', 0.06);
  if (tipo === 'podio') [523, 659, 784, 1047].forEach((f, i) => nota(f, i * 0.15, 0.4, 'triangle', 0.12));
}
