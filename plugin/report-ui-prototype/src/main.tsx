import { createRoot } from 'react-dom/client';
import { EuiProvider } from '@elastic/eui';
import '@elastic/charts/dist/theme_only_light.css';
import { App } from './App';

// No StrictMode: its double mount in development puts the chart legend at the
// wrong side (the chart library keeps state across the second mount). The
// development view must look like the build.
createRoot(document.getElementById('root')!).render(
  <EuiProvider colorMode="light">
    <App />
  </EuiProvider>,
);
