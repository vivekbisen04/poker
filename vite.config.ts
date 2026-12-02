import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' => the build works from any folder / static host (Netlify, Vercel, GitHub Pages, S3…)
export default defineConfig({
  base: './',
  plugins: [react()],
});
