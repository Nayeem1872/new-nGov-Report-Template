import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { NgovProvider } from './store';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <NgovProvider>
      <App />
    </NgovProvider>
  </StrictMode>,
);
