import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { EuiProvider } from '@elastic/eui';
import '@elastic/charts/dist/theme_only_light.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <EuiProvider colorMode="light">
      <App />
    </EuiProvider>
  </StrictMode>,
);
