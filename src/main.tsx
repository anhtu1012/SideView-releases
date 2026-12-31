import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { Home } from './pages/Home.tsx';
import './styles.css';

const root = document.getElementById('root')!;
const page = (
  <StrictMode>
    <Home lang={document.documentElement.lang === 'en' ? 'en' : 'vi'} />
  </StrictMode>
);

// The build fills #root in already; the dev server does not.
if (root.hasChildNodes()) hydrateRoot(root, page);
else createRoot(root).render(page);
