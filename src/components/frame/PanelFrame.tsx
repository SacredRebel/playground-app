import type { MouseEvent, ReactNode } from 'react';

// Bare panel mode: no side menu, top bar, phone bar or footer; the page fills the panel.
// A link to another Playground page opens in a new tab, so the panel never turns into the full site.
export function PanelFrame({ children }: { children: ReactNode }) {
  function keepPanel(e: MouseEvent<HTMLDivElement>) {
    const a = (e.target as Element).closest('a');
    if (!a || a.target || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname === location.pathname) return;
    e.preventDefault();
    window.open(url.href, '_blank', 'noopener,noreferrer');
  }
  return <div id="pg-scroll" onClickCapture={keepPanel} className="pg-panel h-[100dvh] overflow-y-auto overflow-x-hidden px-3 py-3 sm:px-4">{children}</div>;
}
