import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const status = z.enum(['draft', 'published']).default('draft');
// Featured pieces are the flagships on the home page.
const featured = z.boolean().default(false);

const work = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/work' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    date: z.coerce.date(),
    // One line on what the piece covers, e.g. "3 weeks · solo · TypeScript, PostgreSQL".
    scope: z.string(),
    kind: z.enum(['case study', 'analysis', 'explainer']),
    tags: z.array(z.string()).default([]),
    // Optional headline number for the card, e.g. { value: '95.3%', label: 'pass rate' }.
    stat: z.object({ value: z.string(), label: z.string() }).optional(),
    featured,
    status,
  }),
});

const writing = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/writing' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    summary: z.string().optional(),
    featured,
    status,
  }),
});

export const collections = { work, writing };
