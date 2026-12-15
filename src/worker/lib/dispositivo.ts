// Etichetta leggibile del dispositivo per "Dispositivi collegati" (change sessioni-protette).
// Si salva solo l'etichetta, mai lo User-Agent intero né l'indirizzo IP.

const BROWSER: [RegExp, string][] = [
  [/Edg(A|iOS)?\//, 'Edge'],
  [/SamsungBrowser\//, 'Samsung Internet'],
  [/(Firefox|FxiOS)\//, 'Firefox'],
  [/(OPR|Opera)\//, 'Opera'],
  [/(Chrome|CriOS)\//, 'Chrome'],
  [/Safari\//, 'Safari'],
];

const SISTEMA: [RegExp, string][] = [
  [/iPhone/, 'iPhone'],
  [/iPad/, 'iPad'],
  [/Android/, 'Android'],
  [/Windows/, 'Windows'],
  [/Mac OS X|Macintosh/, 'Mac'],
  [/CrOS/, 'Chromebook'],
  [/Linux/, 'Linux'],
];

export function etichettaDispositivo(ua: string | null | undefined): string {
  if (!ua) return 'Browser sconosciuto';
  const browser = BROWSER.find(([re]) => re.test(ua))?.[1];
  const sistema = SISTEMA.find(([re]) => re.test(ua))?.[1];
  if (browser && sistema) return `${browser} su ${sistema}`;
  return (browser ?? sistema ?? 'Browser sconosciuto').slice(0, 60);
}
