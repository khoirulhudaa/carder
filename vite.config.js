// import react from '@vitejs/plugin-react';
// import { defineConfig } from 'vite';

// const API = 'http://127.0.0.1:4000';

// export default defineConfig({
//   plugins: [react()],
//   server: {
//     proxy: {
//       '^/api/(auth|test|progress|social|leaderboard)': API,
//       '/socket.io': { target: API, ws: true },
//     },
//   },
// });


import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const API = 'http://127.0.0.1:4000';

export default defineConfig({
  plugins: [react()],

  server: {
    proxy: {
      '/api': {
        target: API,
        changeOrigin: true,
      },

      '/socket.io': {
        target: API,
        ws: true,
        changeOrigin: true,
      },
    },
  },
});
