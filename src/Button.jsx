import React, { forwardRef } from 'react';
import { Button as AriaButton, Tooltip, TooltipTrigger } from 'react-aria-components';

export const Button = forwardRef(function Button({
  variant = 'default',
  className = '',
  children,
  type = 'button',
  ...props
}, ref) {
  const button = (
    <AriaButton
      ref={ref}
      className={`button button--${variant} ${className}`.trim()}
      type={type}
      {...props}
    >
      {children}
    </AriaButton>
  );

  const actionName = variant === 'icon' && typeof props['aria-label'] === 'string'
    ? props['aria-label']
    : null;

  if (!actionName) return button;

  return (
    <TooltipTrigger isDisabled={props.disabled} delay={700} closeDelay={100}>
      {button}
      <Tooltip className="action-tooltip" offset={8}>{actionName}</Tooltip>
    </TooltipTrigger>
  );
});
