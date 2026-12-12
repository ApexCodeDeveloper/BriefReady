import { useLayoutEffect } from 'react';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function getPageRoot(root) {
  const page = root.firstElementChild;
  return page && page.children.length > 1 ? page : root;
}

/**
 * Scroll-reveals the top-level sections of the current page.
 *
 * Elements marked with `data-reveal` are used when present, otherwise the
 * direct children of the page root are revealed. Elements already in view are
 * revealed immediately, the rest fade in as they scroll into the viewport.
 * Newly mounted content (e.g. after an async fetch) is picked up automatically.
 *
 * @param {import('react').RefObject<HTMLElement>} rootRef container around the routed page
 * @param {string} key changes whenever a new route is rendered
 */
export function useScrollReveal(rootRef, key) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia(REDUCED_MOTION_QUERY).matches;

    if (reducedMotion || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    const tracked = new Set();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0, rootMargin: '0px 0px -10% 0px' },
    );

    const reveal = () => {
      const container = getPageRoot(root);
      const explicit = container.querySelectorAll('[data-reveal]');
      let nodes;

      if (explicit.length) {
        nodes = Array.from(explicit);
      } else {
        nodes = [];
        Array.from(container.children).forEach((child) => {
          const kids = Array.from(child.children);
          // Reveal the inner blocks of grouped sections for a cascade effect,
          // otherwise reveal the section itself.
          if (kids.length >= 2 && kids.length <= 8) {
            nodes.push(...kids);
          } else {
            nodes.push(child);
          }
        });
      }

      nodes.forEach((node, index) => {
        if (tracked.has(node)) return;
        tracked.add(node);
        node.classList.add('reveal');
        node.style.setProperty('--reveal-delay', `${Math.min(index, 6) * 70}ms`);
        observer.observe(node);
      });
    };

    reveal();

    const mutations = new MutationObserver(reveal);
    mutations.observe(root, { childList: true, subtree: true });

    return () => {
      mutations.disconnect();
      observer.disconnect();
      tracked.forEach((node) => {
        node.classList.remove('reveal', 'is-visible');
        node.style.removeProperty('--reveal-delay');
      });
    };
  }, [rootRef, key]);
}
