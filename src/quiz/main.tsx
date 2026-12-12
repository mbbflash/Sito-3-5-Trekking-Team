import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './quiz.css';

// App del quiz della serata (change quiz-annuale). L'interfaccia giocosa arriva dopo l'approvazione del prototipo.
function Quiz() {
  return (
    <main className="min-h-dvh grid place-items-center bg-cielo font-sans text-inchiostro">
      <h1 className="font-display text-3xl font-bold">Quiz della serata</h1>
    </main>
  );
}

const radice = document.getElementById('quiz');
if (radice)
  createRoot(radice).render(
    <StrictMode>
      <Quiz />
    </StrictMode>,
  );
