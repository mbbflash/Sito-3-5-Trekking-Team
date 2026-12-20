// Dissolvenza tra le pagine solo nell'app installata (change transizioni-app-installata, spec pwa).
// Nel browser normale il cambio di pagina resta immediato, come chiede DESIGN.md.
// Accesso ai globali con tipi minimi, così il file si controlla anche nel progetto dei test (senza "dom").

type Globali = {
  matchMedia: (q: string) => { matches: boolean };
  navigator: { standalone?: boolean };
  document: { startViewTransition?: unknown; documentElement: { dataset: Record<string, string | undefined> } };
};
const g = () => globalThis as unknown as Globali;

/** Vero quando il sito è aperto dall'app installata (Android, computer, iPhone). */
export const inApp = () => g().matchMedia('(display-mode: standalone)').matches || g().navigator.standalone === true;

/** Vero se il prossimo cambio di pagina deve sfumare: app installata, browser capace, animazioni permesse. */
export function transizioneTraPagine(): boolean {
  const { document: d, matchMedia: mm } = g();
  return (
    'startViewTransition' in d &&
    inApp() &&
    d.documentElement.dataset.animazioni !== 'no' &&
    !mm('(prefers-reduced-motion: reduce)').matches
  );
}
