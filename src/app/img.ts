/** Indirizzo di un'immagine di public/img: in produzione /img/..., nell'anteprima statica relativo alla pagina. */
export const img = (nome: string): string => import.meta.env.BASE_URL + 'img/' + nome;

/** Punto da tenere al centro quando una foto viene ritagliata (change inquadratura-foto); senza voce resta il centro. */
export const INQUADRATURA: Record<string, string> = {
  'home.jpg': '72% 40%',
  'associazione.jpg': '62% 45%',
  'fascia-crinale.jpg': '40% 45%',
  'fascia-valle.jpg': '45% 62%',
  'fascia-pianoro.jpg': '75% 55%',
  'ultima.jpg': '50% 35%',
};

/** Posizione CSS per l'indirizzo o il nome di una foto. */
export const inquadratura = (foto: string): string | undefined => INQUADRATURA[foto.split('/').pop() ?? ''];
