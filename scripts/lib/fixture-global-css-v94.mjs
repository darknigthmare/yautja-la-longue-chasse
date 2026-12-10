import postcss from 'postcss';

/** These esbuild-only fixtures already omit Tailwind generation. Keep every
 * authored CSS rule while removing its build-only import/source declarations;
 * the production stylesheet still goes through the real Tailwind compiler. */
export function fixtureGlobalCssV94(css) {
  const root=postcss.parse(css);
  for(const node of [...root.nodes]) {
    if(node.type!=='atrule')continue;
    if(node.name==='source'||(node.name==='import'&&/^(["'])tailwindcss\1(?:\s+source\(none\))?\s*$/.test(node.params)))node.remove();
  }
  return root.toString();
}
