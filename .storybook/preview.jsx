import React from 'react';
import '../src/styles.css';
import '../src/noteTreatments.css';
import './preview.css';

const themes = {
  light: {
    '--canvas': '#f3f1ec',
    '--ink': '#242424',
    '--chrome': '#ffffff',
  },
  dark: {
    '--canvas': '#20201f',
    '--ink': '#f6f5f2',
    '--chrome': '#2b2b2a',
  },
};

const accents = {
  indigo: {
    '--accent': '#4f46e5',
    '--accent-strong': '#3730a3',
    '--accent-soft': '#e0e7ff',
    '--accent-contrast': '#ffffff',
  },
  coral: {
    '--accent': '#e85d4a',
    '--accent-strong': '#b83e31',
    '--accent-soft': '#ffe0da',
    '--accent-contrast': '#ffffff',
  },
  forest: {
    '--accent': '#27835c',
    '--accent-strong': '#176344',
    '--accent-soft': '#d9f3e6',
    '--accent-contrast': '#ffffff',
  },
  amber: {
    '--accent': '#c97900',
    '--accent-strong': '#945600',
    '--accent-soft': '#ffedc2',
    '--accent-contrast': '#ffffff',
  },
  plum: {
    '--accent': '#8c4ab7',
    '--accent-strong': '#66328a',
    '--accent-soft': '#f1ddff',
    '--accent-contrast': '#ffffff',
  },
};

const preview = {
  globalTypes: {
    theme: {
      description: 'Stickstick application theme',
      toolbar: {
        icon: 'paintbrush',
        items: ['light', 'dark'],
      },
    },
    accent: {
      description: 'Stickstick accent palette',
      toolbar: {
        icon: 'circlehollow',
        items: ['indigo', 'coral', 'forest', 'amber', 'plum'],
      },
    },
  },
  initialGlobals: {
    theme: 'light',
    accent: 'indigo',
  },
  decorators: [
    (Story, context) => {
      const theme = themes[context.globals.theme] ?? themes.light;
      const accent = accents[context.globals.accent] ?? accents.indigo;
      return (
        <div
          className="storybook-canvas"
          data-theme={context.globals.theme}
          style={{ ...theme, ...accent }}
        >
          <Story />
        </div>
      );
    },
  ],
  parameters: {
    actions: { argTypesRegex: '^on[A-Z].*' },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    options: {
      storySort: {
        order: ['Introduction', 'Foundations', 'Controls', ['Existing patterns', 'Dustbins'], 'Notes', 'Workspace'],
      },
    },
    a11y: {
      test: 'todo',
    },
  },
  tags: ['autodocs'],
};

export default preview;
