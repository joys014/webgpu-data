// packages/react/flexRender.js - Render helper for column/cell definitions (TanStack-compatible)
import { createElement } from 'react';

// Render a column def's header or cell — supports strings, functions, and React components
function flexRender(Comp, props) {
  if (!Comp) return null;

  if (typeof Comp === 'string' || typeof Comp === 'number') {
    return Comp;
  }

  if (typeof Comp === 'function') {
    // Could be a React component or a render function
    if (isReactComponent(Comp)) {
      return createElement(Comp, props);
    }
    return Comp(props);
  }

  return Comp;
}

// Heuristic: React components are functions with uppercase first letter or have $$typeof
function isReactComponent(fn) {
  return fn.prototype && fn.prototype.isReactComponent;
}

export { flexRender };
