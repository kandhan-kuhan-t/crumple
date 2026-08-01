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

export function crumpleSeed(noteId = 'default') {
  return (hashSeed(noteId) % 997) + 1;
}

export function crumpleFilterId(noteId = 'default') {
  return `archived-crumple-warp-${safeNoteId(noteId)}`;
}

export function crumpleReliefFilterId(noteId = 'default') {
  return `archived-crumple-relief-${safeNoteId(noteId)}`;
}

export function archivedNoteCrumpleWarpScale(noteId = 'default') {
  return pick(noteId, 0, 0.7, 1.4);
}

export function archivedNoteCrumpleReliefOpacity(noteId = 'default') {
  return pick(noteId, 2, 0.34, 0.46);
}

export function ArchivedNoteCrumpleFilter({ noteId = 'default' }) {
  const seed = crumpleSeed(noteId);
  const warp = crumpleFilterId(noteId);
  const relief = crumpleReliefFilterId(noteId);
  const warpGrain = pick(noteId, 1, 0.012, 0.018).toFixed(4);
  const reliefGrain = pick(noteId, 3, 0.024, 0.038).toFixed(4);
  const fineGrain = pick(noteId, 4, 0.06, 0.09).toFixed(4);
  const warpScale = archivedNoteCrumpleWarpScale(noteId).toFixed(1);
  const reliefSlope = pick(noteId, 5, 0.16, 0.22).toFixed(2);
  const reliefIntercept = pick(noteId, 6, 0.4, 0.46).toFixed(2);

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
            baseFrequency={`${warpGrain} ${(Number(warpGrain) * 0.9).toFixed(4)}`}
            numOctaves="4"
            seed={seed}
            result="noise"
          />
          <feGaussianBlur in="noise" stdDeviation="1.45" result="soft-noise" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="soft-noise"
            scale={warpScale}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
        <filter
          id={relief}
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency={`${reliefGrain} ${(Number(reliefGrain) * 1.08).toFixed(4)}`}
            numOctaves="5"
            seed={seed + 41}
            result="fold-noise"
          />
          <feTurbulence
            type="fractalNoise"
            baseFrequency={`${fineGrain} ${(Number(fineGrain) * 1.05).toFixed(4)}`}
            numOctaves="3"
            seed={seed + 83}
            result="fine-noise"
          />
          <feBlend in="fold-noise" in2="fine-noise" mode="multiply" result="combined-noise" />
          <feGaussianBlur in="combined-noise" stdDeviation="0.85" result="soft-noise" />
          <feColorMatrix
            in="soft-noise"
            type="matrix"
            values={`0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 ${reliefSlope} ${reliefIntercept}`}
          />
        </filter>
      </defs>
    </svg>
  );
}

export function ArchivedNoteCrumpleBody({ noteId = 'default', style = {}, children }) {
  const warp = crumpleFilterId(noteId);
  const relief = crumpleReliefFilterId(noteId);
  const reliefOpacity = archivedNoteCrumpleReliefOpacity(noteId).toFixed(2);

  return (
    <div className="archived-note-body" style={style}>
      <ArchivedNoteCrumpleFilter noteId={noteId} />
      <div className="archived-note-crush" style={{ filter: `url(#${warp})` }}>
        {children}
      </div>
      <div
        aria-hidden="true"
        className="archived-note-relief"
        style={{
          filter: `url(#${relief})`,
          opacity: reliefOpacity,
        }}
      />
    </div>
  );
}
