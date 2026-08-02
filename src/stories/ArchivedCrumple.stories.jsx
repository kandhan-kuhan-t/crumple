import React from 'react';
import { ArchivedNoteCrumple } from '../ArchivedNoteCrumple';
import { ARCHIVED_CRUMPLE_DEFAULTS } from '../archivedCrumpleParams';
import { MarkdownView } from '../App';
import { NOTE_COLORS, sampleMarkdown } from './catalog';

const meta = {
  title: 'Notes/Archived crumple spike',
  parameters: {
    layout: 'centered',
    backgrounds: {
      default: 'archive',
      values: [
        { name: 'archive', value: '#f3f1ec' },
      ],
    },
  },
  argTypes: {
    color: {
      control: 'select',
      options: NOTE_COLORS.map((entry) => entry.id),
    },
    crumples: { control: { type: 'range', min: 0, max: 1, step: 0.01 } },
    crumpleSize: { control: { type: 'range', min: 0.01, max: 1, step: 0.01 } },
    folds: { control: { type: 'range', min: 0, max: 1, step: 0.01 } },
    foldCount: { control: { type: 'range', min: 1, max: 15, step: 1 } },
    fiber: { control: { type: 'range', min: 0, max: 1, step: 0.01 } },
    fiberSize: { control: { type: 'range', min: 0.01, max: 1, step: 0.01 } },
    roughness: { control: { type: 'range', min: 0, max: 1, step: 0.01 } },
    contrast: { control: { type: 'range', min: 0, max: 1, step: 0.01 } },
    drops: { control: { type: 'range', min: 0, max: 1, step: 0.01 } },
    scale: { control: { type: 'range', min: 0.5, max: 4, step: 0.01 } },
    seed: { control: { type: 'range', min: 0, max: 1000, step: 0.1 } },
  },
};

export default meta;

const surfaceByColor = {
  sun: '#ffec99',
  blush: '#ffc6c0',
  sky: '#bce5fa',
  mint: '#c8ebcd',
  lilac: '#dbcafa',
};

function ArchivedCrumplePreview({
  color = 'sun',
  content = sampleMarkdown,
  seed = 'storybook-archived-note',
  ...shaderParams
}) {
  const surfaceColor = surfaceByColor[color] ?? surfaceByColor.sun;
  return (
    <ArchivedNoteCrumple
      as="article"
      className="archived-note"
      style={{ position: 'relative', width: 300 }}
      seed={seed}
      surfaceColor={surfaceColor}
      captureKey={`${seed}:${content}:${color}`}
      shaderParams={shaderParams}
    >
      <div className={`note note-${color}`}>
        <header className="note-bar">
          <span>Archived note</span>
        </header>
        <div className="archived-note-body">
          <MarkdownView source={content} onEdit={() => {}} />
        </div>
      </div>
    </ArchivedNoteCrumple>
  );
}

export const DirectionTest = {
  args: {
    color: 'sun',
    content: `# Groceries

- Milk
- Eggs
- Bread
- Coffee

Call Sarah!`,
    seed: 'storybook-archived-note',
    ...ARCHIVED_CRUMPLE_DEFAULTS,
  },
  render: (args) => <ArchivedCrumplePreview {...args} />,
};

export const GroceryListReference = {
  args: {
    ...DirectionTest.args,
    content: `GROCERIES - MILK, EGGS, BREAD, COFFEE!

Call Sarah!`,
  },
  render: DirectionTest.render,
};
