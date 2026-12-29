import fs from 'node:fs';
import path from 'node:path';
import * as yaml from 'js-yaml';
import { z } from 'zod';
import { cvSchema, pillarSchema, siteSchema, type CvData, type Pillar, type SiteConfig } from './schemas';

const DATA_DIR = path.resolve(process.cwd(), 'src/data');

function readYamlFile<T>(filename: string, schema: z.ZodType<T>): T {
  const fullPath = path.join(DATA_DIR, filename);
  const raw = fs.readFileSync(fullPath, 'utf-8');
  const parsed = yaml.load(raw);
  const result = schema.safeParse(parsed);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid data in src/data/${filename}:\n${details}`);
  }
  return result.data;
}

export function loadSiteConfig(): SiteConfig {
  return readYamlFile('site.yaml', siteSchema);
}

export function loadPillars(): Pillar[] {
  return readYamlFile('pillars.yaml', z.array(pillarSchema).min(1));
}

export function loadCvData(): CvData {
  return readYamlFile('cv.yaml', cvSchema);
}
