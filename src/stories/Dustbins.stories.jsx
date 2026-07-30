import React from 'react';
import { DUSTBIN_BASKET_VARIANTS, DUSTBIN_TYPES, Dustbin } from '../Dustbin';

const TYPE_LABELS = {
  classic: ['Classic can', 'The familiar ribbed can, with a slightly crooked lid.'],
  pedal: ['Pedal pal', 'A soft, rounded kitchen bin with a tiny foot pedal.'],
  basket: ['Paper basket', 'An open wire basket that looks happiest under a desk.'],
  capsule: ['Space capsule', 'A plump little archive pod with a friendly face.'],
};

const BASKET_VARIANT_LABELS = {
  enamel: ['Enamel pop', 'Glossy, solid, and satisfyingly toy-like.'],
  'candy-dots': ['Candy dots', 'A handful of bubblegum spots wandered onto it.'],
  scallops: ['Party scallops', 'Soft bunting stripes for everyday celebrations.'],
  daisy: ['Daisy patch', 'A tiny flower makes desk duty less serious.'],
  sleepy: ['Sleepy keeper', 'Quietly snoozing between archived-note snacks.'],
  cat: ['Desk cat', 'Pointy ears and a tail-shaped swoop, naturally.'],
  starry: ['Starry night', 'A pocket-sized night sky in the active accent.'],
  waves: ['Wiggle waves', 'Chunky stripes with a cheerful pool-float rhythm.'],
  checker: ['Picnic check', 'A bold gingham-ish basket for paper scraps.'],
  confetti: ['Confetti tumble', 'A tiny celebration for every cleared canvas.'],
};

const meta = {
  title: 'Controls/Dustbins',
  component: Dustbin,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: 'One accessible archive control in four whimsical, dimensional silhouettes. Every treatment keeps the same name, hit area, focus behavior, and accent-token palette.',
      },
    },
  },
  argTypes: {
    type: { control: 'select', options: DUSTBIN_TYPES },
    basketVariant: { control: 'select', options: DUSTBIN_BASKET_VARIANTS },
    fill: { control: 'inline-radio', options: ['empty', 'full'] },
    bump: { control: 'boolean' },
    speed: { control: { type: 'range', min: 0.5, max: 2, step: 0.1 } },
  },
  args: {
    type: 'classic',
    basketVariant: 'enamel',
    fill: 'full',
    bump: false,
    speed: 1,
  },
};

export default meta;

export const Playground = {
  render: (args) => (
    <section className="storybook-section">
      <h2>Dustbin playground</h2>
      <p>Try another silhouette, empty the paper scraps, or trigger the arrival bounce.</p>
      <div className="dustbin-story-stage">
        <Dustbin {...args} className="dustbin--storybook" />
      </div>
    </section>
  ),
};

export const Silhouettes = {
  render: () => (
    <section className="storybook-section">
      <h2>Four little archive keepers</h2>
      <p>Each is built from the same CSS-and-HTML component and follows the active Storybook accent.</p>
      <div className="dustbin-story-grid">
        {DUSTBIN_TYPES.map((type) => (
          <article className="dustbin-story-card" key={type}>
            <div className="dustbin-story-pair">
              <div>
                <Dustbin type={type} fill="empty" className="dustbin--storybook" />
                <span>Just emptied</span>
              </div>
              <div>
                <Dustbin type={type} fill="full" className="dustbin--storybook" />
                <span>Ate some notes</span>
              </div>
            </div>
            <h3>{TYPE_LABELS[type][0]}</h3>
            <p>{TYPE_LABELS[type][1]}</p>
          </article>
        ))}
      </div>
    </section>
  ),
};

export const BasketCollection = {
  parameters: {
    docs: {
      description: {
        story: 'Ten solid-color basket treatments. Decoration is entirely presentational; each remains the same “Open archived notes” button.',
      },
    },
  },
  render: () => (
    <section className="storybook-section">
      <h2>Basket collection</h2>
      <p>Ten sturdier, more colorful paper baskets—each with its own small personality.</p>
      <div className="dustbin-basket-grid">
        {DUSTBIN_BASKET_VARIANTS.map((basketVariant) => (
          <article className="dustbin-basket-card" key={basketVariant}>
            <div className="dustbin-basket-plinth">
              <Dustbin
                type="basket"
                basketVariant={basketVariant}
                fill="empty"
                className="dustbin--storybook"
              />
            </div>
            <h3>{BASKET_VARIANT_LABELS[basketVariant][0]}</h3>
            <p>{BASKET_VARIANT_LABELS[basketVariant][1]}</p>
          </article>
        ))}
      </div>
    </section>
  ),
};

export const EnamelPopStates = {
  parameters: {
    docs: {
      description: {
        story: 'The solid Enamel Pop basket in its empty and note-filled states. Both remain the same archive control.',
      },
    },
  },
  render: () => (
    <section className="storybook-section">
      <h2>Enamel Pop — full and empty</h2>
      <p>The glossy solid-color treatment stays visible while colorful archived-note scraps peek out when full.</p>
      <div className="dustbin-enamel-states">
        <article>
          <div className="dustbin-basket-plinth">
            <Dustbin
              type="basket"
              basketVariant="enamel"
              fill="empty"
              className="dustbin--storybook"
            />
          </div>
          <h3>Empty</h3>
          <p>Freshly cleared and ready for the next note.</p>
        </article>
        <article>
          <div className="dustbin-basket-plinth">
            <Dustbin
              type="basket"
              basketVariant="enamel"
              fill="full"
              className="dustbin--storybook"
            />
          </div>
          <h3>Full</h3>
          <p>Colorful paper scraps gather inside the solid enamel body.</p>
        </article>
      </div>
    </section>
  ),
};

export const ArrivalBounce = {
  args: {
    bump: true,
  },
  render: () => (
    <section className="storybook-section">
      <h2>After snack wiggles</h2>
      <p>The same brief squash-and-bounce reaction adapts to every silhouette.</p>
      <div className="dustbin-story-line">
        {DUSTBIN_TYPES.map((type) => (
          <div key={type}>
            <Dustbin type={type} bump className="dustbin--storybook" />
            <span>{TYPE_LABELS[type][0]}</span>
          </div>
        ))}
      </div>
    </section>
  ),
};
