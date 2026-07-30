/** @type { import('@storybook/react-vite').StorybookConfig } */
const config = {
  stories: [
    '../src/**/*.mdx',
    '../src/**/*.stories.@(js|jsx)',
  ],
  addons: [
    '@storybook/addon-docs',
    '@storybook/addon-a11y',
  ],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  staticDirs: ['../public'],
  docs: {
    defaultName: 'Documentation',
  },
  viteFinal: async (viteConfig) => ({
    ...viteConfig,
    // The production PWA plugin owns the application build. Storybook is an
    // independent review catalog and must not generate or precache an app
    // service worker.
    plugins: viteConfig.plugins
      ?.flat(Infinity)
      .filter((plugin) => !/pwa/i.test(plugin?.name ?? '')),
  }),
};

export default config;
