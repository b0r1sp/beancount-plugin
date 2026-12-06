import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  // One script file: EUI loads each icon as its own chunk otherwise.
  build: { chunkSizeWarningLimit: 4000, rolldownOptions: { output: { codeSplitting: false } } },
});
