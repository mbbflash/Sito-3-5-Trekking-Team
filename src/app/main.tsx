import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider, createBrowserRouter } from 'react-router';
import { Layout } from './componenti/Layout';
import { Home } from './pagine/Home';
import { Area, Associazione, Contatti, Convenzioni, Faq, NonTrovata } from './pagine/Statiche';
import { Uscita } from './pagine/Uscita';
import { Uscite } from './pagine/Uscite';
import './stili.css';

// Nuovo frontend React (change migrazione-stack, fase 2): convive con il sito attuale sotto /nuovo/.

const client = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, refetchOnWindowFocus: false } } });

const router = createBrowserRouter(
  [
    {
      element: <Layout />,
      children: [
        { index: true, element: <Home /> },
        { path: 'uscite', element: <Uscite /> },
        { path: 'uscite/:id', element: <Uscita /> },
        { path: 'associazione', element: <Associazione /> },
        { path: 'convenzioni', element: <Convenzioni /> },
        { path: 'faq', element: <Faq /> },
        { path: 'contatti', element: <Contatti /> },
        { path: 'area', element: <Area /> },
        { path: '*', element: <NonTrovata /> },
      ],
    },
  ],
  { basename: '/nuovo' },
);

const radice = document.getElementById('radice');
if (radice)
  createRoot(radice).render(
    <StrictMode>
      <QueryClientProvider client={client}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </StrictMode>,
  );
