function hashSeed(value) {
  let hash = 2166136261;
  for (const character of String(value)) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function archivedCrumpleSeed(seed) {
  return (hashSeed(seed) % 100000) / 100;
}

export const ARCHIVED_CRUMPLE_DEFAULTS = {
  contrast: 0.44,
  roughness: 0.36,
  fiber: 0.3,
  fiberSize: 0.16,
  crumples: 0.68,
  crumpleSize: 0.26,
  folds: 0.84,
  foldCount: 12,
  fade: 0.04,
  drops: 0.04,
  scale: 1,
  fit: 'cover',
  speed: 0,
  frame: 0,
};

export function archivedCrumpleParams(seed, surfaceColor = '#ffec99', overrides = {}) {
  const opaqueSurface = surfaceColor.length === 9 && surfaceColor.endsWith('00')
    ? '#ffec99'
    : surfaceColor.slice(0, 7);
  return {
    ...ARCHIVED_CRUMPLE_DEFAULTS,
    seed: archivedCrumpleSeed(seed),
    colorBack: opaqueSurface,
    colorFront: opaqueSurface,
    ...overrides,
  };
}
