// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

export default defineConfig({
  site: 'https://brianblandin.com',
  integrations: [mdx()],
  // The record is the home page until the new home launches (see src/lib/site.ts).
  redirects: {
    '/record': '/',
  },
});
