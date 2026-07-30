import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppearanceMenu, CanvasTabs, ColorMenu } from './catalog';

describe('Storybook control examples', () => {
  it('selects a canvas and adds a new canvas', async () => {
    const user = userEvent.setup();
    render(<CanvasTabs />);

    await user.click(screen.getByRole('button', { name: 'Research' }));
    expect(screen.getByRole('button', { name: 'Research' })).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: 'New canvas' }));
    expect(screen.getByRole('button', { name: 'Untitled 3' })).toHaveAttribute('aria-pressed', 'true');
  });

  it.each(['filled', 'underline', 'outline'])('keeps one selection with the %s highlight', async (highlight) => {
    const user = userEvent.setup();
    render(<CanvasTabs highlight={highlight} />);

    await user.click(screen.getByRole('button', { name: 'Research' }));

    expect(screen.getAllByRole('button', { pressed: true })).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Research' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('updates the selected color from the dropdown menu', async () => {
    const user = userEvent.setup();
    render(<ColorMenu />);

    await user.click(screen.getByRole('button', { name: 'Choose note color: Yellow' }));
    await user.click(screen.getByRole('menuitem', { name: 'Blue' }));

    expect(screen.getByRole('button', { name: 'Choose note color: Blue' })).toBeInTheDocument();
  });

  it('updates archive motion speed from the appearance submenu', async () => {
    const user = userEvent.setup();
    render(<AppearanceMenu />);
    await user.click(screen.getByRole('button', { name: 'Choose accent color' }));
    const speed = screen.getByRole('menuitem', { name: /Archive speed Standard/ });
    speed.focus();
    await user.keyboard('{ArrowRight}');
    await user.click(screen.getByRole('menuitem', { name: 'Swift' }));
    await user.click(screen.getByRole('button', { name: 'Choose accent color' }));
    expect(screen.getByRole('menuitem', { name: /Archive speed Swift/ })).toBeInTheDocument();
  });
});
