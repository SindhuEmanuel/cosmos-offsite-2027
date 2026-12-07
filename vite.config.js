import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' so the built files load correctly inside the Android (Capacitor) app
export default defineConfig({
  plugins: [react()],
  base: './',
});
