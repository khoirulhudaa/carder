import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '^/api/(auth|test|progress|social)': 'http://localhost:4000',
    },
  },
});