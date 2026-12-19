import { defineConfig } from 'astro/config';
// Give keyboard users access to horizontally scrolling Markdown tables.
function focusTables() {
  function visit(node) {
    if (node.tagName === 'table') node.properties.tabIndex = 0;
    node.children?.forEach(visit);
  }
  return visit;
}

export default defineConfig({
  markdown: { rehypePlugins: [focusTables] },
  site: 'https://tradestacks.dev',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' }
});
