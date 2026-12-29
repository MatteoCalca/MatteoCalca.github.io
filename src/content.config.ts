import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { publicationSchema } from './lib/schemas';

const publications = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/publications' }),
  schema: publicationSchema,
});

export const collections = { publications };
