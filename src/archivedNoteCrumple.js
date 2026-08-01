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
  const corner = (index) => `${pick(noteId, index, 0, 3.2).toFixed(1)}%`;
  const opposite = (index) => `${(100 - pick(noteId, index, 0, 3.2)).toFixed(1)}%`;
  return {
    '--archive-crumple-rotate': `${pick(noteId, 0, -2.3, 2.3).toFixed(2)}deg`,
    '--archive-crumple-scale': pick(noteId, 1, 0.982, 0.993).toFixed(3),
    '--archive-crumple-clip': `polygon(${corner(2)} ${corner(3)}, ${opposite(4)} ${corner(5)}, ${opposite(6)} ${opposite(7)}, ${corner(8)} ${opposite(9)})`,
    '--archive-crumple-crease-a': `${pick(noteId, 10, 24, 42).toFixed(1)}deg`,
    '--archive-crumple-crease-b': `${pick(noteId, 11, 118, 152).toFixed(1)}deg`,
    '--archive-crumple-crease-c': `${pick(noteId, 12, 64, 88).toFixed(1)}deg`,
  };
}
