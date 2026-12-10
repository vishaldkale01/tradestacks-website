import { defineConfig } from 'astro/config';
import focusableTables from './src/plugins/rehype-focusable-tables.mjs';
export default defineConfig({
  site: 'https://tradestacks.dev',
  output: 'static',
  markdown: { rehypePlugins: [focusableTables] },
  trailingSlash: 'always',
  build: { format: 'directory' }
});
