import {Component, useState, type ErrorInfo, type ReactNode} from 'react';
import {SeedOfLife} from './Status';

// Can this browser draw 3D at all? Some school, work and older computers have WebGL switched off. Checked once.
let known: boolean | null = null;
export function webglAvailable(): boolean {
  if (known !== null) return known;
  try {
    const c = document.createElement('canvas');
    known = Boolean(c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl'));
  } catch { known = false; }
  return known;
}

// What shows instead of a 3D view that cannot run: what happened, that the rest of the page still works, and a way on.
export function NoScene({what, children, className = ''}: {what: string; children?: ReactNode; className?: string}) {
  return (
    <div role="status" className={'grid h-full min-h-48 place-items-center rounded-3xl border border-dashed border-[color-mix(in_srgb,var(--pg-accent)_45%,transparent)] bg-[var(--pg-card)] p-6 text-center ' + className}>
      <div className="max-w-sm space-y-2">
        <SeedOfLife className="mx-auto h-12 w-12 text-[var(--pg-accent)]"/>
        <p className="font-semibold">{what} needs 3D graphics, which this browser has switched off.</p>
        <p className="text-sm text-muted-foreground">The rest of this page still works. On another browser or device with 3D (WebGL) turned on, it will show here.</p>
        {children}
      </div>
    </div>
  );
}

class Boundary extends Component<{fallback: ReactNode; children: ReactNode}, {failed: boolean}> {
  state = {failed: false};
  static getDerivedStateFromError() { return {failed: true}; }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error('Playground: a 3D view could not start', error, info.componentStack); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

// Wrap a 3D view so it can never take the whole page down: without WebGL, or if the scene fails to start,
// only this box shows the NoScene message and the page around it keeps working.
export function SceneSafe({what, fallback, children}: {what: string; fallback?: ReactNode; children: ReactNode}) {
  const [ok] = useState(webglAvailable);
  const shown = <NoScene what={what}>{fallback}</NoScene>;
  return ok ? <Boundary fallback={shown}>{children}</Boundary> : shown;
}
