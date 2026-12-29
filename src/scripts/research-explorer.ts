import {
  filtersToSearchParams,
  parseFiltersFromSearchParams,
  type ResearchFilters,
} from '../lib/research';

interface ClientCompanion {
  kind: string;
  title: string;
  outlet: string;
  date: string;
  url?: string;
}

interface ClientRelated {
  id: string;
  shortTitle: string;
  title: string;
  reason: string;
  url: string;
}

interface ClientPublication {
  id: string;
  title: string;
  shortTitle: string;
  authors: string[];
  authorNote: string;
  role: string;
  isLead: boolean;
  status: string;
  year: number | null;
  venue: string;
  pillars: string[];
  models: string[];
  mapTag: string;
  takeaway: string;
  links: {
    doi?: string;
    ssrn?: string;
    pdf?: string;
    code?: string;
    explorer?: string;
    brief?: string;
  };
  companions: ClientCompanion[];
  url: string;
  related: ClientRelated[];
}

interface MapPayload {
  baseUrl: string;
  defaultSelectedId: string;
  pillars: Record<string, string>;
  statusLabels: Record<string, string>;
  roleLabels: Record<string, string>;
  companionLabels: Record<string, string>;
  edges: Array<{ id: string; source: string; target: string; reason: string; kind: 'lineage' | 'related' }>;
  publications: Record<string, ClientPublication>;
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatShortAuthors(authors: string[], authorNote: string): string {
  if (authors.length <= 5) {
    return authorNote ? `${authors.join(', ')} (${authorNote})` : authors.join(', ');
  }
  const head = authors.slice(0, 4).join(', ');
  const suffix = authorNote || `${authors.length} authors`;
  return `${head} et al. (${suffix})`;
}

export function initResearchExplorers(): void {
  const roots = document.querySelectorAll<HTMLElement>('[data-research-map-root]');

  roots.forEach((mapRoot) => {
    if (mapRoot.dataset.initialized === '1') return;
    mapRoot.dataset.initialized = '1';

    const dataScript = mapRoot.querySelector<HTMLScriptElement>('[data-research-map-data]');
    if (!dataScript?.textContent) return;

    const payload = JSON.parse(dataScript.textContent) as MapPayload;
    const explorerScope = mapRoot.closest<HTMLElement>('[data-research-explorer-scope]') ?? mapRoot;
    const syncUrl = explorerScope.dataset.syncUrl === '1';

    const nodes = Array.from(mapRoot.querySelectorAll<SVGGElement>('[data-node-id]'));
    const edges = Array.from(mapRoot.querySelectorAll<SVGPathElement>('[data-edge-id]'));
    const headers = Array.from(mapRoot.querySelectorAll<SVGGElement>('[data-map-pillar-header]'));
    const detailPanel = mapRoot.querySelector<HTMLElement>('[data-map-detail]');
    const exploreLink = document.querySelector<HTMLAnchorElement>('[data-map-explore-link]');
    const mobileToggle = mapRoot.querySelector<HTMLButtonElement>('[data-mobile-map-toggle]');

    const filterPills = Array.from(
      explorerScope.querySelectorAll<HTMLButtonElement>('[data-filter-pillar]'),
    );
    const searchInput = explorerScope.querySelector<HTMLInputElement>('[data-filter-search]');
    const statusSelect = explorerScope.querySelector<HTMLSelectElement>('[data-filter-status]');
    const leadCheckbox = explorerScope.querySelector<HTMLInputElement>('[data-filter-lead]');
    const resetButton = explorerScope.querySelector<HTMLButtonElement>('[data-filter-reset]');
    const countBanner = explorerScope.querySelector<HTMLElement>('[data-testid="results-count"]');
    const emptyBanner = explorerScope.querySelector<HTMLElement>('[data-testid="empty-results"]');
    const paperCards = Array.from(explorerScope.querySelectorAll<HTMLElement>('[data-paper-id]'));

    const state: { filters: ResearchFilters; selectedId: string; userFocusedNode: boolean } = {
      filters: syncUrl ? parseFiltersFromSearchParams(window.location.search) : {},
      selectedId: payload.defaultSelectedId,
      userFocusedNode: false,
    };

    function matchesFilters(pub: ClientPublication, filters: ResearchFilters): boolean {
      if (filters.pillar && !pub.pillars.includes(filters.pillar)) return false;
      if (filters.status && pub.status !== filters.status) return false;
      if (filters.leadOnly && !pub.isLead) return false;
      if (filters.query) {
        const terms = filters.query.toLowerCase().split(/\s+/).filter(Boolean);
        const blob = [
          pub.title,
          pub.shortTitle,
          pub.authors.join(' '),
          pub.authorNote,
          pub.venue,
          pub.models.join(' '),
          pub.pillars.join(' '),
          pub.takeaway,
          pub.companions.map((c) => `${c.title} ${c.outlet}`).join(' '),
        ]
          .join(' ')
          .toLowerCase();
        if (!terms.every((t) => blob.includes(t))) return false;
      }
      return true;
    }

    function renderDetail(id: string, expanded: boolean): void {
      if (!detailPanel) return;
      const pub = payload.publications[id];
      if (!pub) return;

      const statusLabel = payload.statusLabels[pub.status] ?? pub.status;
      const roleLabel = payload.roleLabels[pub.role] ?? pub.role;
      const metaLine = [
        formatShortAuthors(pub.authors, pub.authorNote),
        pub.venue || statusLabel,
        pub.isLead ? roleLabel : '',
        ...pub.pillars.map((pid) => payload.pillars[pid] ?? pid),
      ]
        .filter(Boolean)
        .join(' · ');

      const actionLinks: string[] = [
        `<a href="${escapeHtml(pub.url)}" data-testid="detail-open-paper">Full page &amp; BibTeX</a>`,
      ];
      if (pub.links.doi) {
        actionLinks.push(
          `<a href="${escapeHtml(pub.links.doi)}" target="_blank" rel="noopener noreferrer">DOI</a>`,
        );
      }
      if (pub.links.ssrn) {
        actionLinks.push(
          `<a href="${escapeHtml(pub.links.ssrn)}" target="_blank" rel="noopener noreferrer">SSRN</a>`,
        );
      }
      if (pub.links.explorer) {
        actionLinks.push(
          `<a href="${escapeHtml(pub.links.explorer)}" target="_blank" rel="noopener noreferrer">Data Explorer</a>`,
        );
      }
      if (pub.links.brief) {
        actionLinks.push(
          `<a href="${escapeHtml(pub.links.brief)}" target="_blank" rel="noopener noreferrer">Policy Brief</a>`,
        );
      }

      if (!expanded) {
        detailPanel.innerHTML = `
          <div class="detail-rest">
            <h3 class="detail-title"><a href="${escapeHtml(pub.url)}">${escapeHtml(pub.title)}</a></h3>
            <p class="meta-line">${escapeHtml(metaLine)}</p>
            <p class="detail-takeaway">${escapeHtml(pub.takeaway)}</p>
            <div class="inline-links detail-actions">
              ${actionLinks.join('')}
              <span class="subtle">Click a paper above to inspect its connected work.</span>
            </div>
          </div>
        `;
        return;
      }

      const relatedHtml =
        pub.related.length > 0
          ? `<div class="detail-group">
              <span class="eyebrow">Connected Research</span>
              <ul class="detail-list small">
                ${pub.related
                  .map(
                    (rel) =>
                      `<li><button type="button" class="related-jump-btn" data-jump-node="${escapeHtml(
                        rel.id,
                      )}">${escapeHtml(rel.shortTitle)}</button> <span class="muted">(${escapeHtml(
                        rel.reason,
                      )})</span></li>`,
                  )
                  .join('')}
              </ul>
            </div>`
          : '';

      const companionsHtml =
        pub.companions.length > 0
          ? `<div class="detail-group">
              <span class="eyebrow">Policy &amp; Media</span>
              <ul class="detail-list small">
                ${pub.companions
                  .map((c) => {
                    const label = payload.companionLabels[c.kind] ?? c.kind;
                    const text = `${c.outlet} (${c.date})`;
                    const inner = c.url
                      ? `<a href="${escapeHtml(c.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(text)}</a>`
                      : escapeHtml(text);
                    return `<li>${inner} <span class="subtle">· ${escapeHtml(label)}</span></li>`;
                  })
                  .join('')}
              </ul>
            </div>`
          : '';

      detailPanel.innerHTML = `
        <div class="detail-grid">
          <div class="detail-primary">
            <h3 class="detail-title"><a href="${escapeHtml(pub.url)}">${escapeHtml(pub.title)}</a></h3>
            <p class="meta-line">${escapeHtml(metaLine)}</p>
            <p class="detail-takeaway">${escapeHtml(pub.takeaway)}</p>
            <div class="inline-links detail-actions">${actionLinks.join('')}</div>
          </div>
          <div class="detail-secondary">
            ${relatedHtml}
            ${companionsHtml}
          </div>
        </div>
      `;

      detailPanel.querySelectorAll<HTMLButtonElement>('[data-jump-node]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const nextId = btn.dataset.jumpNode;
          if (!nextId) return;
          const targetPub = payload.publications[nextId];
          if (targetPub && !matchesFilters(targetPub, state.filters)) {
            state.filters = {};
            syncControlsFromState();
          }
          state.selectedId = nextId;
          state.userFocusedNode = true;
          applyAll();
          const targetNode = nodes.find((n) => n.dataset.nodeId === nextId);
          targetNode?.focus();
        });
      });
    }

    function syncControlsFromState(): void {
      filterPills.forEach((pill) => {
        const val = pill.dataset.filterPillar ?? '';
        const pressed = (state.filters.pillar ?? '') === val;
        pill.setAttribute('aria-pressed', pressed ? 'true' : 'false');
      });
      if (searchInput) searchInput.value = state.filters.query ?? '';
      if (statusSelect) statusSelect.value = state.filters.status ?? '';
      if (leadCheckbox) leadCheckbox.checked = Boolean(state.filters.leadOnly);
    }

    function applyAll(): void {
      const allPubs = Object.values(payload.publications);
      const matchingIds = new Set(
        allPubs.filter((pub) => matchesFilters(pub, state.filters)).map((pub) => pub.id),
      );

      if (matchingIds.size > 0 && !matchingIds.has(state.selectedId)) {
        state.selectedId = [...matchingIds][0];
      }

      const neighborNodes = new Set<string>([state.selectedId]);
      const activeEdges = new Set<string>();
      for (const e of payload.edges) {
        if (e.source === state.selectedId || e.target === state.selectedId) {
          neighborNodes.add(e.source);
          neighborNodes.add(e.target);
          activeEdges.add(e.id);
        }
      }

      const hasFilter = Boolean(
        state.filters.pillar ||
          state.filters.status ||
          state.filters.leadOnly ||
          state.filters.query,
      );

      nodes.forEach((nodeEl) => {
        const id = nodeEl.dataset.nodeId ?? '';
        const isSelected = state.userFocusedNode && id === state.selectedId;
        const isMatch = matchingIds.has(id);
        const isNeighbor = neighborNodes.has(id);

        nodeEl.classList.toggle('is-selected', isSelected);
        nodeEl.setAttribute('aria-pressed', isSelected ? 'true' : 'false');

        const dimmed = hasFilter ? !isMatch : state.userFocusedNode ? !isNeighbor : false;
        nodeEl.classList.toggle('is-dimmed', dimmed);
      });

      edges.forEach((edgeEl) => {
        const id = edgeEl.dataset.edgeId ?? '';
        const kind = edgeEl.dataset.edgeKind ?? 'lineage';
        const src = edgeEl.dataset.source ?? '';
        const dst = edgeEl.dataset.target ?? '';
        const bothMatch = matchingIds.has(src) && matchingIds.has(dst);
        const touchesSelected = activeEdges.has(id);

        if (hasFilter) {
          edgeEl.classList.toggle('is-highlighted', kind === 'lineage' && bothMatch && touchesSelected);
          edgeEl.classList.toggle('is-dimmed', !bothMatch);
        } else if (state.userFocusedNode) {
          edgeEl.classList.toggle('is-highlighted', touchesSelected);
          edgeEl.classList.toggle('is-dimmed', !touchesSelected);
        } else {
          // At rest: all 5 lineage arrows stay cleanly visible in medium gray; loose related lines stay hidden.
          edgeEl.classList.remove('is-highlighted');
          edgeEl.classList.remove('is-dimmed');
        }
      });

      headers.forEach((hdr) => {
        const pid = hdr.dataset.mapPillarHeader ?? '';
        hdr.classList.toggle('is-active-filter', state.filters.pillar === pid);
      });

      let visibleCards = 0;
      paperCards.forEach((card) => {
        const id = card.dataset.paperId ?? '';
        const visible = matchingIds.has(id);
        card.hidden = !visible;
        if (visible) visibleCards += 1;
      });

      if (countBanner) {
        const shown = paperCards.length > 0 ? visibleCards : matchingIds.size;
        countBanner.textContent = `Showing ${shown} of ${allPubs.length} research items.`;
      }

      if (emptyBanner) {
        emptyBanner.hidden = matchingIds.size > 0;
      }

      if (exploreLink) {
        const qs = filtersToSearchParams(state.filters);
        const baseResearch = `${payload.baseUrl}research/`;
        exploreLink.setAttribute('href', `${baseResearch}${qs}`);
      }

      if (syncUrl) {
        const qs = filtersToSearchParams(state.filters);
        const targetUrl = `${window.location.pathname}${qs}${window.location.hash}`;
        window.history.replaceState(null, '', targetUrl);
      }

      if (state.selectedId) {
        renderDetail(state.selectedId, state.userFocusedNode);
      }
    }

    nodes.forEach((nodeEl) => {
      const selectNode = () => {
        const id = nodeEl.dataset.nodeId;
        if (!id) return;
        const pub = payload.publications[id];
        if (pub && !matchesFilters(pub, state.filters)) {
          state.filters = {};
          syncControlsFromState();
        }
        if (state.selectedId === id && state.userFocusedNode && !state.filters.pillar && !state.filters.query) {
          state.userFocusedNode = false;
        } else {
          state.selectedId = id;
          state.userFocusedNode = true;
        }
        applyAll();
      };
      nodeEl.addEventListener('click', selectNode);
      nodeEl.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          selectNode();
        } else if (ev.key === 'Escape') {
          state.filters = {};
          state.userFocusedNode = false;
          syncControlsFromState();
          applyAll();
        }
      });
    });

    headers.forEach((hdr) => {
      const pid = hdr.dataset.mapPillarHeader;
      if (!pid) return;
      const togglePillar = () => {
        state.filters.pillar = state.filters.pillar === pid ? undefined : pid;
        syncControlsFromState();
        applyAll();
      };
      hdr.addEventListener('click', togglePillar);
      hdr.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          togglePillar();
        }
      });
    });

    filterPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        const val = pill.dataset.filterPillar || undefined;
        state.filters.pillar = val;
        syncControlsFromState();
        applyAll();
      });
    });

    searchInput?.addEventListener('input', () => {
      state.filters.query = searchInput.value.trim() || undefined;
      applyAll();
    });

    statusSelect?.addEventListener('change', () => {
      state.filters.status = statusSelect.value || undefined;
      applyAll();
    });

    leadCheckbox?.addEventListener('change', () => {
      state.filters.leadOnly = leadCheckbox.checked || undefined;
      applyAll();
    });

    resetButton?.addEventListener('click', () => {
      state.filters = {};
      state.userFocusedNode = false;
      syncControlsFromState();
      applyAll();
    });

    mobileToggle?.addEventListener('click', () => {
      const open = mapRoot.classList.toggle('is-mobile-open');
      mobileToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      mobileToggle.textContent = open ? 'Hide visual research map' : 'Show visual research map';
    });

    syncControlsFromState();
    applyAll();
  });
}
