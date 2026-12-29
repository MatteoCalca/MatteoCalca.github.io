import { isLeadRole, sortPublications, type PublicationRecord } from './research';
import type { Pillar } from './schemas';

export type MapZoneId =
  | 'damages-debt'
  | 'transition-debt'
  | 'damages-inequality'
  | 'transition-inequality'
  | 'damages-only'
  | 'transition-only'
  | 'bill-bridge';

export type LabelPlacement = 'above' | 'right';

export interface MapNode {
  id: string;
  shortTitle: string;
  subtitle: string;
  zoneId: MapZoneId;
  cx: number;
  cy: number;
  radius: number;
  labelPlacement: LabelPlacement;
  labelX: number;
  labelY: number;
  hitX: number;
  hitY: number;
  hitW: number;
  hitH: number;
  pillars: string[];
  status: PublicationRecord['status'];
  role: PublicationRecord['role'];
  isLead: boolean;
  isFeatured: boolean;
  mapTag?: PublicationRecord['mapTag'];
}

export interface MapEdge {
  id: string;
  source: string;
  target: string;
  reason: string;
  kind: 'lineage' | 'related';
  path: string;
}

export interface MapAxisHeader {
  id: string;
  title: string;
  caption: string;
  group: 'bill' | 'payer' | 'other';
  x: number;
  y: number;
  filterable: boolean;
}

export interface ResearchMapLayout {
  width: number;
  height: number;
  axisLines: {
    verticalX: number;
    verticalY1: number;
    verticalY2: number;
  };
  colHeaders: MapAxisHeader[];
  rowHeaders: MapAxisHeader[];
  nodes: MapNode[];
  edges: MapEdge[];
}

const VIEW_WIDTH = 1200;
const BASE_HEIGHT = 720;
const VERTICAL_DIVIDER_X = 600;

interface SlotSpec {
  cx: number;
  cy: number;
  labelPlacement: LabelPlacement;
}

// Organic hub-and-satellite coordinates (editable during Phase 3 Figma optical tuning).
// No horizontal grid lines, no rigid x-columns, and DICE straddles the center between both cost sides.
export const CURATED_SLOTS: Record<string, SlotSpec> = {
  // Public Debt region (hub + radial fan of spinoffs)
  'sovereigns-on-thinning-ice': { cx: 240, cy: 174, labelPlacement: 'above' },
  'climate-debt-trilemma': { cx: 452, cy: 212, labelPlacement: 'right' },
  'political-climate-sovereign-doom-loop': { cx: 392, cy: 270, labelPlacement: 'right' },
  'climate-risk-italy-report': { cx: 296, cy: 330, labelPlacement: 'right' },
  'public-debt-energy-transition-all-countries': { cx: 724, cy: 162, labelPlacement: 'right' },

  // Inequality region (staggered pairs with clean cross-center corridor)
  'within-country-income-distributions': { cx: 284, cy: 444, labelPlacement: 'above' },
  'loss-and-damage-funding-needs': { cx: 406, cy: 504, labelPlacement: 'right' },
  'carbon-revenue-recycling': { cx: 696, cy: 422, labelPlacement: 'right' },
  'cost-of-capital-energy-transition': { cx: 784, cy: 492, labelPlacement: 'right' },

  // Methods & Pathways region (DICE centered across both columns; transition satellites staggered)
  'dice-time-saving-distortion': { cx: 540, cy: 586, labelPlacement: 'right' },
  'fossil-tariffs-green-industrial-policy': { cx: 824, cy: 570, labelPlacement: 'right' },
  'transition-pathways-green-economy': { cx: 944, cy: 628, labelPlacement: 'right' },
  'cmip7-high-to-low-marker': { cx: 624, cy: 644, labelPlacement: 'right' },
  'global-emissions-pathways-2025': { cx: 896, cy: 688, labelPlacement: 'right' },
};

export function classifyZone(pillars: string[]): MapZoneId {
  const hasDamages = pillars.includes('climate-damages');
  const hasTransition = pillars.includes('energy-transition');
  const hasDebt = pillars.includes('public-debt');
  const hasInequality = pillars.includes('inequality');

  if (hasDebt && hasDamages) return 'damages-debt';
  if (hasDebt && hasTransition) return 'transition-debt';
  if (hasInequality && hasDamages) return 'damages-inequality';
  if (hasInequality && hasTransition) return 'transition-inequality';
  if (hasDamages && hasTransition) return 'bill-bridge';
  if (hasDamages) return 'damages-only';
  return 'transition-only';
}

