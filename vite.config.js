import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// AniCOMS is a static, frontend-only app.
// `vite build` outputs dist/ — deploy that folder to Netlify, Vercel
// or Cloudflare Pages. SPA fallback is configured in public/_redirects
// (Netlify / Cloudflare Pages) and vercel.json (Vercel).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2020',
    cssCodeSplit: true,
  },
});
