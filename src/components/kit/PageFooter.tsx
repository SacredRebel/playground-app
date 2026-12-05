import {Link, useLocation} from 'react-router-dom';
import {ArrowRight} from 'lucide-react';
import {footerLinks, nextStepFor} from '../../lib/playground/navigation';
import {Glyph} from '../theme/Glyph';

// The bottom of every page: one next step, then help and privacy.
// The globe home, a community map and the Projects canvas fill the screen and keep their own view.
export function PageFooter() {
  const {pathname} = useLocation();
  if (pathname === '/' || pathname.startsWith('/node/') || pathname.startsWith('/enter/') || pathname === '/projects') return null;
  const next = nextStepFor(pathname);
  return (
    <footer className="mx-auto max-w-6xl space-y-4 px-4 pb-24 text-[var(--pg-text)]">
      {next && (
        <Link to={next.to} data-next-step
          className="group flex min-h-16 items-center justify-between gap-4 rounded-[2rem] border border-[color-mix(in_srgb,var(--pg-accent)_45%,transparent)] bg-[color-mix(in_srgb,var(--pg-card)_86%,transparent)] px-6 py-4 shadow-[0_0_40px_-16px_color-mix(in_srgb,var(--pg-accent)_50%,transparent)] outline-none transition hover:border-[var(--pg-accent)] focus-visible:ring-2 focus-visible:ring-[var(--pg-accent)]">
          <span className="min-w-0">
            <span className="block text-xs uppercase tracking-[.2em] text-[color-mix(in_srgb,var(--pg-accent)_85%,transparent)]">Next step</span>
            <span className="mt-0.5 flex items-center gap-2 text-lg font-semibold" style={{fontFamily: 'var(--pg-heading-font)'}}><span aria-hidden><Glyph e={next.emoji}/></span>{next.label}</span>
          </span>
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--pg-accent)] text-[var(--pg-on-accent)] transition group-hover:translate-x-0.5" aria-hidden><ArrowRight className="h-5 w-5"/></span>
        </Link>
      )}
      <nav aria-label="Help" className="flex flex-wrap justify-center gap-x-2 text-sm">
        {footerLinks.map(l => <Link key={l.path} to={l.path} className="inline-flex min-h-11 items-center rounded-full px-3 text-[color-mix(in_srgb,var(--pg-text)_70%,transparent)] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--pg-accent)]">{l.label}</Link>)}
      </nav>
    </footer>
  );
}
