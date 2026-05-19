import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/posts' }),
  schema: ({ image }) => z.object({
    title: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    description: z.string().optional(),
    categories: z.union([z.string(), z.array(z.string())]).optional(),
    tags: z.union([z.string(), z.array(z.string())]).optional(),
    cover: image().optional(),
    top_img: image().optional(),
    thumbnail: image().optional(),
    banner: image().optional(),
    author: z.string().optional(),
    draft: z.boolean().optional().default(false),
    license: z.boolean().optional().default(true),
    reward: z.boolean().optional().default(true),
    toc: z.boolean().optional().default(true),
    published: z.boolean().optional().default(true),
    math: z.boolean().optional(),
    mermaid: z.boolean().optional(),
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date().optional(),
    description: z.string().optional(),
    layout: z.string().optional(),
    math: z.boolean().optional(),
    mermaid: z.boolean().optional(),
  }),
});

export const collections = { posts, pages };
