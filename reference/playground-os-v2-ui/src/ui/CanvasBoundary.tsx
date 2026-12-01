/**
 * Keeps a dead WebGL context from taking the whole page with it.
 *
 * A machine with no GPU, a locked-down browser or a headless screenshot run can
 * all fail to give us a context. The node list is plain DOM and still works, so
 * losing the globe should cost the globe and nothing else.
 */
import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  failed: string | null
}

export class CanvasBoundary extends Component<Props, State> {
  override state: State = { failed: null }

  static getDerivedStateFromError(error: unknown): State {
    return { failed: error instanceof Error ? error.message : String(error) }
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('the globe could not be drawn', error, info.componentStack)
  }

  override render(): ReactNode {
    if (this.state.failed !== null) {
      return (
        <div className="canvas-failed">
          <p>The globe needs WebGL, and this browser did not give us a context.</p>
          <p className="why">{this.state.failed}</p>
          <p>Everything else on this page still works.</p>
        </div>
      )
    }
    return this.props.children
  }
}
