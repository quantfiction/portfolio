// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

export default defineConfig({
  site: 'https://brianblandin.com',
  integrations: [mdx()],
  redirects: {
    // The one-page record was retired; its old links land on the home page.
    '/record': '/',
    // Notes was renamed Writing.
    '/notes': '/writing',
    '/notes/[slug]': '/writing/[slug]',
  },
});