function compactSubtitle(pub: PublicationRecord): string {
  if (pub.mapTag === 'method') return 'Sole author · Method';
  if (pub.mapTag === 'consortium') return '222 authors · Consortium';
  if (pub.mapTag === 'scenario') return 'Working paper · Scenario';
  if (pub.status === 'forthcoming') return `${pub.venue ?? 'Forthcoming'} (forth.)`;
  if (pub.status === 'published') {
    const shortVenue = (pub.venue ?? '').split(',')[0].trim();
    const compactVenue =
      shortVenue === 'Journal of Environmental Economics and Management'
        ? 'JEEM'
        : shortVenue === 'Nature Reviews Earth & Environment'
          ? 'Nat. Rev. Earth Environ.'
          : shortVenue === 'Communications Earth & Environment'
            ? 'Comm. Earth Environ.'
            : shortVenue;
    return pub.year ? `${compactVenue} (${pub.year})` : compactVenue;
  }
  if (pub.status === 'policy-report') return `Deloitte Report (${pub.year ?? ''})`;
  if (pub.role === 'sole') return 'Sole author · Working paper';
  if (pub.status === 'in-progress') return 'In progress';
  return 'Working paper';
}

function nodeRadius(pub: PublicationRecord): number {
  if (pub.featured) return 9;
  return 5;
}

function makeNode(pub: PublicationRecord, zoneId: MapZoneId, slot: SlotSpec): MapNode {
  const radius = nodeRadius(pub);
  const charW = pub.featured ? 8.2 : 7.6;
  const labelW = Math.min(238, Math.max(144, Math.round(pub.shortTitle.length * charW + 16)));
  const labelX = slot.labelPlacement === 'above' ? slot.cx - 10 : slot.cx + radius + 12;
  const labelY = slot.labelPlacement === 'above' ? slot.cy - radius - 26 : slot.cy + (pub.featured ? -1 : 4);

  const hitX =
    slot.labelPlacement === 'above'
      ? Math.max(180, slot.cx - 18)
      : slot.cx - radius - 10;
  const hitY =
    slot.labelPlacement === 'above' ? slot.cy - radius - 42 : slot.cy - 20;
  const hitW =
    slot.labelPlacement === 'above'
      ? Math.max(labelW + 12, 188)
      : radius * 2 + 18 + labelW;
  const hitH = slot.labelPlacement === 'above' ? 56 : 42;

  return {
    id: pub.id,
    shortTitle: pub.shortTitle,
    subtitle: compactSubtitle(pub),
    zoneId,
    cx: slot.cx,
    cy: slot.cy,
    radius,
    labelPlacement: slot.labelPlacement,
    labelX,
    labelY,
    hitX,
    hitY,
    hitW: Math.min(hitW, VIEW_WIDTH - hitX - 8),
    hitH,
    pillars: pub.pillars,
    status: pub.status,
    role: pub.role,
    isLead: isLeadRole(pub.role),
    isFeatured: pub.featured,
    mapTag: pub.mapTag,
  };
}

function fallbackSlotForZone(zoneId: MapZoneId, index: number): SlotSpec {
  const offset = index * 54;
  switch (zoneId) {
    case 'damages-debt':
      return { cx: 430 + (index % 2) * 32, cy: 140 + offset, labelPlacement: 'right' };
    case 'transition-debt':
      return { cx: 740 + (index % 2) * 36, cy: 224 + offset, labelPlacement: 'right' };
    case 'damages-inequality':
      return { cx: 360 + (index % 2) * 30, cy: 386 + offset, labelPlacement: 'right' };
    case 'transition-inequality':
      return { cx: 720 + (index % 2) * 36, cy: 366 + offset, labelPlacement: 'right' };
    case 'bill-bridge':
    case 'damages-only':
      return { cx: 480 + (index % 2) * 28, cy: 640 + offset, labelPlacement: 'right' };
    case 'transition-only':
    default:
      return { cx: 760 + (index % 2) * 40, cy: 736 + offset, labelPlacement: 'right' };
  }
}

