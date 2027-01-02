import { useState } from 'react';
import { Fold } from '../components/kit/Section';
import { Glyph } from '../components/theme/Glyph';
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

// Me · Character: one game-style creator. /higher-self lands here too: one studio, not two.
// Everything that was stacked on this page now lives in a tab of the creator (nothing removed).
export default function Avatar() {
  const { data: progress } = useVerifiedProgress();
  const { hash } = useLocation();
  return (
    <MePage emoji="👤" eyebrow="Avatar System · Avatar Creation Studio" title="Character" purpose="Your human, your colours, your movements. Changes show at once; save to keep your name, colours and path.">

      <CharacterStudio
        initialTab={hash === '#portrait' ? 'portrait' : 'body'}
        extra={{
          body: (
            <>
            <LemuriaCast />
            <Fold emoji="📦" title="Bring your own character" summary="Import a model you made. It stays in this tab only.">
              <HumanAvatarImport />
            </Fold>
            </>
          ),
          face: (
            <Fold emoji="🪞" title="Compare with photos" summary="Keep a private likeness reference on this device.">
              <PrivateLikenessReference />
            </Fold>
          ),
          outfit: (
            <Fold emoji="🎒" title="Inventory" summary={inventorySlots.length + ' slots · empty for now'}>
              <ul className="grid grid-cols-3 gap-2">
                {inventorySlots.map(s => (
                  <li key={s.id} className="flex flex-col items-center gap-1 rounded-2xl border border-dashed p-3 text-center">
                    <span aria-hidden className="text-2xl opacity-60"><Glyph e={s.emoji} /></span>
                    <span className="text-xs font-medium">{s.label}</span>
                    <span className="text-xs text-muted-foreground">Empty</span>
                  </li>
                ))}
              </ul>
              <p className="text-sm text-muted-foreground">Items are coming with the community ledger.</p>
            </Fold>
          ),
          higherSelf: (
            <Fold emoji="✨" title="How your character evolves" summary="Verified progress from missions; nothing is bought.">
              <EvolutionPanel data={progress} />
            </Fold>
          ),
          portrait: (
            <div id="portrait" className="space-y-5">
              <p className="font-semibold">Other ways to make a portrait</p>
              <AvatarCreationMethods />
              <AvatarPreview />
              <AvatarCustomization />
            </div>
          ),
        }}
      />

      <Fold emoji="🛡️" title="About, privacy and credits" summary="Where your character is kept, and where the models come from.">
      <p className="text-sm">{backend ? 'Your character is private to your account.' : 'Preview: character choices are stored only on this device.'} No personal location or spiritual assessment is collected.</p>
      <p className="text-xs text-muted-foreground">Generic characters, not a likeness of anyone. Body, face and rig: <a className="underline" href="https://github.com/microsoft/Microsoft-Rocketbox" target="_blank" rel="noreferrer">Microsoft Rocketbox (MIT)</a>. Motion is made on this device and not certified for foot contact yet.</p>
      </Fold>
      <div className="flex flex-wrap gap-3 [.pg-panel_&]:hidden">
        <Link className="inline-flex min-h-11 items-center rounded-full border px-4" to="/missions">Discover missions</Link>
        <Link className="inline-flex min-h-11 items-center underline" to="/portal">Next: enter a community</Link>
      </div>
    </MePage>
  );
}

const cast = [
  ['hazel', 'Hazel'], ['wren', 'Wren'], ['willow', 'Willow'],
  ['alder', 'Alder'], ['reed', 'Reed'], ['coral', 'Coral'], ['rowan', 'Rowan'],
] as const;
const castKey = 'playground.lemuria.character.v1';

function LemuriaCast() {
  const [choice, setChoice] = useState(() => {
    try {
      const id = localStorage.getItem(castKey);
      return cast.find(([key]) => key === id)?.[0] ?? '';
    } catch { return ''; }
  });
  const [temporary, setTemporary] = useState(false);
  function select(id: string) {
    setChoice(id);
    try {
      if (id) localStorage.setItem(castKey, id);
      else localStorage.removeItem(castKey);
      setTemporary(false);
    } catch { setTemporary(true); }
  }
  const selected = cast.find(([id]) => id === choice);
  return (
    <fieldset className="min-w-0 space-y-3">
      <legend className="font-semibold">Lemuria · Choose your character</legend>
      <p className="text-sm text-muted-foreground">This portrait choice stays on this device. Your 3D body and profile photo stay the same.</p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {cast.map(([id, name]) => (
          <button key={id} type="button" aria-pressed={choice === id} onClick={() => select(id)}
            className="min-w-0 rounded-xl border p-1 text-sm focus-visible:outline-offset-2 aria-pressed:border-primary aria-pressed:bg-primary/15">
            <img src={import.meta.env.BASE_URL + 'lemuria/' + id + '.webp'} alt="" width="256" height="256" className="mb-1 aspect-square w-full rounded-lg" />
            {name}
          </button>
        ))}
      </div>
      <p role="status" className="text-sm">
        {selected ? 'Selected · ' + selected[1] : 'No character selected'}
        {temporary && ' · Storage unavailable. This change lasts until you leave.'}
      </p>
      {selected && <button type="button" className="min-h-11 underline" onClick={() => select('')}>Clear selection</button>}
    </fieldset>
  );
}
