import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@xyflow/react/dist/style.css';
import './index.css';
import { App } from './App';
import { CortexProvider } from './store/CortexProvider';
import { ErrorBoundary } from './components/ErrorBoundary';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <CortexProvider>
        <App />
      </CortexProvider>
    </ErrorBoundary>
  </StrictMode>,
);
