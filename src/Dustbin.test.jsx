import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DUSTBIN_BASKET_VARIANTS, DUSTBIN_TYPES, Dustbin } from './Dustbin';

describe('Dustbin', () => {
  it.each(DUSTBIN_TYPES)('keeps the %s variant as the same archive control', async (type) => {
    const user = userEvent.setup();
    const onOpenArchive = vi.fn();
    render(<Dustbin type={type} onOpenArchive={onOpenArchive} />);

    const control = screen.getByRole('button', { name: 'Open archived notes' });
    if (type === 'classic') {
      expect(control).toHaveClass('dustbin');
      expect(control).not.toHaveClass('dustbin--classic');
    } else {
      expect(control).toHaveClass(`dustbin--${type}`);
    }
    await user.click(control);
    expect(onOpenArchive).toHaveBeenCalledOnce();
  });

  it('exposes full and empty presentations without adding readable decoration', () => {
    const { rerender } = render(<Dustbin fill="empty" />);
    const control = screen.getByRole('button', { name: 'Open archived notes' });
    expect(control).toHaveClass('dustbin--empty');
    expect(control).toHaveTextContent('');

    rerender(<Dustbin fill="full" />);
    expect(control).not.toHaveClass('dustbin--full');
    expect(control).toHaveTextContent('');
  });

  it.each(DUSTBIN_BASKET_VARIANTS)('exposes the %s basket as presentational styling', (basketVariant) => {
    render(<Dustbin type="basket" basketVariant={basketVariant} />);
    const control = screen.getByRole('button', { name: 'Open archived notes' });
    expect(control).toHaveClass(`dustbin--basket-${basketVariant}`);
    expect(control).toHaveTextContent('');
  });

  it('shows three decorative crumpled paper balls only in a full basket', () => {
    const { container, rerender } = render(<Dustbin type="basket" fill="full" />);
    expect(container.querySelectorAll('.dustbin-crumple')).toHaveLength(3);
    expect(container.querySelector('.dustbin-crumples')).toBeVisible();

    rerender(<Dustbin type="basket" fill="empty" />);
    expect(container.querySelector('.dustbin-crumples')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open archived notes' })).toHaveTextContent('');
  });
});
