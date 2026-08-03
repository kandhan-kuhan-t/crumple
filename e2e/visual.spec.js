import { expect, test } from '@playwright/test';
import path from 'node:path';

const STORAGE_KEY = 'crumple-markdown-board';
const noteContent = [
  '# Product direction',
  '',
  'Keep the canvas **calm** while editing one block at a time.',
  '',
  '- First idea',
  '- Second idea',
  '',
  '> Editing should feel physical, not modal.',
  '',
  '```js',
  'const mode = "focused";',
  '```',
].join('\n');

const boardState = {
  canvases: [{
    id: 'default',
    name: 'Default',
    notes: [{
      id: 'visual-note',
      content: noteContent,
      color: 'sun',
      x: 64,
      y: 112,
      pinned: true,
      updatedAt: 1,
    }],
    theme: { mode: 'light' },
  }],
  selectedCanvas: 'default',
};

const screenshotPath = (name) => path.resolve('docs/screenshots', name);

test.beforeEach(async ({ page }) => {
  await page.route(/https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/, (route) => route.abort());
  await page.addInitScript(
    ({ key, value }) => window.localStorage.setItem(key, JSON.stringify(value)),
    { key: STORAGE_KEY, value: boardState },
  );
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Product direction' })).toBeVisible();
});

test('rendered note baseline', async ({ page }) => {
  const note = page.getByRole('group', { name: /sticky note: product direction/i });

  await expect(note).toHaveScreenshot('note-rendered.png');
  await page.screenshot({ path: screenshotPath('note-rendered-desktop.png'), fullPage: true });
});

test('top bar uses the pinned-note logo mark', async ({ page }) => {
  const logo = page.locator('.brand-mark');

  await expect(logo).toHaveAttribute('src', '/pinned-note-logo.png');
  await expect(logo).toHaveScreenshot('brand-logo.png');
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/icon-192.png');
});

test('new notes use the nearest open space instead of covering an existing note', async ({ page }) => {
  const existing = page.getByRole('group', { name: /sticky note: product direction/i });
  const existingBox = await existing.boundingBox();

  await page.getByRole('button', { name: 'New note' }).click();

  const created = page.getByRole('group', { name: /sticky note: untitled note/i });
  await expect(created.getByRole('textbox', { name: 'Edit Markdown block' })).toBeFocused();
  const createdBox = await created.boundingBox();
  const gap = 24;
  expect(
    createdBox.x + createdBox.width + gap <= existingBox.x
    || existingBox.x + existingBox.width + gap <= createdBox.x
    || createdBox.y + createdBox.height + gap <= existingBox.y
    || existingBox.y + existingBox.height + gap <= createdBox.y,
  ).toBe(true);
});

for (const background of [
  { id: 'cork-board', label: 'Cork board' },
  { id: 'linen-board', label: 'Linen board' },
  { id: 'grid-paper', label: 'Grid paper' },
  { id: 'green-board', label: 'Green board' },
]) {
  test(`${background.label} background is configurable and persists`, async ({ page }) => {
    await page.getByRole('button', { name: 'Choose accent color' }).click();
    const backgroundMenu = page.getByRole('menuitem', { name: /Background Classic/ });
    await backgroundMenu.focus();
    await backgroundMenu.press('ArrowRight');
    await page.getByRole('menuitem', { name: background.label, exact: true }).click();

    const board = page.locator('.board');
    await expect(board).toHaveClass(new RegExp(`board-background-${background.id}`));
    await expect.poll(async () => page.evaluate((key) => (
      JSON.parse(window.localStorage.getItem(key)).canvases[0].theme.background
    ), STORAGE_KEY)).toBe(background.id);
    await expect(page).toHaveScreenshot(`board-background-${background.id}.png`);
    await page.screenshot({
      path: screenshotPath(`board-background-${background.id}-desktop.png`),
      fullPage: true,
    });
  });
}

