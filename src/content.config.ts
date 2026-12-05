import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const schema = z.object({
  title: z.string(),
  description: z.string(),
  lang: z.enum(['en', 'es']),
  slug: z.string(),
  section: z.enum(['start', 'learn', 'operate']),
  order: z.number(),
});

const docsEn = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/docs/en' }),
  schema,
});

const docsEs = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/docs/es' }),
  schema,
});

export const collections = { docsEn, docsEs };
