import React from 'react';

const NOTE_CREASE_SHADOW = {
  sun: '#c4ad42',
  sky: '#6da9c4',
  blush: '#c97d76',
  mint: '#7ea983',
  lilac: '#9a84bf',
};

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

export function archivedNoteCreaseShadowTone(noteColor = 'sun') {
  return NOTE_CREASE_SHADOW[noteColor] ?? NOTE_CREASE_SHADOW.sun;
}

function pushCrease(creases, index, crease) {
  creases.push({ id: index, ...crease });
}

export function buildArchivedNoteCreases(noteId = 'default') {
  const creases = [];
  let index = 0;

  for (let crush = 0; crush < 4; crush += 1) {
    const centerX = pick(noteId, crush * 11, 14, 86);
    const centerY = pick(noteId, crush * 11 + 1, 14, 86);
    const spokes = Math.round(pick(noteId, crush * 11 + 2, 6, 9));

    for (let spoke = 0; spoke < spokes; spoke += 1) {
      pushCrease(creases, index, {
        angle: pick(noteId, index * 5, -88, 88),
        centerX,
        centerY,
        length: pick(noteId, index * 5 + 1, 48, 108),
        width: pick(noteId, index * 5 + 2, 2.0, 4.2),
        ridge: pick(noteId, index * 5 + 3, 0.28, 0.46),
        valley: pick(noteId, index * 5 + 4, 0.16, 0.3),
      });
      index += 1;
    }
  }

  for (let cross = 0; cross < 18; cross += 1) {
    pushCrease(creases, index, {
      angle: pick(noteId, index * 7 + 400, -82, 82),
      centerX: pick(noteId, index * 7 + 401, 4, 96),
      centerY: pick(noteId, index * 7 + 402, 4, 96),
      length: pick(noteId, index * 7 + 403, 34, 88),
      width: pick(noteId, index * 7 + 404, 1.4, 3.0),
      ridge: pick(noteId, index * 7 + 405, 0.2, 0.34),
      valley: pick(noteId, index * 7 + 406, 0.12, 0.22),
    });
    index += 1;
  }

  for (let micro = 0; micro < 52; micro += 1) {
    pushCrease(creases, index, {
      angle: pick(noteId, micro * 6 + 200, -88, 88),
      centerX: pick(noteId, micro * 6 + 201, 2, 98),
      centerY: pick(noteId, micro * 6 + 202, 2, 98),
      length: pick(noteId, micro * 6 + 203, 10, 32),
      width: pick(noteId, micro * 6 + 204, 0.8, 1.8),
      ridge: pick(noteId, micro * 6 + 205, 0.14, 0.26),
      valley: pick(noteId, micro * 6 + 206, 0.08, 0.16),
    });
    index += 1;
  }

  return creases;
}

export function buildArchivedNoteMicroCreases(noteId = 'default') {
  return buildArchivedNoteCreases(noteId).filter((crease) => crease.length <= 34);
}

export function archivedNoteCrumpleTransform(noteId = 'default') {
  const rotate = pick(noteId, 0, -0.65, 0.65).toFixed(2);
  const skew = pick(noteId, 1, -0.45, 0.45).toFixed(2);
  const scale = pick(noteId, 2, 0.988, 0.996).toFixed(3);
  return `rotate(${rotate}deg) skewY(${skew}deg) scale(${scale})`;
}

export function crumpleFilterId(noteId = 'default') {
  return `archived-crumple-warp-${safeNoteId(noteId)}`;
}

export function archivedNoteCrumpleWarpScale(noteId = 'default') {
  return pick(noteId, 8, 0.9, 1.6);
}