test('sticky-note style can be selected from theming', async ({ page }) => {
  const appearanceButton = page.getByRole('button', { name: 'Choose accent color' });
  await appearanceButton.click();
  const treatmentMenu = page.getByRole('menuitem', { name: /note style classic/i });
  await treatmentMenu.focus();
  await page.keyboard.press('ArrowRight');
  const glassMenu = page.getByRole('menuitem', { name: 'Glass' });
  await glassMenu.focus();
  await page.keyboard.press('ArrowRight');
  const liquidGlass = page.getByRole('menuitem', { name: 'Liquid glass' });
  await expect(liquidGlass).toBeVisible();
  await liquidGlass.hover();
  const note = page.locator('.board .note');
  await expect(note).toHaveClass(/note-treatment-liquid-glass/);
  await expect.poll(async () => page.evaluate((key) => (
    JSON.parse(window.localStorage.getItem(key)).canvases[0].theme.noteTreatment
  ), STORAGE_KEY)).not.toBe('liquid-glass');
  await expect(page).toHaveScreenshot('note-treatment-submenus.png');
  await page.screenshot({
    path: screenshotPath('note-treatment-submenus-desktop.png'),
    fullPage: true,
  });
  await liquidGlass.click();

  await expect(note).toHaveClass(/note-treatment-liquid-glass/);
  await expect.poll(async () => page.evaluate((key) => (
    JSON.parse(window.localStorage.getItem(key)).canvases[0].theme.noteTreatment
  ), STORAGE_KEY)).toBe('liquid-glass');
  await expect(note).toHaveScreenshot('note-treatment-liquid-glass.png');
  await page.screenshot({
    path: screenshotPath('note-treatment-liquid-glass-desktop.png'),
    fullPage: true,
  });
});

test('clicked paragraph becomes the only inline source editor', async ({ page }) => {
  await page.getByText(/Keep the canvas/).click();

  const editor = page.getByRole('textbox', { name: 'Edit Markdown block' });
  await expect(editor).toBeFocused();
  await expect(editor).toHaveValue('Keep the canvas **calm** while editing one block at a time.');
  await expect(page.getByRole('heading', { name: 'Product direction' })).toBeVisible();
  await expect(page.getByText('First idea')).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveCount(1);

  const note = page.getByRole('group', { name: /sticky note: product direction/i });
  await expect(note).toHaveScreenshot('note-inline-paragraph.png');
  await page.screenshot({ path: screenshotPath('note-inline-edit-desktop.png'), fullPage: true });
});

test('Tab indents only the active list item', async ({ page }) => {
  await page.getByText('Second idea', { exact: true }).click();
  const editor = page.getByRole('textbox', { name: 'Edit Markdown block' });
  await expect(editor).toHaveValue('- Second idea');

  await editor.press('Tab');
  await expect(editor).toHaveValue('  - Second idea');
  await expect(page.getByText('First idea', { exact: true })).toBeVisible();

  const note = page.getByRole('group', { name: /sticky note: product direction/i });
  await expect(note).toHaveScreenshot('note-list-indented.png');
  await page.screenshot({ path: screenshotPath('note-list-indented-desktop.png'), fullPage: true });
});

test('dustbin opens archived notes after archiving a note', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => { window.__CRUMPLE_ARCHIVE_SEED__ = 'visual-archive-flight'; });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Product direction' })).toBeVisible();
  const note = page.getByRole('group', { name: /sticky note: product direction/i });
  await note.getByRole('button', { name: 'Archive note' }).click();
  const flight = page.locator('.archive-physics-canvas');
  await expect(flight).toHaveAttribute('data-archive-phase', 'crumple');
  const sourceX = Number(await flight.getAttribute('data-archive-x'));
  const sourceY = Number(await flight.getAttribute('data-archive-y'));
  await expect(flight).toHaveAttribute('data-archive-phase', 'flight');
  await expect.poll(async () => {
    const x = Number(await flight.getAttribute('data-archive-x'));
    const y = Number(await flight.getAttribute('data-archive-y'));
    return Math.hypot(x - sourceX, y - sourceY);
  }).toBeGreaterThan(120);
  await page.getByRole('button', { name: 'Open archived notes' }).click();
  await expect(page.getByRole('dialog', { name: 'Archive' }).getByText('Product direction')).toHaveCount(0);
  await expect(flight).toHaveCount(0);
  await expect(page.getByText('Note archived')).toBeAttached();
  await expect(page.getByRole('dialog', { name: 'Archive' }).getByText('Product direction')).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveCount(0);
});

