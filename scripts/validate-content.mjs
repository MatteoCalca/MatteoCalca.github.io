import fs from 'node:fs';
import path from 'node:path';
import * as yaml from 'js-yaml';
import { z } from 'zod';

const ROOT = process.cwd();
const PUB_DIR = path.join(ROOT, 'src/content/publications');
const DATA_DIR = path.join(ROOT, 'src/data');

const errors = [];

function checkNoEmDash(filePath, content) {
  if (content.includes('\u2014')) {
    errors.push(`${path.relative(ROOT, filePath)}: contains an em dash (avoid em dashes in site copy)`);
  }
}

function parseFrontmatter(filePath, content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) {
    errors.push(`${path.relative(ROOT, filePath)}: missing YAML frontmatter block`);
    return null;
  }
  try {
    return yaml.load(match[1]);
  } catch (err) {
    errors.push(`${path.relative(ROOT, filePath)}: invalid YAML frontmatter (${err.message})`);
    return null;
  }
}

// 1. Validate YAML files in src/data
const pillarsRaw = fs.readFileSync(path.join(DATA_DIR, 'pillars.yaml'), 'utf-8');
checkNoEmDash(path.join(DATA_DIR, 'pillars.yaml'), pillarsRaw);
const pillars = yaml.load(pillarsRaw);
const pillarIds = new Set(Array.isArray(pillars) ? pillars.map((p) => p.id) : []);
if (pillarIds.size === 0) {
  errors.push('src/data/pillars.yaml: must define at least one pillar with an id');
}

for (const yamlName of ['site.yaml', 'cv.yaml']) {
  const full = path.join(DATA_DIR, yamlName);
  const raw = fs.readFileSync(full, 'utf-8');
  checkNoEmDash(full, raw);
  try {
    yaml.load(raw);
  } catch (err) {
    errors.push(`src/data/${yamlName}: invalid YAML (${err.message})`);
  }
}

// 2. Validate publications cross-references, em dashes, and conservative R&R guard
const pubFiles = fs.readdirSync(PUB_DIR).filter((f) => f.endsWith('.md'));
const pubIds = new Set(pubFiles.map((f) => f.replace(/\.md$/, '')));
const parsedPubs = [];

for (const file of pubFiles) {
  const full = path.join(PUB_DIR, file);
  const raw = fs.readFileSync(full, 'utf-8');
  checkNoEmDash(full, raw);
  const fm = parseFrontmatter(full, raw);
  if (!fm) continue;
  const id = file.replace(/\.md$/, '');
  parsedPubs.push({ id, file, fm });

  if (!Array.isArray(fm.pillars) || fm.pillars.length === 0) {
    errors.push(`src/content/publications/${file}: pillars must list 1 or 2 pillar IDs`);
  } else {
    for (const p of fm.pillars) {
      if (!pillarIds.has(p)) {
        errors.push(`src/content/publications/${file}: unknown pillar "${p}" (valid: ${[...pillarIds].join(', ')})`);
      }
    }
  }

  if (fm.status === 'working-paper' && typeof fm.venue === 'string') {
    for (const forbidden of ['One Earth', 'Nature Climate Change', 'Environmental Research Letters']) {
      if (fm.venue.includes(forbidden)) {
        errors.push(
          `src/content/publications/${file}: venue names "${forbidden}" while status is working-paper (remove R&R journal name or update status after approval)`,
        );
      }
    }
  }
}

for (const { file, fm } of parsedPubs) {
  for (const field of ['lineage', 'related']) {
    if (!Array.isArray(fm[field])) continue;
    for (const rel of fm[field]) {
      if (!pubIds.has(rel.id)) {
        errors.push(`src/content/publications/${file}: ${field}.id "${rel.id}" does not match any publication file`);
      }
    }
  }
}

// 3. Validate site.yaml and cv.yaml required keys via lightweight sanity schema
const siteData = yaml.load(fs.readFileSync(path.join(DATA_DIR, 'site.yaml'), 'utf-8'));
const siteCheck = z.object({ name: z.string().min(1), headline: z.string().min(1), bio: z.string().min(1) }).safeParse(siteData);
if (!siteCheck.success) {
  errors.push(`src/data/site.yaml: ${siteCheck.error.issues.map((i) => i.message).join('; ')}`);
}

if (errors.length > 0) {
  console.error('Content validation failed:\n' + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}

console.log(`Content validation passed: ${parsedPubs.length} publications, ${pillarIds.size} pillars, 0 em dashes.`);
