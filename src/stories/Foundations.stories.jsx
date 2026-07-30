import React from 'react';
import { MarkdownView } from '../App';
import { ACCENTS, NOTE_COLORS, sampleMarkdown } from './catalog';

const meta = {
  title: 'Foundations/Visual language',
  parameters: {
    layout: 'fullscreen',
  },
};

export default meta;

export const NoteColors = {
  render: () => (
    <section className="storybook-section">
      <h2>Sticky-note colors</h2>
      <p>Content surfaces use this fixed five-color set.</p>
      <div className="storybook-grid">
        {NOTE_COLORS.map((color) => (
          <div
            className="storybook-swatch"
            key={color.id}
            style={{ background: color.value }}
          >
            <strong>{color.label}</strong>
            <code>{color.value}</code>
          </div>
        ))}
      </div>
    </section>
  ),
};

export const AccentColors = {
  render: () => (
    <section className="storybook-section">
      <h2>Accent colors</h2>
      <p>Accent colors drive selected, focus, primary-action, and menu states.</p>
      <div className="storybook-grid">
        {ACCENTS.map((accent) => (
          <div
            className="storybook-swatch"
            key={accent.id}
            style={{ background: accent.soft, borderColor: accent.value }}
          >
            <span
              aria-hidden="true"
              style={{ width: 32, height: 32, borderRadius: 8, background: accent.value }}
            />
            <strong>{accent.label}</strong>
            <code>{accent.value}</code>
          </div>
        ))}
      </div>
    </section>
  ),
};

export const MarkdownTypography = {
  render: () => (
    <section className="storybook-section">
      <h2>Markdown typography</h2>
      <div className="storybook-stage">
        <article className="note note-sun" style={{ left: 24, top: 24 }}>
          <MarkdownView source={`${sampleMarkdown}\n\n\`inline code\``} onEdit={() => {}} />
        </article>
      </div>
    </section>
  ),
};
