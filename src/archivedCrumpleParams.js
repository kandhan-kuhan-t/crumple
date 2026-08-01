function hashSeed(value) {
  let hash = 2166136261;
  for (const character of String(value)) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function shadeHex(hex, amount) {
  const normalized = hex.replace('#', '');
  const rgb = normalized.length >= 6 ? normalized.slice(0, 6) : normalized;
  const value = Number.parseInt(rgb, 16);
  if (Number.isNaN(value)) return '#6b6250';
  const clamp = (channel) => Math.min(255, Math.max(0, channel + Math.round(255 * amount)));
  const r = clamp(value >> 16);
  const g = clamp((value >> 8) & 0xff);
  const b = clamp(value & 0xff);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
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
  scale: 0.72,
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
    colorFront: shadeHex(opaqueSurface, -0.24),
    ...overrides,
  };
}
