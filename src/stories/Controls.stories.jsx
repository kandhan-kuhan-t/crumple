import React from 'react';
import {
  AppearanceMenu,
  CanvasTabs,
  ColorMenu,
  DestructiveButton,
  IconButton,
  PrimaryButton,
  SecondaryButton,
  ThemeButton,
  TransferButton,
} from './catalog';

const meta = {
  title: 'Controls/Existing patterns',
  parameters: {
    layout: 'fullscreen',
  },
};

export default meta;

export const Buttons = {
  render: () => (
    <section className="storybook-section">
      <h2>Buttons</h2>
      <div className="storybook-row">
        <PrimaryButton />
        <SecondaryButton />
        <DestructiveButton />
        <IconButton />
        <IconButton label="Pinned note" pressed />
        <IconButton label="Unavailable action" disabled />
      </div>
    </section>
  ),
};

export const ThemeControls = {
  render: () => (
    <section className="storybook-section">
      <h2>Theme controls</h2>
      <p>The target theme is represented by a raised moon-and-stars or sun-and-brush emblem.</p>
      <div className="storybook-row">
        <ThemeButton mode="dark" />
        <ThemeButton mode="light" />
      </div>
    </section>
  ),
};

export const BoardTransferControls = {
  render: () => (
    <section className="storybook-section">
      <h2>Board transfer controls</h2>
      <p>Direct download and upload symbols make the backup direction clear while retaining the shared icon-button treatment.</p>
      <div className="storybook-row">
        <TransferButton direction="export" />
        <TransferButton direction="import" />
      </div>
    </section>
  ),
};

export const CanvasNavigation = {
  parameters: {
    docs: {
      description: {
        story: 'Invariant: exactly one canvas is selected; selecting a canvas changes only the highlight, and creating a canvas selects the appended item.',
      },
    },
  },
  render: () => (
    <section className="storybook-section">
      <h2>Canvas navigation</h2>
      <p>Choose a canvas or add one to review the selected and overflow states.</p>
      <CanvasTabs />
    </section>
  ),
};

export const CanvasNavigationHighlights = {
  parameters: {
    docs: {
      description: {
        story: 'All highlight styles retain the same button semantics, selection behavior, dimensions, and keyboard focus appearance. Pick the visual style without changing the interaction contract.',
      },
    },
  },
  render: () => (
    <section className="storybook-section">
      <h2>Canvas navigation — highlight styles</h2>
      <div className="storybook-variant-list">
        <div>
          <h3>Filled</h3>
          <CanvasTabs highlight="filled" />
        </div>
        <div>
          <h3>Underline</h3>
          <CanvasTabs highlight="underline" />
        </div>
        <div>
          <h3>Outline</h3>
          <CanvasTabs highlight="outline" />
        </div>
      </div>
    </section>
  ),
};

export const CanvasNavigationOverflow = {
  render: () => (
    <section className="storybook-section">
      <h2>Canvas navigation — overflow</h2>
      <p>Long labels preserve a single-line tab strip and expose the scroll affordance.</p>
      <CanvasTabs
        initialCanvases={[
          'Product direction',
          'Customer research',
          'Quarterly planning',
          'Ideas worth keeping',
          'Long-term experiments',
        ]}
        initialSelectedCanvas="Customer research"
        showScrollCue
      />
    </section>
  ),
};

export const DropdownMenu = {
  render: () => (
    <section className="storybook-section">
      <h2>Radix dropdown menu</h2>
      <p>Open the trigger to review focus, highlighted items, and color swatches.</p>
      <div className="storybook-menu-stage">
        <ColorMenu />
      </div>
    </section>
  ),
};

export const ArchiveMotionSpeed = {
  render: () => (
    <section className="storybook-section">
      <h2>Archive motion speed</h2>
      <p>Relaxed, Standard, and Swift alter playback rate while preserving the same fixed-step physics.</p>
      <div className="storybook-menu-stage">
        <AppearanceMenu />
      </div>
    </section>
  ),
};
