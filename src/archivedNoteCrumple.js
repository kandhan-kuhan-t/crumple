function hashSeed(value) {
  let hash = 2166136261;
  for (const character of String(value)) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function pick(seed, index, min, max) {
  const unit = (hashSeed(`${seed}:${index}`) % 10000) / 10000;
  return min + unit * (max - min);
}

export function archivedNoteCrumpleStyle(noteId = 'default') {
  return {
    '--archive-crumple-rotate': `${pick(noteId, 0, -1.1, 1.1).toFixed(2)}deg`,
    '--archive-crumple-crease-a': `${pick(noteId, 1, 18, 48).toFixed(1)}deg`,
    '--archive-crumple-crease-b': `${pick(noteId, 2, 108, 158).toFixed(1)}deg`,
    '--archive-crumple-crease-c': `${pick(noteId, 3, 52, 96).toFixed(1)}deg`,
    '--archive-crumple-crease-d': `${pick(noteId, 4, -22, 22).toFixed(1)}deg`,
  };
}
