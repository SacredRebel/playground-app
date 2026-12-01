/**
 * Says where the data on screen came from.
 *
 * Mock mode is useful exactly because it looks real, which is also the danger:
 * somebody demos it and walks away believing a network exists. So the badge is
 * always on screen, and in mock mode it is the loudest thing on the page.
 */
import type { Source } from '../holochain/types'

interface SourceBadgeProps {
  source: Source
  fellBackBecause: string | null
}

export function SourceBadge({ source, fellBackBecause }: SourceBadgeProps) {
  if (source === 'holochain') {
    return <span className="badge badge-live">live · holochain</span>
  }
  return (
    <span
      className="badge badge-mock"
      title={
        fellBackBecause === null
          ? 'Asked for mock mode.'
          : `No conductor answered: ${fellBackBecause}`
      }
    >
      mock data · nothing is saved
    </span>
  )
}
