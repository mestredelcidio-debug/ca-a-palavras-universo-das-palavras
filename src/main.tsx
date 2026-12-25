import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { isPlaygamaWeb, setPlatformLanguage } from './utils/platform';
import { playgamaService } from './services/playgamaService';

async function startApplication() {
  if (isPlaygamaWeb()) {
    const ready = await playgamaService.init();
    if (ready) setPlatformLanguage(playgamaService.getLanguage());
  }
  const { default: App } = await import('./App.tsx');
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

void startApplication();
