import { expect, test } from '@playwright/test';
import path from 'node:path';

const STORAGE_KEY = 'stickstick-markdown-board';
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
  }],
  selectedCanvas: 'default',
  theme: { mode: 'light' },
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

test('inline editing remains usable at a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByText(/Editing should feel physical/).click();

  const editor = page.getByRole('textbox', { name: 'Edit Markdown block' });
  await expect(editor).toBeFocused();
  await expect(editor).toHaveValue('> Editing should feel physical, not modal.');

  await expect(page).toHaveScreenshot('inline-edit-mobile.png');
  await page.screenshot({ path: screenshotPath('inline-edit-mobile.png'), fullPage: true });
});
