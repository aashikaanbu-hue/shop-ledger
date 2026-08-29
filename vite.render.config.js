import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: 'render',
  plugins: [react()],
  define: {
    'process.env.NEXT_PUBLIC_API_BASE_URL': JSON.stringify(
      process.env.NEXT_PUBLIC_API_BASE_URL || 'https://shop-ledger-4e08.onrender.com/api',
    ),
  },
  build: {
    outDir: '../render-dist',
    emptyOutDir: true,
  },
});
