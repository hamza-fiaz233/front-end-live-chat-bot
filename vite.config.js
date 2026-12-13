import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Official Tailwind CSS v4 + Vite setup: the @tailwindcss/vite plugin
// replaces the old PostCSS + tailwind.config.js approach.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    open: true,
  },
  build: {
    rolldownOptions: {
      output: {
        // Split large, rarely-changing libraries into their own cached chunks.
        codeSplitting: {
          groups: [
            // Gemini (Firebase AI Logic) gets its own chunk.
            { name: 'firebase-ai', test: /node_modules[\\/]@firebase[\\/]ai[\\/]/, priority: 2 },
            { name: 'firebase', priority: 1, test: /node_modules[\\/](@firebase|firebase)[\\/]/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
});
