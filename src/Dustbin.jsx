import React from 'react';

const STICKIES = ['one', 'two', 'three', 'four', 'five'];

export const DUSTBIN_TYPES = ['classic', 'pedal', 'basket', 'capsule'];
export const DUSTBIN_BASKET_VARIANTS = [
  'enamel',
  'candy-dots',
  'scallops',
  'daisy',
  'sleepy',
  'cat',
  'starry',
  'waves',
  'checker',
  'confetti',
];

export function Dustbin({
  binRef,
  onOpenArchive = () => {},
  bump = false,
  speed = 1,
  type = 'classic',
  basketVariant = 'enamel',
  fill = 'full',
  className = '',
}) {
  const classes = [
    'dustbin',
    type === 'classic' ? '' : `dustbin--${type}`,
    type === 'basket' ? `dustbin--basket-${basketVariant}` : '',
    fill === 'full' ? '' : `dustbin--${fill}`,
    bump ? 'is-bouncing' : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <button
      ref={binRef}
      className={classes}
      type="button"
      aria-label="Open archived notes"
      title="Open archived notes"
      onClick={onOpenArchive}
      style={bump ? { animationDuration: `${260 / speed}ms` } : undefined}
    >
      <span className="dustbin-lid" aria-hidden="true" />
      <span className="dustbin-body" aria-hidden="true">
        {type === 'basket' && <span className="dustbin-basket-charm" />}
        {type === 'capsule' && (
          <span className="dustbin-face">
            <i className="dustbin-eye dustbin-eye--left" />
            <i className="dustbin-eye dustbin-eye--right" />
            <i className="dustbin-mouth" />
          </span>
        )}
        {STICKIES.map((sticky) => (
          <i className={`discarded-sticky sticky-${sticky}`} key={sticky} />
        ))}
        {type === 'basket' && fill === 'full' && (
          <span className="dustbin-crumples">
            <i className="dustbin-crumple dustbin-crumple--sun" />
            <i className="dustbin-crumple dustbin-crumple--blush" />
            <i className="dustbin-crumple dustbin-crumple--sky" />
          </span>
        )}
      </span>
      {type === 'pedal' && <span className="dustbin-pedal" aria-hidden="true" />}
    </button>
  );
}
