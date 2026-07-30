import React from 'react';
import { EmptyBoardAction, NOTE_COLORS, NotePreview } from './catalog';

const meta = {
  title: 'Notes/Sticky note',
  parameters: {
    layout: 'fullscreen',
  },
  argTypes: {
    color: {
      control: 'select',
      options: NOTE_COLORS.map((color) => color.id),
    },
    state: {
      control: 'inline-radio',
      options: ['resting', 'editing', 'archived'],
    },
  },
};

export default meta;

export const Playground = {
  args: {
    color: 'sun',
    state: 'resting',
  },
  render: (args) => (
    <div className="storybook-stage">
      <NotePreview {...args} />
    </div>
  ),
};

export const ColorVariants = {
  render: () => (
    <section className="storybook-section">
      <h2>Color variants</h2>
      <div className="storybook-grid">
        {NOTE_COLORS.map((color) => (
          <div className="storybook-stage" key={color.id}>
            <NotePreview color={color.id} />
          </div>
        ))}
      </div>
    </section>
  ),
};

export const InteractionStates = {
  render: () => (
    <section className="storybook-section">
      <h2>Interaction states</h2>
      <div className="storybook-grid">
        {['resting', 'editing', 'archived'].map((state) => (
          <div className="storybook-stage" key={state}>
            <NotePreview state={state} />
          </div>
        ))}
      </div>
    </section>
  ),
};

export const EmptyCanvas = {
  render: () => (
    <div className="storybook-stage">
      <EmptyBoardAction />
    </div>
  ),
};
