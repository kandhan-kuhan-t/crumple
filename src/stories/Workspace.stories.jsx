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
    theme: { ...DEFAULT_THEME, accent: 'indigo' },
  }],
  selectedCanvas: 'default',
};

function SeededWorkspace({ background = 'classic' }) {
  useState(() => {
    const state = structuredClone(storyBoard);
    state.canvases[0].theme.background = background;
    useBoard.setState(state);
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

export const CorkboardWorkspace = {
  render: () => <SeededWorkspace background="cork-board" />,
};

export const LinenWorkspace = {
  render: () => <SeededWorkspace background="linen-board" />,
};

export const GridPaperWorkspace = {
  render: () => <SeededWorkspace background="grid-paper" />,
};

export const GreenBoardWorkspace = {
  render: () => <SeededWorkspace background="green-board" />,
};