test('cold archive captures stay hidden rather than flashing an uncrumpled note', async ({ page }) => {
  await page.addInitScript(() => {
    const decode = HTMLImageElement.prototype.decode;
    Object.defineProperty(HTMLImageElement.prototype, 'decode', {
      configurable: true,
      value() {
        return this.src.startsWith('data:image/png') ? new Promise(() => {}) : decode.call(this);
      },
    });
  });
  await page.reload();

  await page.getByRole('group', { name: /sticky note: product direction/i })
    .getByRole('button', { name: 'Archive note' }).click();
  await page.getByRole('button', { name: 'Open archived notes' }).click();

  const archivedNote = page.locator('.archived-note');
  await expect(archivedNote).toHaveAttribute('aria-busy', 'true');
  await expect(archivedNote).toHaveCSS('opacity', '0');
  await expect(archivedNote.locator('.archived-note-crumple__shader canvas')).toHaveCount(0);
});

test('warm archive captures open immediately with the original note content and geometry', async ({ page }) => {
  const note = page.getByRole('group', { name: /sticky note: product direction/i });
  const noteBox = await note.boundingBox();
  await note.getByRole('button', { name: 'Archive note' }).click();
  await page.getByRole('button', { name: 'Open archived notes' }).click();

  const archivedNote = page.locator('.archived-note');
  const shader = archivedNote.locator('.archived-note-crumple__shader canvas');
  await expect(shader).toBeVisible();
  await expect(archivedNote.getByRole('heading', { name: 'Product direction' })).toBeVisible();
  await expect(archivedNote.getByText('Keep the canvas calm while editing one block at a time.')).toBeVisible();
  const archivedBox = await archivedNote.boundingBox();
  expect(archivedBox.width).toBeCloseTo(noteBox.width, 0);
  expect(Math.abs(archivedBox.height - noteBox.height)).toBeLessThanOrEqual(1);
  await expect(archivedNote).toHaveScreenshot('archive-note-crumpled.png');

  await page.getByRole('button', { name: 'Close archive' }).click();
  await page.getByRole('button', { name: 'Open archived notes' }).click();
  await expect(shader).toBeVisible({ timeout: 100 });
  await expect(archivedNote).not.toHaveAttribute('aria-busy', 'true');
});

test('archive capture failures retain a readable, usable note', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, 'toDataURL', {
      configurable: true,
      value: () => 'data:image/png;base64,',
    });
  });
  await page.reload();

  await page.getByRole('group', { name: /sticky note: product direction/i })
    .getByRole('button', { name: 'Archive note' }).click();
  await page.getByRole('button', { name: 'Open archived notes' }).click();

  const archivedNote = page.locator('.archived-note');
  await expect(archivedNote.getByRole('heading', { name: 'Product direction' })).toBeVisible();
  await expect(archivedNote.getByRole('button', { name: 'Restore' })).toBeVisible();
  await expect(archivedNote.locator('.archived-note-crumple__shader canvas')).toHaveCount(0);
});

test('rapidly archived notes keep independent uninterrupted flights', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const twoNoteState = structuredClone(boardState);
  twoNoteState.canvases[0].notes.push({
    id: 'visual-note-two',
    content: '# Follow-up direction\n\nArchive this while the first note is still moving.',
    color: 'sky',
    x: 420,
    y: 170,
    pinned: true,
    updatedAt: 2,
  });
  await page.addInitScript(
    ({ key, value }) => window.localStorage.setItem(key, JSON.stringify(value)),
    { key: STORAGE_KEY, value: twoNoteState },
  );
  await page.reload();

  const firstNote = page.getByRole('group', { name: /sticky note: product direction/i });
  await firstNote.getByRole('button', { name: 'Archive note' }).click();
  const firstFlight = page.locator('[data-archive-flight^="visual-note-"]');
  await expect(firstFlight).toHaveAttribute('data-archive-phase', 'flight');
  await firstFlight.evaluate((canvas) => {
    window.__CRUMPLE_ARCHIVE_PHASES__ = [canvas.dataset.archivePhase];
    const observer = new MutationObserver(() => {
      window.__CRUMPLE_ARCHIVE_PHASES__.push(canvas.dataset.archivePhase);
    });
    observer.observe(canvas, { attributes: true, attributeFilter: ['data-archive-phase'] });
  });

  const secondNote = page.getByRole('group', { name: /sticky note: follow-up direction/i });
  await secondNote.getByRole('button', { name: 'Archive note' }).click();
  await expect(page.locator('.archive-physics-canvas')).toHaveCount(2);
  await expect(page.locator('.archive-physics-canvas')).toHaveCount(0);

  const phases = await page.evaluate(() => window.__CRUMPLE_ARCHIVE_PHASES__);
  expect(phases).not.toContain('crumple');
  await expect(page.getByRole('button', { name: 'Open archived notes' })).toBeVisible();
});

