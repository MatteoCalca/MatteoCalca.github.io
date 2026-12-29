import fs from 'node:fs';
import path from 'node:path';
import * as yaml from 'js-yaml';
import { describe, expect, it } from 'vitest';
import { generateBibtex } from '../../src/lib/bibtex';
import { loadCvData, loadPillars, loadSiteConfig } from '../../src/lib/data';
import { buildResearchMapLayout, getOneHopNeighborhood } from '../../src/lib/map-layout';
import {
  extractPolicyItems,
  filterPublications,
  filtersToSearchParams,
  getRelatedRecords,
  parseFiltersFromSearchParams,
  type PublicationRecord,
} from '../../src/lib/research';
import { publicationSchema } from '../../src/lib/schemas';
import { withBase } from '../../src/lib/urls';

function loadAllPublicationsFromDisk(): PublicationRecord[] {
  const dir = path.resolve(process.cwd(), 'src/content/publications');
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((file) => {
      const raw = fs.readFileSync(path.join(dir, file), 'utf-8');
      const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
      if (!match) throw new Error(`Missing frontmatter in ${file}`);
      const parsed = publicationSchema.parse(yaml.load(match[1]));
      return {
        ...parsed,
        id: file.replace(/\.md$/, ''),
        body: match[2].trim(),
      };
    });
}

describe('Single-source content and data integrity', () => {
  it('loads valid site, pillars, CV, and all 14 publications', () => {
    const site = loadSiteConfig();
    const pillars = loadPillars();
    const cv = loadCvData();
    const pubs = loadAllPublicationsFromDisk();

    expect(site.name).toBe('Matteo Calcaterra');
    expect(pillars.map((p) => p.id)).toEqual([
      'climate-damages',
      'energy-transition',
      'public-debt',
      'inequality',
    ]);
    expect(cv.appointments.length).toBeGreaterThanOrEqual(3);
    expect(pubs).toHaveLength(14);
  });

  it('has valid pillar and related-paper references everywhere', () => {
    const pillars = new Set(loadPillars().map((p) => p.id));
    const pubs = loadAllPublicationsFromDisk();
    const ids = new Set(pubs.map((p) => p.id));

    for (const pub of pubs) {
      for (const p of pub.pillars) expect(pillars.has(p)).toBe(true);
      for (const rel of pub.related) expect(ids.has(rel.id)).toBe(true);
    }
  });
});

describe('Research filtering, URL sync, and lineage', () => {
  const pubs = loadAllPublicationsFromDisk();

  it('filters by pillar, status, lead authorship, and free-text query', () => {
    const debtPapers = filterPublications(pubs, { pillar: 'public-debt' });
    expect(debtPapers.map((p) => p.id)).toContain('sovereigns-on-thinning-ice');
    expect(debtPapers.map((p) => p.id)).toContain('climate-debt-trilemma');

    const leadOnly = filterPublications(pubs, { leadOnly: true });
    expect(leadOnly.every((p) => p.role === 'sole' || p.role === 'first')).toBe(true);
    expect(leadOnly.map((p) => p.id)).not.toContain('global-emissions-pathways-2025');

    const byCoauthor = filterPublications(pubs, { query: 'Zenios' });
    expect(byCoauthor.map((p) => p.id)).toEqual(
      expect.arrayContaining([
        'sovereigns-on-thinning-ice',
        'political-climate-sovereign-doom-loop',
        'climate-debt-trilemma',
      ]),
    );
  });

  it('roundtrips filter state cleanly through URL query parameters', () => {
    const original = {
      pillar: 'inequality',
      status: 'working-paper',
      leadOnly: true,
      query: 'carbon revenue',
    };
    const qs = filtersToSearchParams(original);
    expect(parseFiltersFromSearchParams(qs)).toEqual(original);
  });

  it('returns the three Thinning Ice spinoffs and JEEM -> Carbon Revenue link', () => {
    const thinRelated = getRelatedRecords(pubs, 'sovereigns-on-thinning-ice').map((r) => r.id);
    expect(thinRelated).toEqual(
      expect.arrayContaining([
        'political-climate-sovereign-doom-loop',
        'climate-debt-trilemma',
        'public-debt-energy-transition-all-countries',
      ]),
    );

    const recyclingRelated = getRelatedRecords(pubs, 'carbon-revenue-recycling').map((r) => r.id);
    expect(recyclingRelated).toContain('within-country-income-distributions');
  });

  it('derives policy items automatically from standalone reports and paper companions', () => {
    const policy = extractPolicyItems(pubs);
    expect(policy.some((item) => item.parentId === 'climate-risk-italy-report' && item.isStandaloneReport)).toBe(true);
    expect(policy.some((item) => item.outlet.includes('Bruegel'))).toBe(true);
    expect(policy.some((item) => item.kind === 'data-explorer')).toBe(true);
  });
});

