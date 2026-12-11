import { Link, useLocation } from 'react-router-dom';
import { MePage } from '../components/me/MePage';
import { CharacterStudio } from '../components/avatar/CharacterStudio';
import { HumanAvatarImport } from '../components/avatar/HumanAvatarImport';
import { PrivateLikenessReference } from '../components/avatar/PrivateLikenessReference';
import { AvatarPreview } from '../components/avatar/AvatarPreview';
import { AvatarCreationMethods } from '../components/avatar/AvatarCreationMethods';
import { AvatarCustomization } from '../components/avatar/AvatarCustomization';
import { EvolutionPanel } from '../components/spatial/EvolutionPanel';
import { useVerifiedProgress } from '../hooks/useVerifiedProgress';
import { backend } from '../lib/playground/client';

// Me · Character. /higher-self lands here too: one studio, not two.
export default function Avatar() {
  const { data: progress } = useVerifiedProgress();
  const { hash } = useLocation();
  return (
    <MePage emoji="👤" eyebrow="Me" title="Character" purpose="Your human, your colours, your movements. Changes show at once; save to keep your name, colours and path.">

      <CharacterStudio />

      <HumanAvatarImport />
      <PrivateLikenessReference />

      <details id="portrait" open={hash === '#portrait' || undefined} className="rounded-3xl border bg-card p-4">
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold">🖼️ Other ways to make a portrait</summary>
        <div className="mt-3 space-y-5">
          <AvatarCreationMethods />
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <div className="lg:col-span-1"><AvatarPreview /></div>
            <div className="lg:col-span-2"><AvatarCustomization /></div>
          </div>
        </div>
      </details>

      <EvolutionPanel data={progress} />
      <p className="text-sm">{backend ? 'Your character is private to your account.' : 'Preview: character choices are stored only on this device.'} No personal location or spiritual assessment is collected.</p>
      <p className="text-xs text-muted-foreground">Generic characters, not a likeness of anyone. Body, face and rig: <a className="underline" href="https://github.com/microsoft/Microsoft-Rocketbox" target="_blank" rel="noreferrer">Microsoft Rocketbox (MIT)</a>. Motion is made on this device and not certified for foot contact yet.</p>
      <div className="flex flex-wrap gap-3">
        <Link className="inline-flex min-h-11 items-center rounded-full border px-4" to="/missions">Discover missions</Link>
        <Link className="inline-flex min-h-11 items-center underline" to="/portal">Next: enter a community</Link>
      </div>
    </MePage>
  );
}
