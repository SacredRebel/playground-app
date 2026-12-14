import {useEffect} from 'react';
import {Link, useLocation} from 'react-router-dom';
import {Page} from '@/components/kit/Page';
import {Button} from '@/components/ui/button';

// Any address Playground does not know: the house look, the frame, and two ways on.
// Compass art and the help link from Mark's visual-recovery branch (2026-12-05).
export default function NotFound() {
  const {pathname} = useLocation();
  useEffect(() => { console.warn('Playground: no page at', pathname); }, [pathname]);
  return (
    <Page emoji="🧭" eyebrow="Playground" title="This page does not exist" purpose="The link may be old or mistyped. Everything else in Playground is still here.">
      <svg viewBox="0 0 160 160" fill="none" focusable="false" aria-hidden="true" className="h-28 w-28 text-[var(--pg-accent)]">
        <circle cx="80" cy="80" r="63" stroke="currentColor" strokeWidth="1" opacity=".35" />
        <circle cx="80" cy="80" r="48" stroke="currentColor" strokeWidth="1" strokeDasharray="2 7" opacity=".65" />
        <path d="M80 17v14m0 98v14M17 80h14m98 0h14" stroke="currentColor" strokeWidth="1.5" />
        <path d="m105 55-16 34-34 16 16-34 34-16Z" fill="currentColor" opacity=".22" />
        <path d="m105 55-16 34-34 16 16-34 34-16Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="80" cy="80" r="4" fill="currentColor" />
      </svg>
      <nav className="flex flex-wrap gap-3" aria-label="Page recovery">
        <Button asChild><Link to="/">World</Link></Button>
        <Button asChild variant="outline"><Link to="/missions">Missions</Link></Button>
        <Button asChild variant="outline"><Link to="/explore">Explore</Link></Button>
        <Button asChild variant="outline"><Link to="/help">Get help</Link></Button>
      </nav>
    </Page>
  );
}
