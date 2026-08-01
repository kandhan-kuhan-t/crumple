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

export function crumpleFilterIds(noteId = 'default') {
  const safe = String(noteId).replace(/[^a-zA-Z0-9_-]/g, '') || 'note';
  return {
    warp: `archived-crumple-warp-${safe}`,
    shade: `archived-crumple-shade-${safe}`,
  };
}

export function archivedNoteCrumpleStyle(noteId = 'default') {
  const seed = crumpleSeed(noteId);
  const shadeSvg = `<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='f'><feTurbulence type='fractalNoise' baseFrequency='0.014' numOctaves='5' seed='${seed}' result='n'/><feColorMatrix in='n' type='saturate' values='0'/><feComponentTransfer><feFuncA type='gamma' amplitude='1' exponent='1.35' offset='-0.2'/></feComponentTransfer></filter><rect width='100%' height='100%' filter='url(%23f)' opacity='0.95'/></svg>`;
  return {
    '--archive-crumple-shade': `url("data:image/svg+xml,${encodeURIComponent(shadeSvg)}")`,
  };
}

export function archivedNoteCrumpleWarpScale(noteId = 'default') {
  return pick(noteId, 0, 6.5, 11.5);
}

export function ArchivedNoteCrumpleFilters({ noteId = 'default' }) {
  const seed = crumpleSeed(noteId);
  const { warp, shade } = crumpleFilterIds(noteId);
  const fold = pick(noteId, 1, 0.007, 0.013).toFixed(4);
  const grain = pick(noteId, 2, 0.032, 0.055).toFixed(4);
  const warpScale = archivedNoteCrumpleWarpScale(noteId).toFixed(1);

  return (
    <svg aria-hidden="true" className="archived-note-crumple-defs" width="0" height="0">
      <defs>
        <filter
          id={warp}
          x="-18%"
          y="-18%"
          width="136%"
          height="136%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency={`${grain} ${(Number(grain) * 1.18).toFixed(4)}`}
            numOctaves="4"
            seed={seed}
            result="noise"
          />
          <feGaussianBlur in="noise" stdDeviation="0.9" result="soft-noise" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="soft-noise"
            scale={warpScale}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
        <filter
          id={shade}
          x="0"
          y="0"
          width="100%"
          height="100%"
          filterUnits="objectBoundingBox"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency={fold}
            numOctaves="5"
            seed={seed + 13}
            result="fold-noise"
          />
          <feColorMatrix
            in="fold-noise"
            type="matrix"
            values="0 0 0 0 0.12  0 0 0 0 0.1  0 0 0 0 0.08  0 0 0 0.55 0"
            result="fold-shadow"
          />
          <feTurbulence
            type="fractalNoise"
            baseFrequency={`${(Number(fold) * 2.4).toFixed(4)}`}
            numOctaves="3"
            seed={seed + 29}
            result="grain-noise"
          />
          <feColorMatrix
            in="grain-noise"
            type="matrix"
            values="0 0 0 0 0.95  0 0 0 0 0.92  0 0 0 0 0.88  0 0 0 0.22 0"
            result="grain-highlight"
          />
          <feBlend in="grain-highlight" in2="fold-shadow" mode="overlay" result="crumple" />
          <feGaussianBlur in="crumple" stdDeviation="0.35" />
        </filter>
      </defs>
    </svg>
  );
}

export function ArchivedNoteCrumpleBody({ noteId = 'default', style = {}, children }) {
  const { warp, shade } = crumpleFilterIds(noteId);
  const crumpleStyle = { ...archivedNoteCrumpleStyle(noteId), ...style };

  return (
    <div className="archived-note-body" style={crumpleStyle}>
      <ArchivedNoteCrumpleFilters noteId={noteId} />
      <div className="archived-note-crush" style={{ filter: `url(#${warp})` }}>
        {children}
      </div>
      <div
        className="archived-note-shade"
        style={{ filter: `url(#${shade})` }}
        aria-hidden="true"
      />
    </div>
  );
}
