import { expect, test } from '@playwright/test';

test.describe('Phase 1 Behavior Contract (must remain green after Figma redesign)', () => {
  test('homepage shows bio, 2x2 research map, and flagship highlights with zero console errors', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Who pays for climate change');
    await expect(page.getByTestId('research-map-svg')).toBeVisible();
    await expect(page.getByTestId('map-node')).toHaveCount(14);
    await expect(page.getByTestId('map-detail-panel')).toContainText('Sovereigns on thinning ice');
    expect(errors).toEqual([]);
  });

  test('clicking a map node updates detail panel, allows jumping to related paper, and opens paper page', async ({
    page,
  }) => {
    await page.goto('/');
    await page.locator('[data-node-id="carbon-revenue-recycling"]').click();

    const detail = page.getByTestId('map-detail-panel');
    await expect(detail).toContainText('How You Use It Matters');
    await expect(detail).toContainText('Within-Country Income Impacts');

    // Jump straight to connected JEEM paper via related button inside detail panel
    await detail.getByRole('button', { name: 'Within-Country Income Impacts' }).click();
    await expect(detail).toContainText('Climate change impacts on the within-country income distributions');

    // Follow detail link to full paper page
    await page.getByTestId('detail-open-paper').click();
    await expect(page).toHaveURL(/\/research\/within-country-income-distributions\/$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('within-country income distributions');
  });

  test('research explorer synchronizes search, pillar, lead-author filter, and URL reload persistence', async ({
    page,
  }) => {
    await page.goto('/research/');
    await expect(page.getByTestId('results-count')).toContainText('Showing 14 of 14');

    // Filter by Public Debt payer and sole/first author only
    await page.getByTestId('pillar-filter-public-debt').click();
    await page.getByTestId('lead-filter').check();
    await expect(page).toHaveURL(/pillar=public-debt/);
    await expect(page).toHaveURL(/lead=1/);

    const countBeforeReload = await page.getByTestId('results-count').textContent();
    expect(countBeforeReload).toContain('Showing 5 of 14');
    await expect(page.locator('[data-testid="paper-card"]:visible')).toHaveCount(5);

    // Reload page and confirm URL state restores both filter controls and visible cards
    await page.reload();
    await expect(page.getByTestId('pillar-filter-public-debt')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('lead-filter')).toBeChecked();
    await expect(page.getByTestId('results-count')).toContainText('Showing 5 of 14');
    await expect(page.locator('[data-testid="paper-card"]:visible')).toHaveCount(5);

    // Search narrows further and empty search reveals clear empty state
    await page.getByTestId('research-search').fill('trilemma');
    await expect(page.getByTestId('results-count')).toContainText('Showing 1 of 14');
    await expect(page.locator('[data-testid="paper-card"]:visible')).toHaveCount(1);

    await page.getByTestId('research-search').fill('nonexistent-xyz-term');
    await expect(page.getByTestId('empty-results')).toBeVisible();
    await expect(page.locator('[data-testid="paper-card"]:visible')).toHaveCount(0);

    await page.getByTestId('reset-filters').click();
    await expect(page.getByTestId('results-count')).toContainText('Showing 14 of 14');
    await expect(page.locator('[data-testid="paper-card"]:visible')).toHaveCount(14);
  });

  test('paper page exposes companion outputs, BibTeX box, and downloadable .bib endpoint', async ({
    page,
    request,
  }) => {
    await page.goto('/research/sovereigns-on-thinning-ice/');
    await expect(page.locator('body')).toContainText('Bruegel Working Paper Series');
    await expect(page.locator('body')).toContainText('The climate-debt trilemma');

    await page.getByTestId('bibtex-box').locator('summary').click();
    await expect(page.getByTestId('bibtex-box')).toContainText('@article{calcaterra2026sovereigns');

    const bibRes = await request.get('/research/sovereigns-on-thinning-ice.bib');
    expect(bibRes.status()).toBe(200);
    const bibText = await bibRes.text();
    expect(bibText).toContain('@article{calcaterra2026sovereigns,');
    expect(bibText).toContain('Management Science');
  });

  test('policy and CV pages render complete structured sections', async ({ page }) => {
    await page.goto('/policy/');
    await expect(page.locator('body')).toContainText('Climate Risk in Italy');
    await expect(page.locator('body')).toContainText('Reuters');
    await expect(page.locator('body')).toContainText('Interactive Data Explorer');

    await page.goto('/cv/');
    await expect(page.locator('body')).toContainText('Politecnico di Milano');
    await expect(page.locator('body')).toContainText('NEWPATHWAYS');
    await expect(page.locator('body')).toContainText('Adjunct Professor');
    await expect(page.locator('body')).toContainText('European Investment Bank');
  });

  test('keyboard navigation works on map nodes and narrow mobile viewport prioritizes searchable list', async ({
    page,
  }) => {
    await page.goto('/');
    const targetNode = page.locator('[data-node-id="climate-debt-trilemma"]');
    await targetNode.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('map-detail-panel')).toContainText('The climate-debt trilemma');

    // Narrow mobile viewport on /research/
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/research/');
    await expect(page.getByTestId('paper-list')).toBeVisible();
    await expect(page.getByTestId('research-map-svg')).toBeHidden();
    await page.getByRole('button', { name: 'Show visual research map' }).click();
    await expect(page.getByTestId('research-map-svg')).toBeVisible();
  });

  test('core navigation, paper pages, policy outputs, and CV remain reachable with JavaScript disabled', async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();

    await page.goto('/research/');
    await expect(page.getByTestId('paper-card')).toHaveCount(14);
    await page.getByRole('link', { name: /Sovereigns on thinning ice/i }).first().click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Sovereigns on thinning ice');
    await expect(page.locator('body')).toContainText('Bruegel Analysis');

    await context.close();
  });
});
