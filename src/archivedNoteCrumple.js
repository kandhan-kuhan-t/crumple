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
  const corner = (index) => `${pick(noteId, index, 0, 7.5).toFixed(1)}%`;
  const opposite = (index) => `${(100 - pick(noteId, index, 0, 7.5)).toFixed(1)}%`;
  return {
    '--archive-crumple-rotate': `${pick(noteId, 0, -5.2, 5.2).toFixed(2)}deg`,
    '--archive-crumple-skew': `${pick(noteId, 1, -2.8, 2.8).toFixed(2)}deg`,
    '--archive-crumple-scale': pick(noteId, 2, 0.948, 0.972).toFixed(3),
    '--archive-crumple-clip': `polygon(${corner(3)} ${corner(4)}, ${opposite(5)} ${corner(6)}, ${opposite(7)} ${opposite(8)}, ${corner(9)} ${opposite(10)})`,
    '--archive-crumple-crease-a': `${pick(noteId, 11, 18, 48).toFixed(1)}deg`,
    '--archive-crumple-crease-b': `${pick(noteId, 12, 108, 162).toFixed(1)}deg`,
    '--archive-crumple-crease-c': `${pick(noteId, 13, 54, 96).toFixed(1)}deg`,
    '--archive-crumple-crease-d': `${pick(noteId, 14, -24, 24).toFixed(1)}deg`,
  };
}
