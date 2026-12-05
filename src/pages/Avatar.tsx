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
import { inventorySlots } from '../character/inventory';
import { backend } from '../lib/playground/client';

// Me · Character. /higher-self lands here too: one studio, not two.
export default function Avatar() {
  const { data: progress } = useVerifiedProgress();
  const { hash } = useLocation();
  return (
    <MePage width="max-w-6xl">
      <header>
        <p className="text-sm text-muted-foreground">Avatar System</p>
        <h1 className="text-3xl font-bold">Avatar Creation Studio</h1>
        <p className="text-muted-foreground">Your human, your colours, your movements. Changes show at once; save to keep your name, colours and path.</p>
      </header>

      <CharacterStudio />

      <section className="space-y-2 rounded-3xl border bg-card p-4">
        <h2 className="text-xl font-semibold">🎒 Inventory</h2>
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {inventorySlots.map(s => (
            <li key={s.id} className="flex flex-col items-center gap-1 rounded-2xl border border-dashed p-3 text-center">
              <span aria-hidden className="text-2xl opacity-60">{s.emoji}</span>
              <span className="text-xs font-medium">{s.label}</span>
              <span className="text-xs text-muted-foreground">Empty</span>
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted-foreground">Items are coming with the community ledger.</p>
      </section>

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
