import { useLayoutEffect, useRef } from 'react';

const focusable = 'button:not(:disabled), input:not(:disabled), a[href], [tabindex="0"]';

export default function Overlay({ id, title, children, onClose, className = '', returnTo }) {
  const panel = useRef(null);
  useLayoutEffect(() => {
    const el = panel.current;
    const previous = document.activeElement;
    (el.querySelector('[data-initial-focus]:not(:disabled)') || el).focus({ preventScroll: true });
    return () => {
      if (el.contains(document.activeElement) || document.activeElement === document.body) {
        requestAnimationFrame(() => {
          if (document.activeElement === document.body && previous instanceof HTMLElement) {
            const trigger = returnTo ? document.querySelector(returnTo) : previous;
            trigger?.focus({ preventScroll: true });
          }
        });
      }
    };
  }, [returnTo]);

  function keyboard(event) {
    if (event.key === 'Escape' && onClose) {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== 'Tab') return;
    const controls = [...panel.current.querySelectorAll(focusable)].filter(el => el.getClientRects().length);
    const target = document.activeElement;
    const edge = event.shiftKey ? controls[0] : controls.at(-1);
    if (target === edge || !controls.includes(target)) {
      event.preventDefault();
      ((event.shiftKey ? controls.at(-1) : controls[0]) || panel.current).focus();
    }
  }

  return (
    <div className="veil" id={id} onKeyDown={keyboard}>
      <div ref={panel} className={`sheet card ${className}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
        {children}
      </div>
    </div>
  );
}
