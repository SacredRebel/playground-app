import {Chip, stageKind} from '../kit/Chip';
import {Button} from '../ui/button';
import {Glyph} from '../theme/Glyph';
import {mapPoint} from '../../lib/playground/explore';
import type {Node} from '../../hooks/useNodes';

// A small map tile cut from the globe's own day texture (equirectangular). With background-position in percent,
// the point at x % of the picture sits at x % of the tile, so the pin is drawn at the same percent: always exactly on the place.
export function MapTile({n, className = 'h-28'}: {n: Node; className?: string}) {
  if (n.online) return <div aria-hidden className={'grid place-items-center bg-[radial-gradient(circle_at_50%_40%,color-mix(in_srgb,var(--pg-accent)_30%,transparent),color-mix(in_srgb,var(--pg-text)_6%,transparent)_70%)] text-3xl text-[var(--pg-accent)] ' + className}><Glyph e="🌐"/></div>;
  const p = mapPoint(n.lat, n.lng);
  return <div aria-hidden className={'relative overflow-hidden bg-[url(\'/textures/earth-day.jpg\')] ' + className} style={{backgroundSize: '700% auto', backgroundPosition: `${p.x}% ${p.y}%`}}>
    <span className={'absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow ' + (n.listed ? 'bg-muted-foreground' : 'bg-primary')} style={{left: p.x + '%', top: p.y + '%'}}/>
  </div>;
}

// A community card: map tile, name, one line, status chip, one button. Its details open in place, under it.
// On a phone it lies flat, picture on the left, and the whole card is the button.
export function CommunityCard({n, open, onToggle}: {n: Node; open: boolean; onToggle(): void}) {
  return <article className={'relative flex overflow-hidden rounded-3xl border bg-card transition-colors duration-150 sm:flex-col ' + (open ? 'border-[color-mix(in_srgb,var(--pg-accent)_60%,transparent)]' : '')}>
    <MapTile n={n} className="w-20 shrink-0 sm:h-28 sm:w-auto"/>
    <div className="min-w-0 flex-1 max-sm:py-2.5 max-sm:pl-3 max-sm:pr-2 max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:items-center max-sm:gap-x-2 sm:flex sm:flex-col sm:gap-2 sm:p-4">
      <div className="flex items-start justify-between gap-2 max-sm:flex-col max-sm:gap-1"><h3 className="min-w-0 text-base font-semibold leading-snug sm:text-lg sm:leading-snug">{n.name}</h3><Chip kind={stageKind(n)}/></div>
      <p className="line-clamp-1 text-sm text-muted-foreground max-sm:col-start-1 max-sm:mt-1">{n.description || (n.online ? 'Online community' : 'A place on the globe')}</p>
      <p className="text-xs capitalize text-muted-foreground max-sm:sr-only">{n.online ? 'Online · no place' : n.region}</p>
      <Button variant="outline" className="mt-auto w-fit min-h-11 max-sm:col-start-2 max-sm:row-span-2 max-sm:row-start-1 max-sm:mt-0 max-sm:px-3 max-sm:after:absolute max-sm:after:inset-0 max-sm:after:content-['']" aria-expanded={open} onClick={onToggle}>{open ? 'Close' : 'Open'}<span className="sr-only"> {n.name}</span></Button>
    </div>
  </article>;
}
