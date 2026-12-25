const path = require('path');

module.exports = {
  title: 'Joern Query Database',
  tagline: 'The central query database for the code analysis platform Joern',
  url: 'https://queries.github.io/',
  baseUrl: '/',
  onBrokenLinks: 'throw',
  markdown: {
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
  },
  favicon: 'img/favicon.ico',
  organizationName: 'joernio',
  projectName: 'query-database-website',
  themeConfig: {
    navbar: {
      title: 'Joern Query Database',
      items: [],
    },
    colorMode: {
      defaultMode: 'light',
      disableSwitch: true,
      respectPrefersColorScheme: false,
    },
    footer: {
      style: 'dark',
      links: [],
      copyright:  `Copyright © ${new Date().getFullYear()} The Joern Team.`,
    },
  },
  plugins: [
    path.resolve(__dirname, 'plugins/staticcode')
  ],
  presets: [
    [
      '@docusaurus/preset-classic',
      {
        docs: {
          sidebarPath: require.resolve('./sidebars.js'),
        },
        blog: {
          showReadingTime: false,
        },
        theme: {
          customCss: require.resolve('./src/css/custom.css'),
        },
      },
    ],
  ],
};
