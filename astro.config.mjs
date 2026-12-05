import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// GitHub Pages project sites live under /<repo>/. A custom domain uses
// BASE_PATH=/ and SITE_URL=https://polaris.example.com at build time.
const base = process.env.BASE_PATH ?? '/polaris-web';
const site = process.env.SITE_URL ?? 'https://neo22s.github.io';

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'always',
  integrations: [sitemap()],
  markdown: {
    shikiConfig: {
      theme: 'css-variables',
    },
  },
});
