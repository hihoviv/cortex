import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@xyflow/react/dist/style.css';
import './index.css';
import { App } from './App';
import { CortexProvider } from './store/CortexProvider';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CortexProvider>
      <App />
    </CortexProvider>
  </StrictMode>,
);