test('physical effects capture the selected sticky-note material family', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.getByRole('button', { name: 'Choose accent color' }).click();
  const treatmentMenu = page.getByRole('menuitem', { name: /note style classic/i });
  await treatmentMenu.focus();
  await page.keyboard.press('ArrowRight');
  const glassMenu = page.getByRole('menuitem', { name: 'Glass' });
  await glassMenu.focus();
  await page.keyboard.press('ArrowRight');
  await page.getByRole('menuitem', { name: 'Liquid glass' }).click();

  const note = page.getByRole('group', { name: /sticky note: product direction/i });
  await expect(note).toHaveClass(/note-treatment-liquid-glass/);
  await expect.poll(async () => page.evaluate((key) => (
    JSON.parse(window.localStorage.getItem(key)).canvases[0].theme.noteTreatment
  ), STORAGE_KEY)).toBe('liquid-glass');
  await note.getByRole('button', { name: 'Archive note' }).click();
  const archiveFlight = page.locator('.archive-physics-canvas');
  await expect(archiveFlight).toHaveAttribute('data-animation-treatment', 'liquid-glass');
  await expect(archiveFlight).toHaveAttribute('data-animation-family', 'glass');
  await expect(archiveFlight).toHaveCount(0);

  await page.getByRole('button', { name: 'Open archived notes' }).click();
  await page.getByRole('button', { name: 'Restore' }).click();
  const restoreFlight = page.locator('.restore-physics-canvas');
  await expect(restoreFlight).toHaveAttribute('data-animation-treatment', 'liquid-glass');
  await expect(restoreFlight).toHaveAttribute('data-animation-family', 'glass');
});

