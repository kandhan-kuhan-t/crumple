import { statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const manifest = JSON.parse(await readFile('dist/.vite/manifest.json', 'utf8'));
const entryAsset = Object.values(manifest).find((asset) => asset.isEntry);
const entry = entryAsset && { name: entryAsset.file, bytes: statSync(join('dist', entryAsset.file)).size };
const maxEntryBytes = 450_000;
if (!entry || entry.bytes > maxEntryBytes) throw new Error(`Initial JS bundle budget exceeded: ${entry?.bytes ?? 0} bytes (max ${maxEntryBytes}).`);
console.log(`Performance budget passed: initial JavaScript is ${(entry.bytes / 1024).toFixed(1)} kB.`);