function trimBezierToDots(a: MapNode, b: MapNode, ctrlX: number, ctrlY: number): string {
  const startPad = a.radius + 5;
  const endPad = b.radius + 8;

  const sdx = ctrlX - a.cx;
  const sdy = ctrlY - a.cy;
  const sLen = Math.hypot(sdx, sdy) || 1;
  const sx = a.cx + (sdx / sLen) * startPad;
  const sy = a.cy + (sdy / sLen) * startPad;

  const edx = b.cx - ctrlX;
  const edy = b.cy - ctrlY;
  const eLen = Math.hypot(edx, edy) || 1;
  const ex = b.cx - (edx / eLen) * endPad;
  const ey = b.cy - (edy / eLen) * endPad;

  return `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
}

function buildEdgePath(src: MapNode, dst: MapNode): string {
  const dx = dst.cx - src.cx;
  const dy = dst.cy - src.cy;

  // Cross-column lineage (e.g. Thinning Ice -> Debt of Energy Transition, Within-Country -> Carbon Recycling):
  // gentle upward arch above the midpoint of both dots so it stays clear of satellites below.
  if (Math.abs(dy) < 44 && Math.abs(dx) > 250) {
    const mx = (src.cx + dst.cx) / 2;
    const my = (src.cy + dst.cy) / 2 - 20;
    return trimBezierToDots(src, dst, mx, my);
  }

  // Radial fan from a hub down-right to local satellites (e.g. Thinning Ice -> Trilemma, Doom Loop, Italy):
  // bow smoothly along the open left-hand corridor without crossing other fan lines.
  if (dx > 30 && dy > 20) {
    const ctrlX = src.cx + dx * 0.22;
    const ctrlY = dst.cy - Math.min(20, dy * 0.14);
    return trimBezierToDots(src, dst, ctrlX, ctrlY);
  }

  const dist = Math.hypot(dx, dy) || 1;
  const bend = Math.min(44, Math.max(20, dist * 0.14));
  const mx = (src.cx + dst.cx) / 2 + (-dy / dist) * bend;
  const my = (src.cy + dst.cy) / 2 + (dx / dist) * bend;
  return trimBezierToDots(src, dst, mx, my);
}

export function buildResearchMapLayout(
  publications: PublicationRecord[],
  pillars: Pillar[],
): ResearchMapLayout {
  const pillarById = new Map(pillars.map((p) => [p.id, p]));
  const damages = pillarById.get('climate-damages');
  const transition = pillarById.get('energy-transition');
  const debt = pillarById.get('public-debt');
  const inequality = pillarById.get('inequality');

  const fallbackCounters = new Map<MapZoneId, number>();
  const nodes: MapNode[] = [];

  for (const pub of sortPublications(publications)) {
    const zoneId = classifyZone(pub.pillars);
    const curated = CURATED_SLOTS[pub.id];
    let slot: SlotSpec;
    if (curated) {
      slot = curated;
    } else {
      const idx = fallbackCounters.get(zoneId) ?? 0;
      fallbackCounters.set(zoneId, idx + 1);
      slot = fallbackSlotForZone(zoneId, idx);
    }
    nodes.push(makeNode(pub, zoneId, slot));
  }

  const maxBottom = Math.max(BASE_HEIGHT, ...nodes.map((n) => n.hitY + n.hitH + 20));

  const colHeaders: MapAxisHeader[] = [
    {
      id: 'climate-damages',
      title: damages?.title ?? 'Climate Damages',
      caption: damages?.axisCaption ?? 'Climate shapes who pays',
      group: 'bill',
      x: 204,
      y: 26,
      filterable: true,
    },
    {
      id: 'energy-transition',
      title: transition?.title ?? 'Energy Transition',
      caption: transition?.axisCaption ?? 'Who pays shapes climate',
      group: 'bill',
      x: 684,
      y: 26,
      filterable: true,
    },
  ];

  const rowHeaders: MapAxisHeader[] = [
    {
      id: 'public-debt',
      title: debt?.title ?? 'Public Debt',
      caption: debt?.axisCaption ?? 'Government budgets',
      group: 'payer',
      x: 12,
      y: 162,
      filterable: true,
    },
    {
      id: 'inequality',
      title: inequality?.title ?? 'Inequality',
      caption: inequality?.axisCaption ?? 'Rich and poor',
      group: 'payer',
      x: 12,
      y: 432,
      filterable: true,
    },
    {
      id: 'foundations',
      title: 'Methods & Pathways',
      caption: 'Models and scenarios',
      group: 'other',
      x: 12,
      y: 590,
      filterable: false,
    },
  ];

  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const edges: MapEdge[] = [];
  const lineagePairs = new Set<string>();

  for (const pub of publications) {
    const src = nodeById.get(pub.id);
    if (!src) continue;
    for (const lin of pub.lineage) {
      const dst = nodeById.get(lin.id);
      if (!dst) continue;
      const pairKey = [src.id, dst.id].sort().join('::');
      lineagePairs.add(pairKey);
      edges.push({
        id: `lin__${src.id}__${dst.id}`,
        source: src.id,
        target: dst.id,
        reason: lin.reason,
        kind: 'lineage',
        path: buildEdgePath(src, dst),
      });
    }
  }

  const seenRelated = new Set<string>(lineagePairs);
  for (const pub of publications) {
    const src = nodeById.get(pub.id);
    if (!src) continue;
    for (const rel of pub.related) {
      const dst = nodeById.get(rel.id);
      if (!dst) continue;
      const pairKey = [src.id, dst.id].sort().join('::');
      if (seenRelated.has(pairKey)) continue;
      seenRelated.add(pairKey);
      edges.push({
        id: `rel__${src.id}__${dst.id}`,
        source: src.id,
        target: dst.id,
        reason: rel.reason,
        kind: 'related',
        path: buildEdgePath(src, dst),
      });
    }
  }

  return {
    width: VIEW_WIDTH,
    height: maxBottom,
    axisLines: {
      verticalX: VERTICAL_DIVIDER_X,
      verticalY1: 18,
      verticalY2: 534,
    },
    colHeaders,
    rowHeaders,
    nodes,
    edges,
  };
}

export function getOneHopNeighborhood(
  edges: MapEdge[],
  nodeId: string,
): { nodes: Set<string>; edgeIds: Set<string> } {
  const nodes = new Set<string>([nodeId]);
  const edgeIds = new Set<string>();
  for (const edge of edges) {
    if (edge.source === nodeId || edge.target === nodeId) {
      nodes.add(edge.source);
      nodes.add(edge.target);
      edgeIds.add(edge.id);
    }
  }
  return { nodes, edgeIds };
}
