import { defineConfig } from 'vite';

// A single, self-contained browser entry, served from the desktop binary.
export default defineConfig({
  publicDir: false,
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  build: {
    outDir: 'dist/desktop-auth',
    lib: {
      entry: 'src/desktop-signin.ts',
      formats: ['iife'],
      name: 'DaybitSignIn',
      fileName: () => 'signin.js',
    },
  },
});
