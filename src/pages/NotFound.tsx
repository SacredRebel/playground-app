import * as React from 'react';
import { Link } from 'react-router-dom';
import './not-found.css';

// Focus the recovery heading on entry without making it a tab stop.
const focusHeading = (node: HTMLHeadingElement | null) => node?.focus({ preventScroll: true });

const NotFound = () => (
  <main className="pg-recovery" aria-labelledby="recovery-heading">
    <div className="pg-recovery__panel">
      <div className="pg-recovery__art" aria-hidden="true">
        <svg viewBox="0 0 160 160" fill="none" focusable="false">
          <circle cx="80" cy="80" r="63" stroke="currentColor" strokeWidth="1" opacity=".35" />
          <circle cx="80" cy="80" r="48" stroke="currentColor" strokeWidth="1" strokeDasharray="2 7" opacity=".65" />
          <path d="M80 17v14m0 98v14M17 80h14m98 0h14" stroke="currentColor" strokeWidth="1.5" />
          <path d="m105 55-16 34-34 16 16-34 34-16Z" fill="currentColor" opacity=".22" />
          <path d="m105 55-16 34-34 16 16-34 34-16Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="80" cy="80" r="4" fill="currentColor" />
        </svg>
      </div>
      <div className="pg-recovery__copy">
        <p className="pg-recovery__eyebrow">Playground · 404</p>
        <h1 id="recovery-heading" tabIndex={-1} ref={focusHeading}>This path ends here.</h1>
        <p className="pg-recovery__description">The page may have moved, or the link may be incomplete. Return to your globe or explore other worlds.</p>
        <nav className="pg-recovery__actions" aria-label="Page recovery">
          <Link className="pg-recovery__primary" to="/">Return to globe <span aria-hidden="true">→</span></Link>
          <Link className="pg-recovery__secondary" to="/explore">Explore worlds</Link>
          <Link className="pg-recovery__help" to="/help">Get help</Link>
        </nav>
      </div>
    </div>
  </main>
);

export default NotFound;
