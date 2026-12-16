import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ base: './content/projects', pattern: '*.json' }),
  schema: z.object({
    title: z.string().trim().min(1),
    description: z.string().trim().min(1),
    order: z.number().int().default(0),
    tags: z.array(z.string().trim().min(1)),
    url: z.httpUrl().optional(),
    cover: z.object({
      src: z.string().min(1),
      alt: z.string().trim().min(1),
      width: z.number().int().positive(),
      height: z.number().int().positive(),
      avif: z.string().optional(),
      webp: z.string().optional(),
    }),
    video: z
      .object({
        mp4: z.string().min(1),
        webm: z.string().optional(),
        captions: z.string().optional(),
      })
      .optional(),
  }),
});

export const collections = { projects };
