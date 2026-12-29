import type { PublicationData } from './schemas';

export interface PublicationRecord extends PublicationData {
  id: string;
  body: string;
}

export interface ResearchFilters {
  pillar?: string;
  status?: string;
  leadOnly?: boolean;
  query?: string;
}

export interface RelatedWorkItem {
  id: string;
  title: string;
  shortTitle: string;
  status: PublicationData['status'];
  reason: string;
  direction: 'outgoing' | 'incoming';
}

export interface PolicyFeedItem {
  kind: string;
  kindLabel: string;
  title: string;
  outlet: string;
  date: string;
  url?: string;
  parentId: string;
  parentTitle: string;
  isStandaloneReport: boolean;
}

export const STATUS_LABELS: Record<PublicationData['status'], string> = {
  published: 'Published',
  forthcoming: 'Forthcoming',
  'working-paper': 'Working paper',
  'in-progress': 'In progress',
  'policy-report': 'Policy report',
};

export const ROLE_LABELS: Record<PublicationData['role'], string> = {
  sole: 'Sole author',
  first: 'First author',
  'lead-coauthor': 'Co-lead author',
  coauthor: 'Coauthor',
  consortium: 'Consortium',
};

export const COMPANION_LABELS: Record<string, string> = {
  'policy-brief': 'Policy brief',
  analysis: 'Policy analysis',
  'working-paper': 'Policy working paper',
  'data-explorer': 'Interactive data explorer',
  'research-briefing': 'Research briefing',
  press: 'Media coverage',
  webinar: 'Policy webinar',
  'policy-report': 'Academic policy report',
};

const STATUS_RANK: Record<PublicationData['status'], number> = {
  forthcoming: 0,
  published: 1,
  'working-paper': 2,
  'in-progress': 3,
  'policy-report': 4,
};

const ROLE_RANK: Record<PublicationData['role'], number> = {
  sole: 0,
  first: 1,
  'lead-coauthor': 2,
  coauthor: 3,
  consortium: 4,
};

export function isLeadRole(role: PublicationData['role']): boolean {
  return role === 'sole' || role === 'first';
}

export function sortPublications(publications: PublicationRecord[]): PublicationRecord[] {
  return [...publications].sort((a, b) => {
    const statusDiff = STATUS_RANK[a.status] - STATUS_RANK[b.status];
    if (statusDiff !== 0) return statusDiff;
    const yearDiff = (b.year ?? 0) - (a.year ?? 0);
    if (yearDiff !== 0) return yearDiff;
    const roleDiff = ROLE_RANK[a.role] - ROLE_RANK[b.role];
    if (roleDiff !== 0) return roleDiff;
    return a.title.localeCompare(b.title);
  });
}

export function buildSearchBlob(pub: PublicationRecord): string {
  const companionText = pub.companions
    .map((c) => `${c.title} ${c.outlet} ${c.kind}`)
    .join(' ');
  return [
    pub.title,
    pub.shortTitle,
    pub.authors.join(' '),
    pub.authorNote ?? '',
    pub.venue ?? '',
    pub.models.join(' '),
    pub.pillars.join(' '),
    pub.takeaway,
    companionText,
  ]
    .join(' ')
    .toLowerCase();
}

export function filterPublications(
  publications: PublicationRecord[],
  filters: ResearchFilters,
): PublicationRecord[] {
  const q = (filters.query ?? '').trim().toLowerCase();
  return publications.filter((pub) => {
    if (filters.pillar && !pub.pillars.includes(filters.pillar)) {
      return false;
    }
    if (filters.status && pub.status !== filters.status) {
      return false;
    }
    if (filters.leadOnly && !isLeadRole(pub.role)) {
      return false;
    }
    if (q) {
      const haystack = buildSearchBlob(pub);
      const terms = q.split(/\s+/).filter(Boolean);
      if (!terms.every((term) => haystack.includes(term))) {
        return false;
      }
    }
    return true;
  });
}

