import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwind from '@tailwindcss/vite';

export default defineConfig({
  output: 'static',
  site: process.env.PAGES_SITE,
  base: process.env.PAGES_BASE || '/',
  devToolbar: { enabled: false },
  integrations: [react()],
  vite: { plugins: [tailwind()] },
});
