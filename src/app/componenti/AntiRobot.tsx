import { useEffect, useRef } from 'react';
import { useMe } from './Google';
import { scriptFidato } from '../fidato';

// Controllo anti-robot di Cloudflare Turnstile nei moduli pubblici (change moduli-anti-robot).
// Lo script si carica solo se il sito ha la chiave (secret impostati) e solo quando un modulo lo mostra.
// Il widget compare solo se serve un'interazione e mette il token nel campo nascosto "cf-turnstile-response" del
// modulo, che il FormData del modulo invia da solo.

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
export const CAMPO_TURNSTILE = 'cf-turnstile-response';

interface Turnstile {
  render: (el: HTMLElement, opz: Record<string, unknown>) => string | undefined;
  reset: (id?: string) => void;
  remove: (id: string) => void;
}
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let caricamento: Promise<Turnstile> | null = null;

function caricaTurnstile(): Promise<Turnstile> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  caricamento ??= new Promise<Turnstile>((ok, ko) => {
    const s = document.createElement('script');
    s.src = scriptFidato(SCRIPT);
    s.async = true;
    // una promessa respinta non si tiene: il tentativo dopo riscarica lo script
    const fallito = () => {
      caricamento = null;
      s.remove();
      ko(new Error('Turnstile non caricato'));
    };
    s.onload = () => (window.turnstile ? ok(window.turnstile) : fallito());
    s.onerror = fallito;
    document.head.appendChild(s);
  });
  return caricamento;
}

/** Chiave pubblica di Turnstile, o null se il controllo è spento sul sito. */
export function useChiaveTurnstile(): string | null {
  return useMe().data?.turnstile ?? null;
}

/**
 * Riquadro anti-robot da mettere dentro il <form>. Cambiare `giro` (per esempio dopo un invio non riuscito) chiede un
 * token nuovo, perché ogni token vale una volta sola.
 */
export function AntiRobot({ chiave, giro = 0 }: { chiave: string | null; giro?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const id = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!chiave || !box.current) return;
    let attivo = true;
    const el = box.current;
    caricaTurnstile()
      .then((t) => {
        if (!attivo || id.current) return;
        id.current = t.render(el, {
          sitekey: chiave,
          appearance: 'interaction-only',
          language: 'it',
          theme: 'auto',
          'response-field-name': CAMPO_TURNSTILE,
        });
      })
      .catch(() => undefined);
    return () => {
      attivo = false;
      if (id.current) window.turnstile?.remove(id.current);
      id.current = undefined;
    };
  }, [chiave]);

  useEffect(() => {
    if (giro && id.current) window.turnstile?.reset(id.current);
  }, [giro]);

  if (!chiave) return null;
  return <div ref={box} className="anti-robot" />;
}

/** false se il controllo è acceso ma il token non è ancora arrivato nel modulo. */
export function tokenPronto(chiave: string | null, form: HTMLFormElement): boolean {
  if (!chiave) return true;
  const v = new FormData(form).get(CAMPO_TURNSTILE);
  return typeof v === 'string' && v.length > 0;
}

export const ATTENDI_TURNSTILE =
  'Un momento: è in corso il controllo anti-robot. Riprova tra qualche secondo; se resta bloccato ricarica la pagina.';
