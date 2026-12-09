/** Indirizzo di un'immagine di public/img: in produzione /img/..., nell'anteprima statica relativo alla pagina. */
export const img = (nome: string): string => import.meta.env.BASE_URL + 'img/' + nome;
