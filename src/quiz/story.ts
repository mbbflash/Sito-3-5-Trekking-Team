// Story 1080x1920 da scaricare o condividere a fine partita (change quiz-annuale): paesaggio del quiz,
// avatar del giocatore, posizione e punti, con i caratteri del sito.
import { COLORI as T } from '../shared/colori';

interface DatiStory {
  titolo: string;
  nome: string;
  posizione: number;
  punti: number;
  riconoscimento?: string | undefined;
  avatar: SVGSVGElement | null;
}

async function immagineDa(svg: SVGSVGElement): Promise<HTMLImageElement> {
  const testo = new XMLSerializer().serializeToString(svg);
  const url = URL.createObjectURL(new Blob([testo], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export async function creaStory(d: DatiStory): Promise<Blob> {
  const c = document.createElement('canvas');
  c.width = 1080;
  c.height = 1920;
  const g = c.getContext('2d');
  if (!g) throw new Error('Canvas non disponibile');
  await document.fonts.ready;
  const cielo = g.createLinearGradient(0, 0, 0, 1920);
  cielo.addColorStop(0, T.tramonto);
  cielo.addColorStop(0.55, T.tramontoPesca);
  cielo.addColorStop(1, T.tramontoRosa);
  g.fillStyle = cielo;
  g.fillRect(0, 0, 1080, 1920);
  g.fillStyle = T.sole;
  g.beginPath();
  g.arc(540, 980, 150, 0, Math.PI * 2);
  g.fill();
  const monte = (punti: [number, number][], colore: string) => {
    g.fillStyle = colore;
    g.beginPath();
    g.moveTo(0, 1920);
    for (const [x, y] of punti) g.lineTo(x, y);
    g.lineTo(1080, 1920);
    g.fill();
  };
  monte(
    [
      [0, 1300],
      [220, 1100],
      [400, 1240],
      [560, 980],
      [760, 1200],
      [920, 1060],
      [1080, 1220],
    ],
    T.illBordeaux,
  );
  monte(
    [
      [0, 1560],
      [300, 1470],
      [620, 1540],
      [1080, 1480],
    ],
    T.illBosco,
  );

  g.textAlign = 'center';
  g.fillStyle = T.inchiostro;
  g.font = '700 64px "Barlow Semi Condensed", sans-serif';
  g.fillText('Tre Quinti Trekking', 540, 180);
  g.font = '600 52px Barlow, sans-serif';
  g.fillText(d.titolo, 540, 260);
  if (d.avatar) g.drawImage(await immagineDa(d.avatar), 399, 330, 282, 480);
  g.font = '700 96px "Barlow Semi Condensed", sans-serif';
  g.fillText(d.nome, 540, 870);

  g.fillStyle = T.bianco;
  g.font = '700 200px "Barlow Semi Condensed", sans-serif';
  g.fillText(`${d.posizione}°`, 540, 1720);
  g.font = '600 64px Barlow, sans-serif';
  g.fillText(`${d.punti} punti`, 540, 1810);
  if (d.riconoscimento) {
    g.font = '700 56px "Barlow Semi Condensed", sans-serif';
    g.fillText(d.riconoscimento, 540, 1400);
  }
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('Story non creata'))), 'image/png'));
}

/** Condivide la Story dove si può (telefono), altrimenti la scarica. */
export async function condividiStory(b: Blob): Promise<void> {
  const file = new File([b], 'quiz-tre-quinti.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title: 'Quiz Tre Quinti' }).catch(() => undefined);
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
