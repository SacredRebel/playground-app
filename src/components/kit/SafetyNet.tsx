import {Component, type ErrorInfo, type ReactNode} from 'react';
import {Link} from 'react-router-dom';
import {Button} from '../ui/button';
import {Page} from './Page';
import {isStaleChunk, reloadOnceForNewRelease} from '../../lib/release-reload';

// The crash safety net: if a page fails while drawing, show the crash screen instead of a blank window.
// `resetKey` (the address) clears it, so moving to another page always tries again.
export class SafetyNet extends Component<{resetKey?: string; fallback: (retry: () => void) => ReactNode; children: ReactNode}, {failed: boolean}> {
  state = {failed: false};
  static getDerivedStateFromError() { return {failed: true}; }
  componentDidCatch(error: Error, info: ErrorInfo) { if (isStaleChunk(error) && reloadOnceForNewRelease()) return; console.error('Playground: a page crashed', error, info.componentStack); }
  componentDidUpdate(prev: {resetKey?: string}) { if (this.state.failed && prev.resetKey !== this.props.resetKey) this.setState({failed: false}); }
  retry = () => this.setState({failed: false});
  render() { return this.state.failed ? this.props.fallback(this.retry) : this.props.children; }
}

// Inside the app: the header and menu stay, the page says what happened and offers two ways on.
export function CrashScreen({onRetry}: {onRetry: () => void}) {
  return (
    <Page emoji="🌱" eyebrow="Playground" title="Something went wrong on this page" purpose="The rest of Playground still works. Try the page again, or go back Home.">
      <div className="flex flex-wrap gap-3">
        <Button onClick={onRetry}>Try again</Button>
        <Button asChild variant="outline"><Link to="/">Go Home</Link></Button>
      </div>
    </Page>
  );
}

// Last line of defence, outside the router and the theme: plain, but never a blank window.
export function BareCrashScreen() {
  return (
    <div role="alert" className="grid min-h-screen place-items-center bg-[#0a0f1d] px-6 text-center text-[#f7e7c1]">
      <div className="max-w-md space-y-4">
        <p className="text-3xl" aria-hidden>🌱</p>
        <h1 className="text-2xl font-semibold" style={{fontFamily: 'var(--pg-heading-font)'}}>Something went wrong</h1>
        <p className="text-[#f7e7c1]/80">Playground could not start. Reloading usually fixes it.</p>
        <a href="/" className="inline-flex min-h-11 items-center rounded-full bg-[#d8b36a] px-6 font-medium text-[#14100a]">Reload Playground</a>
      </div>
    </div>
  );
}