test('archived notes retain their stable slots when another note is restored', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => { window.__CRUMPLE_RESTORE_SEED__ = 'visual-restore-flight'; });
  const archivedState = structuredClone(boardState);
  archivedState.canvases[0].notes = [
    { ...archivedState.canvases[0].notes[0], pinned: false, x: 64, y: 112 },
    {
      id: 'archive-two',
      content: '# Later note\n\nThis note stays where it was placed.',
      color: 'sky',
      x: 416,
      y: 188,
      pinned: false,
      updatedAt: 1,
    },
  ];
  await page.addInitScript(
    ({ key, value }) => window.localStorage.setItem(key, JSON.stringify(value)),
    { key: STORAGE_KEY, value: archivedState },
  );
  await page.reload();
  await page.getByRole('button', { name: 'Open archived notes' }).click();
  await expect(page.getByRole('dialog', { name: 'Archive' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Default canvas' })).toBeVisible();

  const archive = page.getByRole('region', { name: 'Default archive canvas' });
  await expect(archive.locator('.archived-note-crumple__shader canvas')).toHaveCount(2);
  const firstNote = page.locator('.archived-note').filter({ hasText: 'Product direction' });
  const laterNote = page.locator('.archived-note').filter({ hasText: 'Later note' });
  const archiveBox = await archive.boundingBox();
  const firstBox = await firstNote.boundingBox();
  const beforeRestore = await laterNote.boundingBox();
  expect(firstBox.x - archiveBox.x).toBeCloseTo(24, 0);
  expect(beforeRestore.x - firstBox.x - firstBox.width).toBeCloseTo(24, 0);
  await expect(archive).toHaveScreenshot('archive-board.png');
  await page.screenshot({ path: screenshotPath('archive-board-desktop.png'), fullPage: true });

  await firstNote.getByRole('button', { name: 'Restore' }).click();
  const restoreFlight = page.locator('.restore-physics-canvas');
  await expect(restoreFlight).toHaveAttribute('data-restore-phase', 'fold');
  await expect(page.getByRole('region', { name: 'Default canvas' }).getByText('Product direction')).toHaveCount(0);
  const sourceX = Number(await restoreFlight.getAttribute('data-restore-x'));
  const sourceY = Number(await restoreFlight.getAttribute('data-restore-y'));
  await expect(restoreFlight).toHaveAttribute('data-restore-phase', 'flight');
  await page.screenshot({
    path: screenshotPath('restore-paper-rocket-desktop.png'),
    fullPage: true,
  });
  await expect.poll(async () => {
    const x = Number(await restoreFlight.getAttribute('data-restore-x'));
    const y = Number(await restoreFlight.getAttribute('data-restore-y'));
    return Math.hypot(x - sourceX, y - sourceY);
  }).toBeGreaterThan(120);
  await expect(restoreFlight).toHaveCount(0);
  await expect(page.getByText('Note restored')).toBeAttached();
  await expect(page.getByRole('region', { name: 'Default canvas' }).getByText('Product direction')).toBeVisible();
  await expect(laterNote).toBeVisible();
  expect(await laterNote.boundingBox()).toEqual(beforeRestore);
});

test('permanently deleted archived notes burn away and leave the canvas intact', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => { window.__CRUMPLE_BURN_SEED__ = 'visual-burn'; });
  const archivedState = structuredClone(boardState);
  archivedState.canvases[0].notes[0].pinned = false;
  archivedState.canvases[0].theme = {
    ...archivedState.canvases[0].theme,
    noteTreatment: 'candy-gummy',
  };
  await page.addInitScript(
    ({ key, value }) => window.localStorage.setItem(key, JSON.stringify(value)),
    { key: STORAGE_KEY, value: archivedState },
  );
  await page.reload();
  await page.getByRole('button', { name: 'Open archived notes' }).click();
  await page.getByRole('button', { name: 'Delete permanently' }).click();

  const burn = page.locator('.burn-physics-canvas');
  await expect(burn).toBeVisible();
  await expect(burn).toHaveAttribute('data-animation-treatment', 'candy-gummy');
  await expect(burn).toHaveAttribute('data-animation-family', 'elastic');
  const ghost = page.locator('.burn-note-ghost');
  await expect(ghost).toHaveClass(/note-treatment-candy-gummy/);
  await expect(ghost).toHaveCSS('background-color', 'rgb(255, 124, 189)');
  await expect.poll(async () => Number(await burn.getAttribute('data-burn-progress')))
    .toBeGreaterThan(0.35);
  await expect(burn).toHaveAttribute('data-flame-count', '76');
  await page.screenshot({
    path: screenshotPath('delete-note-fire-desktop.png'),
    fullPage: true,
  });
  await expect(burn).toHaveCount(0);
  await expect(page.getByText('Note permanently deleted')).toBeAttached();
  await expect(page.getByRole('region', { name: 'Default canvas' })).toBeVisible();
  await expect(page.getByText('No archived notes.')).toBeVisible();
});

