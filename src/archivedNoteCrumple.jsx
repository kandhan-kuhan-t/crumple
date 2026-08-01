import React from 'react';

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

function safeNoteId(noteId = 'default') {
  return String(noteId).replace(/[^a-zA-Z0-9_-]/g, '') || 'note';
}

function pushCrease(creases, index, crease) {
  creases.push({ id: index, ...crease });
}

export function buildArchivedNoteCreases(noteId = 'default', count = 32) {
  const creases = [];
  for (let index = 0; index < count; index += 1) {
    pushCrease(creases, index, {
      angle: pick(noteId, index * 4, -82, 82),
      centerX: pick(noteId, index * 4 + 1, 6, 94),
      centerY: pick(noteId, index * 4 + 2, 6, 94),
      length: pick(noteId, index * 4 + 3, 36, 92),
      width: pick(noteId, index * 9, 0.7, 1.6),
      ridge: pick(noteId, index * 9 + 1, 0.05, 0.11),
    });
  }
  return creases;
}

export function buildArchivedNoteMicroCreases(noteId = 'default', count = 24) {
  const creases = [];
  for (let index = 0; index < count; index += 1) {
    pushCrease(creases, index, {
      angle: pick(noteId, index * 6 + 200, -88, 88),
      centerX: pick(noteId, index * 6 + 201, 8, 92),
      centerY: pick(noteId, index * 6 + 202, 8, 92),
      length: pick(noteId, index * 6 + 203, 12, 30),
      width: pick(noteId, index * 6 + 204, 0.35, 0.75),
      ridge: pick(noteId, index * 6 + 205, 0.03, 0.07),
    });
  }
  return creases;
}

export function archivedNoteCrumpleTransform(noteId = 'default') {
  const rotate = pick(noteId, 0, -0.45, 0.45).toFixed(2);
  const skew = pick(noteId, 1, -0.25, 0.25).toFixed(2);
  const scale = pick(noteId, 2, 0.992, 0.998).toFixed(3);
  return `rotate(${rotate}deg) skewY(${skew}deg) scale(${scale})`;
}

function creaseGradientDefs(noteId, creases, prefix) {
  const safeId = safeNoteId(noteId);
  return creases.map((crease) => {
    const gradientId = `${prefix}-${safeId}-${crease.id}`;
    const ridge = crease.ridge.toFixed(3);
    const shoulder = (crease.ridge * 0.5).toFixed(3);
    return `
      <linearGradient id="${gradientId}" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox">
        <stop offset="0%" stop-color="#fff" stop-opacity="0" />
        <stop offset="42%" stop-color="#fff" stop-opacity="0" />
        <stop offset="47%" stop-color="#fff" stop-opacity="${shoulder}" />
        <stop offset="50%" stop-color="#fff" stop-opacity="0" />
        <stop offset="53%" stop-color="#fff" stop-opacity="${ridge}" />
        <stop offset="58%" stop-color="#fff" stop-opacity="0" />
        <stop offset="100%" stop-color="#fff" stop-opacity="0" />
      </linearGradient>
    `;
  }).join('');
}

function creaseRects(noteId, creases, prefix) {
  const safeId = safeNoteId(noteId);
  return creases.map((crease) => {
    const gradientId = `${prefix}-${safeId}-${crease.id}`;
    return `<rect x="${-crease.length / 2}" y="${-crease.width / 2}" width="${crease.length}" height="${crease.width}" fill="url(#${gradientId})" transform="translate(${crease.centerX} ${crease.centerY}) rotate(${crease.angle})" />`;
  }).join('');
}

export function archivedNoteCrumpleTextureDataUri(noteId = 'default') {
  const creases = [
    ...buildArchivedNoteCreases(noteId),
    ...buildArchivedNoteMicroCreases(noteId),
  ];
  const safeId = safeNoteId(noteId);
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">
      <defs>${creaseGradientDefs(noteId, creases, `tex-${safeId}`)}</defs>
      ${creaseRects(noteId, creases, `tex-${safeId}`)}
    </svg>
  `.trim();
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function ArchivedNoteCrumpleBody({
  noteId = 'default',
  noteColor = 'sun',
  style = {},
  children,
}) {
  const crushTransform = archivedNoteCrumpleTransform(noteId);
  const texture = archivedNoteCrumpleTextureDataUri(noteId);
  const textureRotate = pick(noteId, 9, -6, 6).toFixed(1);

  return (
    <div className="archived-note-body" style={style}>
      <div
        className="archived-note-crush"
        style={{ transform: crushTransform }}
      >
        {children}
      </div>
      <div
        aria-hidden="true"
        className="archived-note-texture"
        style={{
          backgroundImage: `url("${texture}")`,
          transform: `rotate(${textureRotate}deg)`,
        }}
      />
    </div>
  );
}
