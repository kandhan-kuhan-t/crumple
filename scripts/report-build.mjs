import { brotliCompressSync, gzipSync } from 'node:zlib';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const root = 'dist';

const filesUnder = async (directory) => (await Promise.all((await readdir(directory, { withFileTypes: true }))
  .map(async (entry) => {
    const file = join(directory, entry.name);
    return entry.isDirectory() ? filesUnder(file) : [file];
  }))).flat();

const size = (bytes) => `${(bytes / 1024).toFixed(bytes < 10_240 ? 1 : 0)} kB`;
const metrics = (buffer) => ({ raw: buffer.length, gzip: gzipSync(buffer).length, brotli: brotliCompressSync(buffer).length });
const sum = (items) => items.reduce((total, item) => ({
  raw: total.raw + item.raw,
  gzip: total.gzip + item.gzip,
  brotli: total.brotli + item.brotli,
}), { raw: 0, gzip: 0, brotli: 0 });
const row = (label, value) => console.log(`${label.padEnd(28)} ${size(value.raw).padStart(9)} raw  ${size(value.gzip).padStart(9)} gzip  ${size(value.brotli).padStart(9)} br`);

const manifest = JSON.parse(await readFile(join(root, '.vite/manifest.json'), 'utf8'));
const entry = Object.values(manifest).find((asset) => asset.isEntry);
if (!entry) throw new Error('Could not find the production entry asset. Run `npm run build` first.');

const files = await Promise.all((await filesUnder(root)).map(async (file) => ({
  file: relative(root, file),
  ...metrics(await readFile(file)),
})));
const javascript = files.filter(({ file }) => file.endsWith('.js'));
const styles = files.filter(({ file }) => file.endsWith('.css'));
const initial = javascript.filter(({ file }) => file === entry.file);
const lazy = javascript.filter(({ file }) => file !== entry.file && !file.endsWith('sw.js') && !file.startsWith('workbox-'));
const largestLazy = [...lazy].sort((a, b) => b.raw - a.raw)[0];
const precacheUrls = [...(await readFile(join(root, 'sw.js'), 'utf8')).matchAll(/url:"([^"]+)"/g)].map((match) => match[1]);
const precache = files.filter(({ file }) => precacheUrls.includes(file));

console.log('\nProduction build report');
console.log('                            raw         gzip          br');
row('Initial JavaScript', sum(initial));
row('Lazy JavaScript', sum(lazy));
row('Stylesheets', sum(styles));
row('PWA precache', sum(precache));
row('Entire dist directory', sum(files));
if (largestLazy) row(`Largest lazy chunk (${largestLazy.file})`, largestLazy);
console.log(`\nInitial bundle budget: ${size(sum(initial).raw)} of 439.5 kB (450 kB limit).`);
console.log(`Files emitted: ${files.length}; PWA precache entries: ${precache.length}.\n`);
