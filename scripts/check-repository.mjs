import { readFile, readdir } from 'node:fs/promises';
import { extname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const PRODUCTION_EXTENSIONS = new Set(['.js', '.jsx']);
const TEST_FILE = /\.test\.[jt]sx?$/;

export const FORBIDDEN_PRODUCTION_PATTERNS = [
  {
    pattern: /\bdangerouslySetInnerHTML\b/,
    reason: 'render Markdown through react-markdown; never inject stored HTML',
  },
  {
    pattern: /\bcontentEditable\b/,
    reason: 'the active Markdown source range must use the single native textarea',
  },
  {
    pattern: /\bexecCommand\s*\(/,
    reason: 'browser DOM mutation is not part of the Markdown data model',
  },
  {
    pattern: /\b(?:inner|outer)HTML\s*=/,
    reason: 'rendered DOM must never become persisted note content',
  },
];

export const FORBIDDEN_RUNTIME_DEPENDENCIES = new Map([
  ['rehype-raw', 'raw HTML must remain inert'],
]);

export function policyViolationsForSource(source, fileName) {
  return FORBIDDEN_PRODUCTION_PATTERNS
    .filter(({ pattern }) => pattern.test(source))
    .map(({ reason }) => `${fileName}: ${reason}`);
}

export function focusedTestViolations(source, fileName) {
  const violations = [];
  if (/\b(?:describe|it|test)\.only\s*\(/.test(source)) {
    violations.push(`${fileName}: focused tests (.only) must not be committed`);
  }
  if (/\b(?:describe|it|test)\.skip\s*\(/.test(source)) {
    violations.push(`${fileName}: skipped tests must have an explicit repository-level decision`);
  }
  return violations;
}

async function filesUnder(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? filesUnder(path) : [path];
  }));
  return nested.flat();
}

export async function repositoryPolicyViolations(root) {
  const violations = [];
  const packagePath = join(root, 'package.json');
  const packageJson = JSON.parse(await readFile(packagePath, 'utf8'));
  const nvmVersion = (await readFile(join(root, '.nvmrc'), 'utf8')).trim().replace(/^v/, '');

  if (packageJson.engines?.node !== nvmVersion) {
    violations.push(
      `package.json: engines.node (${packageJson.engines?.node ?? 'missing'}) must match .nvmrc (${nvmVersion})`,
    );
  }

  const checkScript = packageJson.scripts?.check ?? '';
  for (const required of [
    'npm run check:policy',
    'npm test',
    'npm run build',
    'npm run check:performance',
    'npm run build-storybook',
    'npm run test:e2e',
  ]) {
    if (!checkScript.includes(required)) {
      violations.push(`package.json: scripts.check must include "${required}"`);
    }
  }
  if (checkScript.includes('--update-snapshots')) {
    violations.push('package.json: scripts.check must compare snapshots, never update them');
  }

  const dependencies = {
    ...packageJson.dependencies,
    ...packageJson.devDependencies,
  };
  for (const [dependency, reason] of FORBIDDEN_RUNTIME_DEPENDENCIES) {
    if (dependency in dependencies) {
      violations.push(`package.json: ${dependency} is forbidden because ${reason}`);
    }
  }

  const sourceFiles = (await filesUnder(join(root, 'src')))
    .filter((file) => PRODUCTION_EXTENSIONS.has(extname(file)));
  for (const file of sourceFiles) {
    const source = await readFile(file, 'utf8');
    const fileName = relative(root, file);
    if (TEST_FILE.test(file)) {
      violations.push(...focusedTestViolations(source, fileName));
    } else {
      violations.push(...policyViolationsForSource(source, fileName));
    }
  }

  const e2eFiles = (await filesUnder(join(root, 'e2e')))
    .filter((file) => PRODUCTION_EXTENSIONS.has(extname(file)));
  for (const file of e2eFiles) {
    violations.push(
      ...focusedTestViolations(await readFile(file, 'utf8'), relative(root, file)),
    );
  }

  for (const requiredDocument of [
    'AGENTS.md',
    'README.md',
    'docs/development.md',
    'docs/component-library.md',
    'docs/quality.md',
    'docs/v2-architecture.md',
  ]) {
    const contents = await readFile(join(root, requiredDocument), 'utf8');
    if (!contents.includes('docs/quality.md') && !contents.includes('quality.md')) {
      violations.push(`${requiredDocument}: must link to the active quality contract`);
    }
  }

  return violations;
}

async function main() {
  const root = resolve(process.cwd());
  const violations = await repositoryPolicyViolations(root);
  if (violations.length) {
    console.error(`Repository policy failed:\n- ${violations.join('\n- ')}`);
    process.exitCode = 1;
    return;
  }
  console.log('Repository policy passed.');
}

const invokedPath = process.argv[1] && pathToFileURL(resolve(process.argv[1])).href;
if (invokedPath === import.meta.url) await main();
