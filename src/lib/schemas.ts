import { z } from 'zod';

export const pillarSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  group: z.enum(['bill', 'payer']),
  axisCaption: z.string().optional(),
  subtitle: z.string().min(1),
  colorVar: z.string().min(1),
  softColorVar: z.string().min(1),
});

export const companionSchema = z.object({
  kind: z.enum([
    'policy-brief',
    'analysis',
    'working-paper',
    'data-explorer',
    'research-briefing',
    'press',
    'webinar',
  ]),
  title: z.string().min(1),
  outlet: z.string().min(1),
  date: z.string().min(1),
  url: z.url().optional(),
});

export const relatedLinkSchema = z.object({
  id: z.string().min(1),
  reason: z.string().min(1),
});

export const publicationSchema = z.object({
  title: z.string().min(1),
  shortTitle: z.string().min(1).max(48),
  authors: z.array(z.string().min(1)).min(1),
  authorNote: z.string().optional(),
  role: z.enum(['sole', 'first', 'lead-coauthor', 'coauthor', 'consortium']),
  status: z.enum(['published', 'forthcoming', 'working-paper', 'in-progress', 'policy-report']),
  year: z.number().int().min(2015).max(2035).optional(),
  venue: z.string().optional(),
  featured: z.boolean().default(false),
  pillars: z.array(z.string().min(1)).min(1).max(2),
  mapTag: z.enum(['method', 'consortium', 'scenario']).optional(),
  models: z.array(z.string().min(1)).default([]),
  takeaway: z.string().min(1),
  links: z
    .object({
      doi: z.url().optional(),
      ssrn: z.url().optional(),
      pdf: z.string().optional(),
      code: z.url().optional(),
      explorer: z.url().optional(),
      brief: z.url().optional(),
    })
    .default({}),
  companions: z.array(companionSchema).default([]),
  lineage: z.array(relatedLinkSchema).default([]),
  related: z.array(relatedLinkSchema).default([]),
  bibtex: z
    .object({
      entryType: z.enum(['article', 'unpublished', 'techreport', 'misc']).default('article'),
      key: z.string().optional(),
      journal: z.string().optional(),
      volume: z.string().optional(),
      pages: z.string().optional(),
      note: z.string().optional(),
    })
    .optional(),
});

export const siteSchema = z.object({
  name: z.string().min(1),
  role: z.string().min(1),
  affiliation: z.string().min(1),
  secondaryAffiliation: z.string().optional(),
  location: z.string().min(1),
  email: z.email(),
  headline: z.string().min(1),
  bio: z.string().min(1),
  mapTitle: z.string().min(1),
  mapIntro: z.string().min(1),
  statusNotice: z.string().optional(),
  cvPdf: z.string().optional(),
  profiles: z.object({
    scholar: z.url(),
    linkedin: z.url(),
    orcid: z.string().min(1),
    orcidUrl: z.url(),
    github: z.url(),
  }),
});

export const cvSchema = z.object({
  updated: z.string().min(1),
  appointments: z.array(
    z.object({
      institution: z.string(),
      location: z.string(),
      role: z.string(),
      period: z.string(),
      details: z.array(z.string()).default([]),
    }),
  ),
  education: z.array(
    z.object({
      institution: z.string(),
      location: z.string(),
      degree: z.string(),
      period: z.string(),
      details: z.array(z.string()).default([]),
    }),
  ),
  grants: z.array(
    z.object({
      title: z.string(),
      funder: z.string(),
      role: z.string(),
      period: z.string(),
      details: z.array(z.string()).default([]),
    }),
  ),
  teaching: z.array(
    z.object({
      course: z.string(),
      institution: z.string(),
      role: z.string(),
      period: z.string(),
      details: z.array(z.string()).default([]),
    }),
  ),
  supervision: z.array(
    z.object({
      period: z.string(),
      student: z.string(),
      role: z.string(),
      institution: z.string(),
      thesis: z.string(),
      url: z.url().optional(),
    }),
  ),
  awards: z.array(
    z.object({
      year: z.string(),
      title: z.string(),
      details: z.string(),
    }),
  ),
  presentations: z.object({
    invited: z.array(
      z.object({
        title: z.string(),
        events: z.string(),
        links: z
          .array(
            z.object({
              label: z.string(),
              url: z.url(),
            }),
          )
          .default([]),
      }),
    ),
    contributed: z.array(
      z.object({
        title: z.string(),
        events: z.string(),
      }),
    ),
  }),
  service: z.object({
    summary: z.string(),
    journals: z.array(z.string()),
  }),
  earlierExperience: z.array(
    z.object({
      organization: z.string(),
      location: z.string(),
      role: z.string(),
      period: z.string(),
      summary: z.string(),
    }),
  ),
  skills: z.object({
    software: z.array(
      z.object({
        level: z.string(),
        items: z.string(),
      }),
    ),
    languages: z.string(),
    training: z.array(z.string()),
  }),
});

export type Pillar = z.infer<typeof pillarSchema>;
export type PublicationData = z.infer<typeof publicationSchema>;
export type SiteConfig = z.infer<typeof siteSchema>;
export type CvData = z.infer<typeof cvSchema>;
