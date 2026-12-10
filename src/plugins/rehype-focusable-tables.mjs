/** Keep Markdown tables keyboard-scrollable, including without JavaScript. */
export default function focusableTables() {
  return (tree) => {
    function visit(node) {
      if (node.type === 'element' && node.tagName === 'table') {
        node.properties ??= {};
        node.properties.tabIndex = 0;
      }
      node.children?.forEach(visit);
    }
    visit(tree);
  };
}
