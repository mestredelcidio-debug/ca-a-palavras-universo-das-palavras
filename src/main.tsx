import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { isPlaygamaWeb } from './utils/platform';
import { playgamaService } from './services/playgamaService';

async function startApplication() {
  if (isPlaygamaWeb()) {
    await playgamaService.init();
  }
  const { default: App } = await import('./App.tsx');
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

void startApplication();
