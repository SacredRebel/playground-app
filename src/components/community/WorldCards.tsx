import { Link } from 'react-router-dom';
import { lemuriaWorlds, worldEnterPath } from '../../data/communities';
import { Glyph } from '../theme/Glyph';

// Lemuria's seven worlds: each opens inside Playground (/enter), so the character card goes with it. All are concepts.
// On a phone each card lies flat: the picture on the left, the words beside it.
// Link names stay "Visit <world>" so they never collide with "Enter Lemuria Worlds" or "Official site".
export function WorldCards({ compact = false }: { compact?: boolean }) {
  return (
    <ul className={'grid gap-2 sm:gap-3 ' + (compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4')}>
      {lemuriaWorlds.map(w => (
        <li key={w.id}>
          <Link to={worldEnterPath(w)} aria-label={`Visit ${w.name}`}
            className="group block h-full overflow-hidden max-sm:flex rounded-3xl border bg-card transition hover:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
            {w.picture
              ? <img src={w.picture} alt="" width={480} height={200} loading="lazy" className="aspect-[12/5] w-full object-cover max-sm:aspect-auto max-sm:min-h-[76px] max-sm:w-28 max-sm:shrink-0" />
              : <span className="grid aspect-[12/5] w-full place-items-center bg-primary/10 text-4xl max-sm:aspect-auto max-sm:min-h-[76px] max-sm:w-28 max-sm:shrink-0" aria-hidden><Glyph e={w.emoji ?? '🌺'}/></span>}
            <span className="block space-y-1 p-3 max-sm:min-w-0 max-sm:flex-1 max-sm:space-y-0.5 max-sm:self-center max-sm:py-2">
              <span className="flex items-center justify-between gap-2"><span className="font-semibold">{w.name}</span><span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">concept</span></span>
              <span className="block text-sm text-muted-foreground">{w.line}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
