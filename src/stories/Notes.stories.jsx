import React from 'react';
import {
  EmptyBoardAction,
  NOTE_COLORS,
  NOTE_TREATMENTS,
  NotePreview,
} from './catalog';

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
    treatment: {
      control: 'select',
      options: NOTE_TREATMENTS.map((treatment) => treatment.id),
    },
  },
};

export default meta;

const treatmentGroups = {
  competition: {
    title: 'Competition-inspired directions',
    description: 'Ten original styles synthesized from collaborative-board and note-product conventions.',
  },
  physical: {
    title: 'Physical materials',
    description: 'Ten styles based on paper, film, ruling, adhesive, printing, and layered construction.',
  },
  playful: {
    title: 'Fun, whimsy, and real objects',
    description: 'Ten dimensional directions using molded forms, fruit, stationery, toys, and household objects.',
  },
  glass: {
    title: 'Glass sticky-note styles',
    description: 'Ten translucent material studies exploring refraction, frosting, tint, structure, and cast-glass detail.',
  },
  editorial: {
    title: 'Editorial and print',
    description: 'Five typeset, clipped, printed, and pressed-paper directions.',
  },
  textile: {
    title: 'Textiles and soft craft',
    description: 'Five woven, stitched, padded, and embroidered note surfaces.',
  },
  botanical: {
    title: 'Natural and botanical',
    description: 'Five organic silhouettes based on leaves, bark, petals, clay, and stone.',
  },
  'retro-tech': {
    title: 'Retro technology',
    description: 'Five styles shaped by obsolete screens, media, and interface hardware.',
  },
  architectural: {
    title: 'Spatial and architectural',
    description: 'Five structural directions using tiles, slabs, signs, canopies, and folded planes.',
  },
};

function TreatmentCollection({ group }) {
  const collection = NOTE_TREATMENTS.filter((treatment) => treatment.group === group);
  const details = treatmentGroups[group];

  return (
    <section className="storybook-section">
      <h2>{details.title}</h2>
      <p>{details.description}</p>
      <div className="storybook-grid storybook-note-treatment-grid">
        {collection.map((treatment, index) => (
          <figure className="storybook-note-treatment-card" key={treatment.id}>
            <div className="storybook-stage">
              <NotePreview
                color={NOTE_COLORS[index % NOTE_COLORS.length].id}
                treatment={treatment.id}
              />
            </div>
            <figcaption>{treatment.label}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

export const Playground = {
  args: {
    color: 'sun',
    state: 'resting',
    treatment: 'classic',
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

export const CandyTreatments = {
  parameters: {
    docs: {
      description: {
        story: 'Shared production styles exploring a more dimensional, candy-like sticky note. Classic remains the default.',
      },
    },
  },
  render: () => (
    <section className="storybook-section">
      <h2>Candy styles</h2>
      <p>Nine shapes, from the current paper note to glossy, crystalline, stretched, and sugar-coated directions.</p>
      <div className="storybook-grid storybook-note-treatment-grid">
        {NOTE_TREATMENTS.filter((treatment) => treatment.group === 'original').map((treatment, index) => (
          <figure className="storybook-note-treatment-card" key={treatment.id}>
            <div className="storybook-stage">
              <NotePreview
                color={NOTE_COLORS[index % NOTE_COLORS.length].id}
                treatment={treatment.id}
              />
            </div>
            <figcaption>{treatment.label}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  ),
};

export const AllTreatments = {
  render: () => (
    <section className="storybook-section storybook-section--wide">
      <h2>All sticky-note styles</h2>
      <p>Every production-selectable visual direction in one review gallery.</p>
      <div className="storybook-grid storybook-note-treatment-grid">
        {NOTE_TREATMENTS.map((treatment, index) => (
          <figure className="storybook-note-treatment-card" key={treatment.id}>
            <div className="storybook-stage">
              <NotePreview
                color={NOTE_COLORS[index % NOTE_COLORS.length].id}
                treatment={treatment.id}
              />
            </div>
            <figcaption>{treatment.label}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  ),
};

export const CompetitionInspired = {
  render: () => <TreatmentCollection group="competition" />,
};

export const PhysicalMaterials = {
  render: () => <TreatmentCollection group="physical" />,
};

export const PlayfulObjects = {
  render: () => <TreatmentCollection group="playful" />,
};

export const GlassSticky = {
  render: () => <TreatmentCollection group="glass" />,
};

export const EditorialPrint = {
  render: () => <TreatmentCollection group="editorial" />,
};

export const TextilesSoftCraft = {
  render: () => <TreatmentCollection group="textile" />,
};

export const NaturalBotanical = {
  render: () => <TreatmentCollection group="botanical" />,
};

export const RetroTechnology = {
  render: () => <TreatmentCollection group="retro-tech" />,
};

export const SpatialArchitectural = {
  render: () => <TreatmentCollection group="architectural" />,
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

export const ArchivedCrumple = {
  parameters: {
    docs: {
      description: {
        story: 'Archived notes keep their content readable but gain a subtle crumpled, discarded-paper texture.',
      },
    },
  },
  render: () => (
    <section className="storybook-section">
      <h2>Archived crumple</h2>
      <p>Each discarded note gets a deterministic crease pattern and slightly irregular silhouette.</p>
      <div className="storybook-grid">
        {NOTE_COLORS.map((color) => (
          <div className="storybook-stage" key={color.id}>
            <NotePreview state="archived" color={color.id} />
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