export function filtersToSearchParams(filters: ResearchFilters): string {
  const params = new URLSearchParams();
  if (filters.pillar) params.set('pillar', filters.pillar);
  if (filters.status) params.set('status', filters.status);
  if (filters.leadOnly) params.set('lead', '1');
  if (filters.query && filters.query.trim()) params.set('q', filters.query.trim());
  const str = params.toString();
  return str ? `?${str}` : '';
}

export function parseFiltersFromSearchParams(search: string): ResearchFilters {
  const params = new URLSearchParams(search);
  const filters: ResearchFilters = {};
  const pillar = params.get('pillar')?.trim();
  const status = params.get('status')?.trim();
  const lead = params.get('lead');
  const query = params.get('q')?.trim();
  if (pillar) filters.pillar = pillar;
  if (status) filters.status = status;
  if (lead === '1' || lead === 'true') filters.leadOnly = true;
  if (query) filters.query = query;
  return filters;
}

export function getRelatedRecords(
  publications: PublicationRecord[],
  targetId: string,
): RelatedWorkItem[] {
  const byId = new Map(publications.map((p) => [p.id, p]));
  const current = byId.get(targetId);
  if (!current) return [];

  const seen = new Set<string>();
  const items: RelatedWorkItem[] = [];

  for (const lin of current.lineage) {
    const other = byId.get(lin.id);
    if (!other || seen.has(other.id)) continue;
    seen.add(other.id);
    items.push({
      id: other.id,
      title: other.title,
      shortTitle: other.shortTitle,
      status: other.status,
      reason: lin.reason,
      direction: 'outgoing',
    });
  }

  for (const candidate of publications) {
    if (candidate.id === targetId || seen.has(candidate.id)) continue;
    const match = candidate.lineage.find((lin) => lin.id === targetId);
    if (match) {
      seen.add(candidate.id);
      items.push({
        id: candidate.id,
        title: candidate.title,
        shortTitle: candidate.shortTitle,
        status: candidate.status,
        reason: match.reason,
        direction: 'incoming',
      });
    }
  }

  for (const rel of current.related) {
    const other = byId.get(rel.id);
    if (!other || seen.has(other.id)) continue;
    seen.add(other.id);
    items.push({
      id: other.id,
      title: other.title,
      shortTitle: other.shortTitle,
      status: other.status,
      reason: rel.reason,
      direction: 'outgoing',
    });
  }

  for (const candidate of publications) {
    if (candidate.id === targetId || seen.has(candidate.id)) continue;
    const match = candidate.related.find((rel) => rel.id === targetId);
    if (match) {
      seen.add(candidate.id);
      items.push({
        id: candidate.id,
        title: candidate.title,
        shortTitle: candidate.shortTitle,
        status: candidate.status,
        reason: match.reason,
        direction: 'incoming',
      });
    }
  }

  return items;
}

export function extractPolicyItems(publications: PublicationRecord[]): PolicyFeedItem[] {
  const items: PolicyFeedItem[] = [];
  for (const pub of publications) {
    if (pub.status === 'policy-report') {
      items.push({
        kind: 'policy-report',
        kindLabel: COMPANION_LABELS['policy-report'],
        title: pub.title,
        outlet: pub.venue ?? 'Policy report',
        date: pub.year ? String(pub.year) : '',
        url: pub.links.doi ?? pub.links.pdf,
        parentId: pub.id,
        parentTitle: pub.shortTitle,
        isStandaloneReport: true,
      });
    }
    for (const comp of pub.companions) {
      items.push({
        kind: comp.kind,
        kindLabel: COMPANION_LABELS[comp.kind] ?? comp.kind,
        title: comp.title,
        outlet: comp.outlet,
        date: comp.date,
        url: comp.url,
        parentId: pub.id,
        parentTitle: pub.shortTitle,
        isStandaloneReport: false,
      });
    }
  }
  return items;
}
