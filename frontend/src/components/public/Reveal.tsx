import { createElement } from 'react';

/**
 * Subtle fade-up on scroll. No client JS: a tiny inline script in the root layout (REVEAL_SCRIPT)
 * adds `.is-visible` via IntersectionObserver as soon as the HTML is parsed, so content never waits
 * for hydration. Reduced-motion users and no-JS visitors see everything immediately (see custom.scss).
 */
export default function Reveal({
  children,
  delay = 0,
  className,
  y = 24,
  as = 'div',
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  y?: number;
  as?: 'div' | 'section' | 'li' | 'article';
}) {
  return createElement(
    as,
    {
      className: `reveal${className ? ` ${className}` : ''}`,
      style: { '--reveal-y': `${y}px`, '--reveal-delay': `${delay}s` } as React.CSSProperties,
      // The inline script adds `is-visible` before React hydrates; that is expected.
      suppressHydrationWarning: true,
    },
    children,
  );
}

/** Observes `.reveal` elements (including ones added later by client components). */
export const REVEAL_SCRIPT = `(function(){var d=document;if(!('IntersectionObserver' in window)){d.documentElement.classList.add('no-io');return}var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('is-visible');io.unobserve(e.target)}})},{rootMargin:'0px 0px -60px 0px'});function scan(r){if(r.classList&&r.classList.contains('reveal')&&!r.classList.contains('is-visible'))io.observe(r);if(r.querySelectorAll)r.querySelectorAll('.reveal:not(.is-visible)').forEach(function(el){io.observe(el)})}scan(d);new MutationObserver(function(ms){ms.forEach(function(m){m.addedNodes.forEach(function(n){if(n.nodeType===1)scan(n)})})}).observe(d.body,{childList:true,subtree:true})})();`;
