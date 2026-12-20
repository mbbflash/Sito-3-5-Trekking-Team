// Trusted Types, per ora in sola osservazione (change trusted-types-osservazione, guida web moderna trusted-types).
// Il Worker manda l'intestazione Content-Security-Policy-Report-Only "require-trusted-types-for 'script'": il browser
// non blocca nulla, ma segnala ogni scrittura di HTML o di indirizzi di script fatta con una stringa semplice
// (segnala-errori.ts la porta nel registro degli errori). Tutti i punti del sito che scrivono HTML passano da qui,
// così quando le segnalazioni saranno a zero si potrà passare al blocco vero.
//
// Le stringhe che arrivano qui sono già sicure: testi passati da esc(), formatta(), formattaRiga() o linkifica() di
// src/shared/formatta.ts, oppure HTML scritto nel codice (icone, informativa). La politica non le ripulisce di nuovo:
// serve a rendere visibili e contabili i punti che scrivono HTML. Per l'HTML di altri c'è setHTML (guida
// sanitize-untrusted-html), che oggi il sito non usa.

/** Oggetto TrustedHTML del browser: React lo accetta in dangerouslySetInnerHTML. */
type Fidato = object;
type Politica = {
  createHTML(s: string): Fidato;
  createScriptURL(s: string): unknown;
};
type Fabbrica = {
  createPolicy(
    nome: string,
    regole: { createHTML: (s: string) => string; createScriptURL: (s: string) => string },
  ): Politica;
};

/** Script che il sito carica da sé: i suoi file e il controllo anti-robot Turnstile (come script-src della CSP). */
const ORIGINI_SCRIPT = ['https://challenges.cloudflare.com'];

function creaPolitica(): Politica | null {
  const fabbrica = (globalThis as { trustedTypes?: Fabbrica }).trustedTypes;
  if (!fabbrica) return null;
  try {
    return fabbrica.createPolicy('tq', {
      createHTML: (s) => s,
      createScriptURL: (s) => {
        const qui = (globalThis as { location?: { href: string; origin: string } }).location;
        const u = new URL(s, qui?.href);
        if (u.origin === qui?.origin || ORIGINI_SCRIPT.includes(u.origin)) return s;
        throw new TypeError('Indirizzo di script non ammesso: ' + u.origin);
      },
    });
  } catch {
    // politica già creata (ricaricamento a caldo in sviluppo) o nome non ammesso: si torna alle stringhe
    return null;
  }
}

const politica = creaPolitica();

// React riscrive innerHTML quando l'oggetto __html cambia: la stessa stringa deve dare sempre lo stesso oggetto,
// altrimenti ogni nuovo disegno riscriverebbe il contenuto (e nell'editor sposterebbe il cursore).
const giaFatti = new Map<string, Fidato>();
const MASSIMO_RICORDATI = 2000;

/** HTML già reso sicuro (vedi sopra) da dare a dangerouslySetInnerHTML, innerHTML o DOMParser. */
export function htmlFidato(s: string): string | Fidato {
  if (!politica) return s;
  let t = giaFatti.get(s);
  if (!t) {
    if (giaFatti.size >= MASSIMO_RICORDATI) giaFatti.clear();
    t = politica.createHTML(s);
    giaFatti.set(s, t);
  }
  return t;
}

/** Indirizzo di uno script del sito o di Turnstile, da dare a script.src o a serviceWorker.register. */
export function scriptFidato(s: string): string {
  // il browser accetta l'oggetto TrustedScriptURL dove i tipi di TypeScript dicono stringa
  return politica ? (politica.createScriptURL(s) as string) : s;
}
