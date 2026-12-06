import {Building2,Compass,Globe,Hammer,HandHeart,Home,Leaf,Link2,ListChecks,Palette,Puzzle,Settings,Shield,Sparkles,Sun,Sunrise,Trophy,User,Wallet,type LucideIcon} from 'lucide-react';
import {useInterfaceTheme} from './InterfaceTheme';

// The emoji language stays the source; a theme with line icons swaps each for its line twin.
const LINE: Record<string, LucideIcon> = {'👤':User,'🔗':Link2,'🌱':Leaf,'📋':ListChecks,'🌍':Globe,'🌎':Compass,'✨':Sparkles,'🏗️':Building2,'🏡':Home,'🏠':Home,'🛠️':Hammer,'⚙️':Settings,'☀️':Sun,'👛':Wallet,'🛡️':Shield,'🧩':Puzzle,'🌅':Sunrise,'🎨':Palette,'🏆':Trophy,'💛':HandHeart};

export function Glyph({e, className = 'h-[1.1em] w-[1.1em]'}: {e: string; className?: string}) {
  const {theme} = useInterfaceTheme(); const Icon = LINE[e];
  return theme.icons === 'line' && Icon ? <Icon className={className} strokeWidth={1.6} style={{color: 'var(--pg-accent)'}} aria-hidden /> : <>{e}</>;
}
