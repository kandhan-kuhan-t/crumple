import React, { forwardRef, useCallback, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useFocusWithin } from 'react-aria/useFocusWithin';
import { useHover } from 'react-aria/useHover';
import { mergeProps } from 'react-aria/mergeProps';
import { useOverlayPosition } from '@react-aria/overlays';

function ActionTooltip({ isOpen, label, triggerRef }) {
  const tooltipRef = useRef(null);
  const { overlayProps } = useOverlayPosition({
    targetRef: triggerRef,
    overlayRef: tooltipRef,
    isOpen,
    placement: 'bottom',
    offset: 8,
  });

  if (!isOpen) return null;

  return createPortal(
    <div {...overlayProps} ref={tooltipRef} className="action-tooltip" role="tooltip">{label}</div>,
    document.body,
  );
}

export const Button = forwardRef(function Button({
  variant = 'default',
  className = '',
  children,
  type = 'button',
  ...props
}, ref) {
  const buttonRef = useRef(null);
  const setButtonRef = useCallback((node) => {
    buttonRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  }, [ref]);
  const [isHovered, setHovered] = useState(false);
  const [isFocusWithin, setFocusWithin] = useState(false);
  const actionName = variant === 'icon' && typeof props['aria-label'] === 'string'
    ? props['aria-label']
    : null;
  const { hoverProps } = useHover({
    isDisabled: Boolean(props.disabled),
    onHoverChange: setHovered,
  });
  const { focusWithinProps } = useFocusWithin({
    isDisabled: Boolean(props.disabled),
    onFocusWithinChange: setFocusWithin,
  });
  const tooltipEvents = {
    onMouseEnter: () => setHovered(true),
    onMouseLeave: () => setHovered(false),
    onFocus: () => setFocusWithin(true),
    onBlur: () => setFocusWithin(false),
  };
  const button = (
    <button
      ref={setButtonRef}
      className={`button button--${variant} ${className}`.trim()}
      type={type}
      {...(actionName ? mergeProps(props, hoverProps, focusWithinProps, tooltipEvents) : props)}
    >
      {children}
    </button>
  );

  if (!actionName) return button;

  return <>{button}<ActionTooltip isOpen={isHovered || isFocusWithin} label={actionName} triggerRef={buttonRef} /></>;
});
