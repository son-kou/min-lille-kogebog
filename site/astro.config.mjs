// GitHub Pages: set SITE (e.g. https://<user>.github.io) and BASE (e.g. /min-lille-kogebog/) at build time.
import { defineConfig } from 'astro/config';

const base = process.env.BASE || '/';
export default defineConfig({
  site: process.env.SITE || 'http://127.0.0.1:4321',
  base: base.endsWith('/') ? base : `${base}/`,
  trailingSlash: 'always',
  output: 'static',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  devToolbar: { enabled: false },
  telemetry: false,
});
