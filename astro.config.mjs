// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { katexMacros } from './src/katex-macros.mjs';
import rehypeToolbox from './src/rehype-toolbox.mjs';
import webApp from './src/pwa/integration.mjs';

export default defineConfig({
  // Adresse der Seite auf GitHub Pages
  site: 'https://kamo23de.github.io',
  base: '/TheoInf',
  markdown: {
    remarkPlugins: [remarkMath],
    rehypePlugins: [[rehypeKatex, { macros: katexMacros, strict: (code) => (code === 'unknownSymbol' ? 'ignore' : 'warn') }], rehypeToolbox],
  },
  integrations: [
    starlight({
      title: { de: 'Theoretische Informatik', en: 'Theoretical Computer Science' },
      description: 'Interaktive Lernumgebung: Skript, Lernvideos, Lernkarten, Simulatoren, Übungen und Prüfungssimulation.',
      // Web-App für iPhone/iPad/Android: Icon, Manifest, Vollbild vom Home-Bildschirm (Service Worker: src/pwa/)
      logo: { src: './src/assets/app/logo.svg' },
      favicon: '/favicon.svg',
      head: [
        { tag: 'meta', attrs: { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' } },
        { tag: 'link', attrs: { rel: 'manifest', href: '/TheoInf/manifest.webmanifest' } },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/TheoInf/icons/apple-touch-icon.png' } },
        { tag: 'link', attrs: { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/TheoInf/icons/favicon-32.png' } },
        { tag: 'meta', attrs: { name: 'apple-mobile-web-app-capable', content: 'yes' } },
        { tag: 'meta', attrs: { name: 'mobile-web-app-capable', content: 'yes' } },
        { tag: 'meta', attrs: { name: 'apple-mobile-web-app-title', content: 'TheoInf' } },
        { tag: 'meta', attrs: { name: 'apple-mobile-web-app-status-bar-style', content: 'default' } },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#ffffff', media: '(prefers-color-scheme: light)' } },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#17181c', media: '(prefers-color-scheme: dark)' } },
        { tag: 'script', content: "if('serviceWorker' in navigator&&location.hostname!=='localhost')addEventListener('load',function(){navigator.serviceWorker.register('/TheoInf/sw.js',{scope:'/TheoInf/'}).catch(function(){})})" },
      ],
      defaultLocale: 'root',
      // Deutsch ist Standard (Adressen ohne Präfix), Englisch liegt unter /en/. Fehlt eine englische Seite,
      // zeigt Starlight dort den deutschen Inhalt mit einem Hinweis.
      locales: { root: { label: 'Deutsch', lang: 'de' }, en: { label: 'English', lang: 'en' } },
      social: [
        { icon: 'github', label: 'GitHub', href: 'https://github.com/kamo23de/TheoInf' },
      ],
      components: { Footer: './src/components/Footer.astro', Search: './src/components/Suche.astro', LanguageSelect: './src/components/SprachwahlLeer.astro' },
      customCss: ['katex/dist/katex.min.css', './src/styles/custom.css'],
      sidebar: [
        { label: 'Lernreise', translations: { en: 'Learning journey' }, slug: 'lernreise' },
        {
          label: 'Skript',
          translations: { en: 'Lecture notes' },
          items: [
            { label: 'Überblick', translations: { en: 'Overview' }, slug: 'skript' },
            { label: '1 Einführung', translations: { en: '1 Introduction' }, slug: 'skript/einfuehrung' },
            {
              label: '2 Grundlagen',
              translations: { en: '2 Mathematical foundations' },
              collapsed: false,
              items: [{ autogenerate: { directory: 'skript/grundlagen' } }],
            },
            {
              label: '3 Formale Sprachen',
              translations: { en: '3 Formal languages' },
              collapsed: false,
              items: [{ autogenerate: { directory: 'skript/formale-sprachen' } }],
            },
            {
              label: '4 Endliche Automaten',
              translations: { en: '4 Finite automata' },
              collapsed: false,
              items: [{ autogenerate: { directory: 'skript/endliche-automaten' } }],
            },
            {
              label: '5 Kontextfreie Sprachen',
              translations: { en: '5 Context-free languages' },
              collapsed: false,
              items: [{ autogenerate: { directory: 'skript/kontextfreie-sprachen' } }],
            },
            {
              label: '6 Turing-Maschinen',
              translations: { en: '6 Turing machines' },
              collapsed: false,
              items: [{ autogenerate: { directory: 'skript/turing-maschinen' } }],
            },
            {
              label: '7 Kontextsensitive und Typ-0-Sprachen',
              translations: { en: '7 Context-sensitive and type-0 languages' },
              collapsed: false,
              items: [{ autogenerate: { directory: 'skript/sprachklassen' } }],
            },
            {
              label: '8 Berechenbarkeit',
              translations: { en: '8 Computability' },
              collapsed: false,
              items: [{ autogenerate: { directory: 'skript/berechenbarkeit' } }],
            },
            {
              label: '9 Komplexität',
              translations: { en: '9 Complexity' },
              collapsed: false,
              items: [{ autogenerate: { directory: 'skript/komplexitaet' } }],
            },
          ],
        },
        { label: 'Lernkarten', translations: { en: 'Flashcards' }, items: [{ autogenerate: { directory: 'lernkarten' } }] },
        { label: 'Simulatoren', translations: { en: 'Simulators' }, items: [{ autogenerate: { directory: 'simulatoren' } }] },
        { label: 'Spielhalle', translations: { en: 'Arcade' }, items: [{ autogenerate: { directory: 'spielhalle' } }] },
        { label: 'Übungen', translations: { en: 'Exercises' }, items: [{ autogenerate: { directory: 'uebungen' } }] },
        { label: 'Prüfungssimulation', translations: { en: 'Oral exam practice' }, items: [{ autogenerate: { directory: 'pruefung' } }] },
        { label: 'KI-Zugang', translations: { en: 'AI access' }, slug: 'ki' },
        { label: 'Als App nutzen', translations: { en: 'Use as an app' }, slug: 'app' },
      ],
    }),
    // nach Starlight, damit der Suchindex (Pagefind) schon da ist
    webApp(),
  ],
});
