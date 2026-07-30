import React, { useState } from 'react';
import { App } from '../App';
import { DEFAULT_THEME, useBoard } from '../store';
import { sampleMarkdown } from './catalog';

const storyBoard = {
  canvases: [{
    id: 'default',
    name: 'Product',
    notes: [
      {
        id: 'direction',
        content: sampleMarkdown,
        color: 'sun',
        x: 90,
        y: 130,
        pinned: true,
        updatedAt: 1,
        history: { undo: [], redo: [] },
      },
      {
        id: 'research',
        content: '# Research\n\n- Interview notes\n- Interaction references\n- Accessibility review',
        color: 'sky',
        x: 440,
        y: 230,
        pinned: true,
        updatedAt: 1,
        history: { undo: [], redo: [] },
      },
    ],
  }],
  selectedCanvas: 'default',
  theme: { ...DEFAULT_THEME, accent: 'indigo' },
};

function SeededWorkspace() {
  useState(() => {
    useBoard.setState(structuredClone(storyBoard));
  });
  return <App />;
}

const meta = {
  title: 'Workspace/Assembled app',
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: 'The actual application assembled from the current production implementation.',
      },
    },
  },
};

export default meta;

export const DefaultWorkspace = {
  render: () => <SeededWorkspace />,
};
