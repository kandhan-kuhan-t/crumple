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
  const point = (index, axis) => {
    const min = axis === 'x' ? 1 : 2;
    const max = axis === 'x' ? 12 : 14;
    return `${pick(noteId, index, min, max).toFixed(1)}%`;
  };
  const opposite = (index, axis) => {
    const min = axis === 'x' ? 1 : 2;
    const max = axis === 'x' ? 12 : 14;
    return `${(100 - pick(noteId, index, min, max)).toFixed(1)}%`;
  };
  const rotate = pick(noteId, 0, -6.5, 6.5).toFixed(2);
  const skew = pick(noteId, 1, -4.5, 4.5).toFixed(2);
  const scale = pick(noteId, 2, 0.93, 0.96).toFixed(3);
  return {
    '--archive-crumple-transform': `rotate(${rotate}deg) skewX(${skew}deg) scale(${scale})`,
    '--archive-crumple-clip': `polygon(${point(3, 'x')} ${point(4, 'y')}, ${opposite(5, 'x')} ${point(6, 'y')}, ${opposite(7, 'x')} ${opposite(8, 'y')}, ${point(9, 'x')} ${opposite(10, 'y')}, ${point(11, 'x')} ${point(12, 'y')}, ${opposite(13, 'x')} ${point(14, 'y')}, ${opposite(15, 'x')} ${opposite(16, 'y')}, ${point(17, 'x')} ${opposite(18, 'y')})`,
    '--archive-crumple-crease-a': `${pick(noteId, 19, 12, 52).toFixed(1)}deg`,
    '--archive-crumple-crease-b': `${pick(noteId, 20, 98, 168).toFixed(1)}deg`,
    '--archive-crumple-crease-c': `${pick(noteId, 21, 44, 104).toFixed(1)}deg`,
    '--archive-crumple-crease-d': `${pick(noteId, 22, -32, 32).toFixed(1)}deg`,
    '--archive-crumple-crease-e': `${pick(noteId, 23, 58, 128).toFixed(1)}deg`,
  };
}
