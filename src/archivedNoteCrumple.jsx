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

export function crumpleSeed(noteId = 'default') {
  return (hashSeed(noteId) % 997) + 1;
}

export function crumpleFilterId(noteId = 'default') {
  const safe = String(noteId).replace(/[^a-zA-Z0-9_-]/g, '') || 'note';
  return `archived-crumple-warp-${safe}`;
}

export function archivedNoteCrumpleWarpScale(noteId = 'default') {
  return pick(noteId, 0, 2.8, 4.8);
}

export function ArchivedNoteCrumpleFilter({ noteId = 'default' }) {
  const seed = crumpleSeed(noteId);
  const warp = crumpleFilterId(noteId);
  const grain = pick(noteId, 1, 0.028, 0.042).toFixed(4);
  const warpScale = archivedNoteCrumpleWarpScale(noteId).toFixed(1);

  return (
    <svg aria-hidden="true" className="archived-note-crumple-defs" width="0" height="0">
      <defs>
        <filter
          id={warp}
          x="-12%"
          y="-12%"
          width="124%"
          height="124%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency={`${grain} ${(Number(grain) * 1.12).toFixed(4)}`}
            numOctaves="4"
            seed={seed}
            result="noise"
          />
          <feGaussianBlur in="noise" stdDeviation="0.65" result="soft-noise" />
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

export function ArchivedNoteCrumpleBody({ noteId = 'default', style = {}, children }) {
  const warp = crumpleFilterId(noteId);

  return (
    <div className="archived-note-body" style={style}>
      <ArchivedNoteCrumpleFilter noteId={noteId} />
      <div className="archived-note-crush" style={{ filter: `url(#${warp})` }}>
        {children}
      </div>
    </div>
  );
}
