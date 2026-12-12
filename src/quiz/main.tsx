import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { BASE } from './api';
import { Giocatore } from './Giocatore';
import { Schermo } from './Schermo';
import './quiz.css';

// App del quiz della serata (change quiz-annuale): telefono dei giocatori su /, proiettore su /schermo,
// area amministrativa su /admin (caricata a parte). Negli altri ambienti gli stessi percorsi sono sotto /quiz.
const Admin = lazy(() => import('./admin/Admin'));

function Quiz() {
  const percorso = location.pathname.slice(BASE.length) || '/';
  if (percorso.startsWith('/admin'))
    return (
      <Suspense fallback={<p className="p-5">Carico l&apos;area amministrativa…</p>}>
        <Admin />
      </Suspense>
    );
  if (percorso.startsWith('/schermo')) return <Schermo />;
  return <Giocatore />;
}

const radice = document.getElementById('quiz');
if (radice)
  createRoot(radice).render(
    <StrictMode>
      <Quiz />
    </StrictMode>,
  );