function creaseGradientDefs(noteId, creases, shadowTone, prefix) {
  const safeId = safeNoteId(noteId);
  return creases.map((crease) => {
    const highlightId = `${prefix}-h-${safeId}-${crease.id}`;
    const shadowId = `${prefix}-s-${safeId}-${crease.id}`;
    const ridge = crease.ridge.toFixed(3);
    const shoulder = (crease.ridge * 0.55).toFixed(3);
    const valley = crease.valley.toFixed(3);
    const valleyShoulder = (crease.valley * 0.55).toFixed(3);
    return `
      <linearGradient id="${highlightId}" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox">
        <stop offset="0%" stop-color="#fff" stop-opacity="0" />
        <stop offset="46%" stop-color="#fff" stop-opacity="${shoulder}" />
        <stop offset="50%" stop-color="#fff" stop-opacity="0" />
        <stop offset="54%" stop-color="#fff" stop-opacity="${ridge}" />
        <stop offset="100%" stop-color="#fff" stop-opacity="0" />
      </linearGradient>
      <linearGradient id="${shadowId}" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox">
        <stop offset="0%" stop-color="${shadowTone}" stop-opacity="0" />
        <stop offset="49%" stop-color="${shadowTone}" stop-opacity="${valleyShoulder}" />
        <stop offset="50%" stop-color="${shadowTone}" stop-opacity="${valley}" />
        <stop offset="51%" stop-color="${shadowTone}" stop-opacity="${valleyShoulder}" />
        <stop offset="100%" stop-color="${shadowTone}" stop-opacity="0" />
      </linearGradient>
    `;
  }).join('');
}

function creaseRects(noteId, creases, prefix, variant) {
  const safeId = safeNoteId(noteId);
  return creases.map((crease) => {
    const gradientId = `${prefix}-${variant === 'highlight' ? 'h' : 's'}-${safeId}-${crease.id}`;
    return `<rect x="${-crease.length / 2}" y="${-crease.width / 2}" width="${crease.length}" height="${crease.width}" fill="url(#${gradientId})" transform="translate(${crease.centerX} ${crease.centerY}) rotate(${crease.angle})" />`;
  }).join('');
}

export function archivedNoteCrumpleTextureDataUri(noteId = 'default', noteColor = 'sun') {
  const creases = buildArchivedNoteCreases(noteId);
  const shadowTone = archivedNoteCreaseShadowTone(noteColor);
  const safeId = safeNoteId(noteId);
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">
      <defs>${creaseGradientDefs(noteId, creases, shadowTone, `tex-${safeId}`)}</defs>
      <g style="mix-blend-mode:multiply">${creaseRects(noteId, creases, `tex-${safeId}`, 'shadow')}</g>
      <g style="mix-blend-mode:soft-light">${creaseRects(noteId, creases, `tex-${safeId}`, 'highlight')}</g>
    </svg>
  `.trim();
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function ArchivedNoteCrumpleFilter({ noteId = 'default' }) {
  const seed = (hashSeed(noteId) % 997) + 1;
  const warp = crumpleFilterId(noteId);
  const warpGrain = pick(noteId, 1, 0.012, 0.017).toFixed(4);
  const warpScale = archivedNoteCrumpleWarpScale(noteId).toFixed(1);

  return (
    <svg aria-hidden="true" className="archived-note-crumple-defs" width="0" height="0">
      <defs>
        <filter
          id={warp}
          x="-8%"
          y="-8%"
          width="116%"
          height="116%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency={`${warpGrain} ${(Number(warpGrain) * 0.9).toFixed(4)}`}
            numOctaves="3"
            seed={seed}
            result="noise"
          />
          <feGaussianBlur in="noise" stdDeviation="2.2" result="soft-noise" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="soft-noise"
            scale={warpScale}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}

export function ArchivedNoteCrumpleBody({
  noteId = 'default',
  noteColor = 'sun',
  style = {},
  children,
}) {
  const warp = crumpleFilterId(noteId);
  const crushTransform = archivedNoteCrumpleTransform(noteId);
  const texture = archivedNoteCrumpleTextureDataUri(noteId, noteColor);
  const textureRotate = pick(noteId, 9, -8, 8).toFixed(1);
  const textureScale = pick(noteId, 10, 1.04, 1.12).toFixed(2);

  return (
    <div className="archived-note-body" style={style}>
      <ArchivedNoteCrumpleFilter noteId={noteId} />
      <div
        className="archived-note-crush"
        style={{
          transform: crushTransform,
          filter: `url(#${warp})`,
        }}
      >
        {children}
      </div>
      <div
        aria-hidden="true"
        className="archived-note-texture"
        style={{
          backgroundImage: `url("${texture}")`,
          transform: `rotate(${textureRotate}deg) scale(${textureScale})`,
        }}
      />
    </div>
  );
}
