// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { katexMacros } from './src/katex-macros.mjs';

export default defineConfig({
  // Adresse der Seite auf GitHub Pages
  site: 'https://kamo23de.github.io',
  base: '/TheoInf',
  markdown: {
    remarkPlugins: [remarkMath],
    rehypePlugins: [[rehypeKatex, { macros: katexMacros, strict: (code) => (code === 'unknownSymbol' ? 'ignore' : 'warn') }]],
  },
  integrations: [
    starlight({
      title: 'Theoretische Informatik',
      description: 'Interaktive Lernumgebung: Skript, Lernvideos, Lernkarten, Simulatoren, Übungen und Prüfungssimulation.',
      defaultLocale: 'root',
      locales: { root: { label: 'Deutsch', lang: 'de' } },
      social: [
        { icon: 'github', label: 'GitHub', href: 'https://github.com/kamo23de/TheoInf' },
      ],
      components: { Footer: './src/components/Footer.astro', Search: './src/components/Suche.astro' },
      customCss: ['katex/dist/katex.min.css', './src/styles/custom.css'],
      sidebar: [
        {
          label: 'Skript',
          items: [
            { label: 'Überblick', link: '/skript/' },
            { label: '1 Einführung', link: '/skript/einfuehrung/' },
            {
              label: '2 Grundlagen',
              collapsed: false,
              items: [{ autogenerate: { directory: 'skript/grundlagen' } }],
            },
            {
              label: '3 Formale Sprachen',
              collapsed: false,
              items: [{ autogenerate: { directory: 'skript/formale-sprachen' } }],
            },
            {
              label: '4 Endliche Automaten',
              collapsed: false,
              items: [{ autogenerate: { directory: 'skript/endliche-automaten' } }],
            },
            {
              label: '5 Kontextfreie Sprachen',
              collapsed: false,
              items: [{ autogenerate: { directory: 'skript/kontextfreie-sprachen' } }],
            },
            {
              label: '6 Turing-Maschinen',
              collapsed: false,
              items: [{ autogenerate: { directory: 'skript/turing-maschinen' } }],
            },
            {
              label: '7 Kontextsensitive und Typ-0-Sprachen',
              collapsed: false,
              items: [{ autogenerate: { directory: 'skript/sprachklassen' } }],
            },
            {
              label: '8 Berechenbarkeit',
              collapsed: false,
              items: [{ autogenerate: { directory: 'skript/berechenbarkeit' } }],
            },
          ],
        },
        { label: 'Lernkarten', items: [{ autogenerate: { directory: 'lernkarten' } }] },
        { label: 'Simulatoren', items: [{ autogenerate: { directory: 'simulatoren' } }] },
        { label: 'Übungen', items: [{ autogenerate: { directory: 'uebungen' } }] },
        { label: 'Prüfungssimulation', items: [{ autogenerate: { directory: 'pruefung' } }] },
      ],
    }),
  ],
});