describe('Open 2D research map layout and explicit lineage', () => {
  const pubs = loadAllPublicationsFromDisk();
  const pillars = loadPillars();
  const layout = buildResearchMapLayout(pubs, pillars);

  it('places all 14 nodes inside the SVG viewBox with zero hit/label box overlaps', () => {
    expect(layout.nodes).toHaveLength(14);
    for (const node of layout.nodes) {
      expect(node.hitX).toBeGreaterThanOrEqual(0);
      expect(node.hitY).toBeGreaterThanOrEqual(0);
      expect(node.hitX + node.hitW).toBeLessThanOrEqual(layout.width);
      expect(node.hitY + node.hitH).toBeLessThanOrEqual(layout.height);
    }

    for (let i = 0; i < layout.nodes.length; i += 1) {
      for (let j = i + 1; j < layout.nodes.length; j += 1) {
        const a = layout.nodes[i];
        const b = layout.nodes[j];
        const overlapsX = a.hitX < b.hitX + b.hitW && a.hitX + a.hitW > b.hitX;
        const overlapsY = a.hitY < b.hitY + b.hitH && a.hitY + a.hitH > b.hitY;
        expect(overlapsX && overlapsY, `Overlap between ${a.id} and ${b.id}`).toBe(false);
      }
    }
  });

  it('keeps the 5 confirmed directional lineage arrows distinct from loose related links', () => {
    const lineageEdges = layout.edges.filter((e) => e.kind === 'lineage');
    expect(lineageEdges).toHaveLength(5);
    expect(lineageEdges.map((e) => `${e.source}->${e.target}`)).toEqual(
      expect.arrayContaining([
        'sovereigns-on-thinning-ice->climate-debt-trilemma',
        'sovereigns-on-thinning-ice->political-climate-sovereign-doom-loop',
        'sovereigns-on-thinning-ice->public-debt-energy-transition-all-countries',
        'sovereigns-on-thinning-ice->climate-risk-italy-report',
        'within-country-income-distributions->carbon-revenue-recycling',
      ]),
    );
  });

  it('gives featured flagship papers larger radius than satellites and centers DICE across both columns', () => {
    const thin = layout.nodes.find((n) => n.id === 'sovereigns-on-thinning-ice')!;
    const doom = layout.nodes.find((n) => n.id === 'political-climate-sovereign-doom-loop')!;
    const dice = layout.nodes.find((n) => n.id === 'dice-time-saving-distortion')!;
    expect(thin.radius).toBeGreaterThan(doom.radius);
    expect(dice.hitX).toBeLessThan(layout.axisLines.verticalX);
    expect(dice.hitX + dice.hitW).toBeGreaterThan(layout.axisLines.verticalX);
  });

  it('computes accurate 1-hop neighborhoods', () => {
    const hood = getOneHopNeighborhood(layout.edges, 'sovereigns-on-thinning-ice');
    expect(hood.nodes.has('sovereigns-on-thinning-ice')).toBe(true);
    expect(hood.nodes.has('climate-debt-trilemma')).toBe(true);
    expect(hood.nodes.has('political-climate-sovereign-doom-loop')).toBe(true);
    expect(hood.nodes.has('public-debt-energy-transition-all-countries')).toBe(true);
    expect(hood.nodes.has('global-emissions-pathways-2025')).toBe(false);
  });
});

describe('BibTeX generation and base-aware URLs', () => {
  const pubs = loadAllPublicationsFromDisk();

  it('generates valid BibTeX for published, sole-authored, and consortium records', () => {
    const nature = pubs.find((p) => p.id === 'cost-of-capital-energy-transition')!;
    const bibNature = generateBibtex(nature);
    expect(bibNature).toContain('@article{calcaterra2024cost,');
    expect(bibNature).toContain('journal = {Nature Energy}');
    expect(bibNature).toContain('doi = {10.1038/s41560-024-01606-7}');

    const consortium = pubs.find((p) => p.id === 'global-emissions-pathways-2025')!;
    const bibConsortium = generateBibtex(consortium);
    expect(bibConsortium).toContain('and others');

    const sole = pubs.find((p) => p.id === 'carbon-revenue-recycling')!;
    const bibSole = generateBibtex(sole);
    expect(bibSole).toContain('@unpublished{calcaterra_carbon_recycling,');
  });

  it('handles root and subpath URLs cleanly', () => {
    expect(withBase('/research/', '/')).toBe('/research/');
    expect(withBase('/research/', '/preview/')).toBe('/preview/research/');
    expect(withBase('https://doi.org/10.1038/x', '/preview/')).toBe('https://doi.org/10.1038/x');
    expect(withBase('mailto:a@b.it', '/preview/')).toBe('mailto:a@b.it');
  });
});