test('delete all requires confirmation and clears only the active archive', async ({ page }) => {
  const archivedState = structuredClone(boardState);
  archivedState.canvases[0].notes = [
    { ...archivedState.canvases[0].notes[0], pinned: false },
    {
      id: 'archive-two',
      content: '# Later note',
      color: 'sky',
      x: 416,
      y: 188,
      pinned: false,
      updatedAt: 1,
    },
  ];
  await page.addInitScript(
    ({ key, value }) => window.localStorage.setItem(key, JSON.stringify(value)),
    { key: STORAGE_KEY, value: archivedState },
  );
  await page.reload();
  await page.getByRole('button', { name: 'Open archived notes' }).click();
  await page.getByRole('button', { name: 'Delete all' }).click();

  await expect(page.getByRole('group', { name: 'Confirm delete all archived notes' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Product direction' })).toBeVisible();
  await page.getByRole('button', { name: 'Delete all' }).click();

  await expect(page.getByText('2 archived notes permanently deleted')).toBeVisible();
  await expect(page.getByText('No archived notes.')).toBeVisible();
  await expect.poll(async () => page.evaluate((key) => (
    JSON.parse(window.localStorage.getItem(key)).canvases[0].notes
  ), STORAGE_KEY)).toEqual([]);
});

test('reduced motion archives without leaving a flight overlay', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const note = page.getByRole('group', { name: /sticky note: product direction/i });
  await note.getByRole('button', { name: 'Archive note' }).click();
  await expect(page.locator('.archive-physics-canvas')).toHaveCount(0);
  await expect(page.getByText('Note archived')).toBeAttached();
});

test('reduced motion restores without leaving a paper-rocket overlay', async ({ page }) => {
  const archivedState = structuredClone(boardState);
  archivedState.canvases[0].notes[0].pinned = false;
  await page.addInitScript(
    ({ key, value }) => window.localStorage.setItem(key, JSON.stringify(value)),
    { key: STORAGE_KEY, value: archivedState },
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await page.getByRole('button', { name: 'Open archived notes' }).click();
  await page.getByRole('button', { name: 'Restore' }).click();
  await expect(page.locator('.restore-physics-canvas')).toHaveCount(0);
  await expect(page.getByText('Note restored')).toBeAttached();
});

test('canvas tabs reveal a right scroll cue when they overflow', async ({ page }) => {
  const crowded = structuredClone(boardState);
  crowded.canvases = Array.from({ length: 8 }, (_, index) => ({
    id: `canvas-${index}`,
    name: `Workspace ${index + 1}`,
    notes: index === 0 ? crowded.canvases[0].notes : [],
  }));
  crowded.selectedCanvas = 'canvas-0';
  await page.addInitScript(
    ({ key, value }) => window.localStorage.setItem(key, JSON.stringify(value)),
    { key: STORAGE_KEY, value: crowded },
  );
  await page.reload();
  await expect(page.locator('.canvas-scroll-cue')).toBeVisible();
  await page.getByRole('button', { name: 'Workspace 2' }).click();
  await expect(page.getByRole('button', { name: 'Workspace 2' })).toHaveAttribute('aria-pressed', 'true');
});

test('canvas navigation and primary action use a filled elevated treatment', async ({ page }) => {
  const tabsState = structuredClone(boardState);
  tabsState.canvases.push({ id: 'research', name: 'Research', notes: [] });
  await page.addInitScript(
    ({ key, value }) => window.localStorage.setItem(key, JSON.stringify(value)),
    { key: STORAGE_KEY, value: tabsState },
  );
  await page.reload();

  const tabs = page.getByRole('navigation', { name: 'Canvases' });
  await page.getByRole('button', { name: 'Research' }).click();
  await expect(page.getByRole('button', { name: 'Research' })).toHaveAttribute('aria-pressed', 'true');
  await expect(tabs).toHaveScreenshot('canvas-tabs-selected.png');
  await expect(page.getByRole('button', { name: 'New note' })).toHaveScreenshot('new-note-button.png');
  await page.screenshot({ path: screenshotPath('canvas-navigation-desktop.png'), fullPage: true });
});

test('theme control presents physical day and night emblems while toggling modes', async ({ page }) => {
  const themeControl = page.getByRole('button', { name: 'Use dark mode' });
  await expect(themeControl).toHaveScreenshot('theme-control-dark.png');

  await themeControl.click();
  const lightControl = page.getByRole('button', { name: 'Use light mode' });
  await expect(lightControl).toBeVisible();
  await expect(lightControl).toHaveScreenshot('theme-control-light.png');
  await expect(page.getByRole('button', { name: 'Export board backup' })).toHaveScreenshot('board-export-control-dark.png');
  await expect(page.getByRole('button', { name: 'Choose board backup to import' })).toHaveScreenshot('board-import-control-dark.png');
  await page.screenshot({ path: screenshotPath('toolbar-controls-dark-desktop.png'), fullPage: true });
});

test('board transfer controls use direct download and upload symbols', async ({ page }) => {
  await expect(page.getByRole('button', { name: 'Export board backup' })).toHaveScreenshot('board-export-control.png');
  await expect(page.getByRole('button', { name: 'Choose board backup to import' })).toHaveScreenshot('board-import-control.png');
});

test('icon buttons reveal their action name on hover and focus', async ({ page }) => {
  const exportControl = page.getByRole('button', { name: 'Export board backup' });

  await exportControl.hover();
  const exportTooltip = page.getByRole('tooltip', { name: 'Export board backup' });
  await expect(exportTooltip).toBeVisible();
  const [exportBox, tooltipBox] = await Promise.all([exportControl.boundingBox(), exportTooltip.boundingBox()]);
  expect(tooltipBox.x + tooltipBox.width / 2).toBeCloseTo(exportBox.x + exportBox.width / 2, 0);
  expect(tooltipBox.y).toBeGreaterThan(exportBox.y + exportBox.height);
  await exportTooltip.screenshot({ path: screenshotPath('export-board-tooltip-desktop.png') });

  await page.mouse.move(0, 0);
  await page.getByRole('button', { name: 'Choose board backup to import' }).focus();
  await expect(page.getByRole('tooltip', { name: 'Choose board backup to import' })).toBeVisible();
});

test('archive animation speed is configurable and persists', async ({ page }) => {
  await page.getByRole('button', { name: 'Choose accent color' }).click();
  const speed = page.getByRole('menuitem', { name: /Archive speed Standard/ });
  await speed.focus();
  await speed.press('ArrowRight');
  await page.getByRole('menuitem', { name: 'Relaxed' }).click();

  await expect.poll(async () => page.evaluate((key) => {
    const saved = JSON.parse(window.localStorage.getItem(key));
    return saved.canvases[0].theme.archiveSpeed;
  }, STORAGE_KEY)).toBe('relaxed');
});

test('typography is configurable and persists', async ({ page }) => {
  await page.getByRole('button', { name: 'Choose accent color' }).click();
  const typography = page.getByRole('menuitem', { name: /Typography DM Sans/ });
  await typography.focus();
  await typography.press('ArrowRight');
  await page.getByRole('menuitem', { name: 'Playfair Display' }).click();

  const note = page.getByRole('group', { name: /sticky note: product direction/i });
  await expect(note).toHaveCSS('font-family', /Playfair Display/);
  await expect.poll(async () => page.evaluate((key) => {
    const saved = JSON.parse(window.localStorage.getItem(key));
    return saved.canvases[0].theme.font;
  }, STORAGE_KEY)).toBe('playfair-display');
  await expect(note).toHaveScreenshot('note-playfair-display.png');
  await page.screenshot({ path: screenshotPath('note-playfair-display-desktop.png'), fullPage: true });
});

test('dropdown items show a visible keyboard focus treatment', async ({ page }) => {
  const trigger = page.getByRole('button', { name: 'Choose accent color' });
  await trigger.focus();
  await trigger.press('Enter');

  const indigo = page.getByRole('menuitem', { name: 'Indigo' });
  await expect(indigo).toBeFocused();
  await expect(indigo).toHaveAttribute('data-highlighted', '');
  await expect(indigo).toHaveCSS('box-shadow', /rgb\(79, 70, 229\)/);
  await expect(page.getByRole('menu')).toHaveScreenshot('accent-menu-keyboard-focus.png');
  await page.screenshot({ path: screenshotPath('accent-menu-keyboard-focus-desktop.png'), fullPage: true });

  await indigo.press('ArrowDown');
  const coral = page.getByRole('menuitem', { name: 'Coral' });
  await expect(coral).toBeFocused();
  await expect(coral).toHaveAttribute('data-highlighted', '');
});

test('Enter after a heading and blank-space clicks start normal paragraphs', async ({ page }) => {
  const headingOnlyState = structuredClone(boardState);
  headingOnlyState.canvases[0].notes[0].content = '# Solo heading';
  await page.addInitScript(
    ({ key, value }) => window.localStorage.setItem(key, JSON.stringify(value)),
    { key: STORAGE_KEY, value: headingOnlyState },
  );
  await page.reload();

  await page.getByRole('heading', { name: 'Solo heading' }).click();
  let editor = page.getByRole('textbox', { name: 'Edit Markdown block' });
  await editor.press('Enter');
  await expect(editor).toHaveValue('');
  await expect(editor.locator('xpath=..')).toHaveCSS('font-size', '14px');
  await expect(page.getByRole('heading', { name: 'Solo heading' })).toBeVisible();
  await editor.fill('First paragraph');
  await editor.press('Escape');

  const noteBody = page.locator('.markdown-view');
  const bodyBox = await noteBody.boundingBox();
  await page.mouse.click(bodyBox.x + bodyBox.width - 4, bodyBox.y + bodyBox.height - 4);

  editor = page.getByRole('textbox', { name: 'Edit Markdown block' });
  await expect(editor).toHaveValue('');
  await editor.fill('Second paragraph');
  await editor.press('Escape');
  await expect(page.getByText('First paragraph')).toBeVisible();
  await expect(page.getByText('Second paragraph')).toBeVisible();
});

test('keyboard selection extends across blocks and deletes them together', async ({ page }) => {
  await page.getByText(/Keep the canvas/).click();
  let editor = page.getByRole('textbox', { name: 'Edit Markdown block' });
  await editor.press('Shift+ArrowUp');

  editor = page.getByRole('textbox', { name: 'Edit Markdown block' });
  await expect(editor).toHaveValue(
    '# Product direction\n\nKeep the canvas **calm** while editing one block at a time.',
  );
  await expect(editor).toHaveJSProperty('selectionStart', 0);
  await expect(editor).toHaveJSProperty(
    'selectionEnd',
    '# Product direction\n\nKeep the canvas **calm** while editing one block at a time.'.length,
  );

  await editor.press('Backspace');
  await editor.press('Escape');
  await expect(page.getByRole('heading', { name: 'Product direction' })).toHaveCount(0);
  await expect(page.getByText(/Keep the canvas/)).toHaveCount(0);
  await expect(page.getByText('First idea', { exact: true })).toBeVisible();
});

test('dragging across rendered blocks creates one deletable selection', async ({ page }) => {
  const heading = page.getByRole('heading', { name: 'Product direction' });
  const paragraph = page.getByText(/Keep the canvas/);
  const headingBox = await heading.boundingBox();
  const paragraphBox = await paragraph.boundingBox();

  await page.mouse.move(headingBox.x + 2, headingBox.y + headingBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    paragraphBox.x + paragraphBox.width - 2,
    paragraphBox.y + paragraphBox.height / 2,
    { steps: 12 },
  );
  await page.mouse.up();

  const editor = page.getByRole('textbox', { name: 'Edit Markdown block' });
  await expect(editor).toHaveValue(
    '# Product direction\n\nKeep the canvas **calm** while editing one block at a time.',
  );
  await editor.press('Backspace');
  await editor.press('Escape');
  await expect(page.getByText('First idea', { exact: true })).toBeVisible();
});

test('Backspace from an empty block removes it and edits the previous block', async ({ page }) => {
  await page.getByText(/Keep the canvas/).click();
  let editor = page.getByRole('textbox', { name: 'Edit Markdown block' });
  await editor.fill('');
  await editor.press('Backspace');

  editor = page.getByRole('textbox', { name: 'Edit Markdown block' });
  await expect(editor).toHaveValue('# Product direction');
  await expect(editor).toBeFocused();
  await expect(editor).toHaveJSProperty('selectionStart', '# Product direction'.length);
  await expect(page.getByText('First idea', { exact: true })).toBeVisible();
});

test('note history groups typing and supports undo and redo across render mode', async ({ page }) => {
  const note = page.getByRole('group', { name: /sticky note: product direction/i });
  await page.getByText(/Keep the canvas/).click();
  const editor = page.getByRole('textbox', { name: 'Edit Markdown block' });
  await editor.press('End');
  await editor.type(' Updated.');
  await expect(editor).toHaveValue(
    'Keep the canvas **calm** while editing one block at a time. Updated.',
  );

  await editor.press(process.platform === 'darwin' ? 'Meta+z' : 'Control+z');
  await expect(editor).toHaveCount(0);
  await expect(page.getByText(/Keep the canvas/)).not.toContainText('Updated');
  await expect(note).toBeFocused();

  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+Shift+z' : 'Control+y');
  await expect(page.getByText(/Keep the canvas/)).toContainText('Updated');

  await expect.poll(async () => page.evaluate((key) => (
    JSON.parse(window.localStorage.getItem(key)).canvases[0].notes[0].content
  ), STORAGE_KEY)).toContain('Updated');

  const reloadedPage = await page.context().newPage();
  await reloadedPage.goto('/');
  await expect(reloadedPage.getByText(/Keep the canvas/)).toContainText('Updated');
  const reloadedNote = reloadedPage.getByRole('group', { name: /sticky note: product direction/i });
  await reloadedNote.getByRole('button', { name: 'Undo note edit' }).click();
  await expect(reloadedPage.getByText(/Keep the canvas/)).not.toContainText('Updated');
  await reloadedPage.close();
});
