import { useState } from 'react';
import { useIdentity } from '@/contexts/IdentityContext';
import { useAvatar } from '@/contexts/AvatarContext';
import { toast } from '@/hooks/use-toast';
import type { AvatarType, Avatar } from '@/contexts/AvatarContext';

// v1: fully client-side avatar generation.
// - DiceBear works today (free public API, no key, no backend).
// - The 4 AI methods (Replicate, Hive, ReadyPlayerMe, ModelsLab) required
//   Supabase edge functions and are parked until the v2 backend. They fail
//   with an honest "coming soon" message instead of a broken call.
// Avatars persist to localStorage in this browser.

const STORAGE_KEY = 'playground-avatars';

function loadStoredAvatars(): Avatar[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function storeAvatars(avatars: Avatar[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(avatars));
}

export function useAvatarGeneration() {
  const { session, saveAvatar } = useIdentity();
  const { settings, setCurrentAvatar, setIsGenerating, setAvatars } = useAvatar();
  const [error, setError] = useState<string | null>(null);

  const generateAvatar = async (type: AvatarType) => {
    setIsGenerating(true);
    setError(null);

    try {
      const typeSettings = settings[type];

      if (type !== 'dicebear') {
        throw new Error(
          'This avatar method needs the v2 backend and is coming soon. DiceBear avatars work today!'
        );
      }

      const db = settings.dicebear!;
      const seed = db.seed || Math.random().toString(36).substring(7);
      const params = new URLSearchParams({ seed });
      if (db.backgroundColor) params.set('backgroundColor', db.backgroundColor);
      const avatarUrl = `https://api.dicebear.com/9.x/${db.style}/svg?${params.toString()}`;

      const newAvatar: Avatar = {
        id: crypto.randomUUID(),
        url: avatarUrl,
        type,
        settings: { [type]: typeSettings } as Avatar['settings'],
        isProfilePicture: false,
        createdAt: new Date().toISOString(),
      };

      const all = [newAvatar, ...loadStoredAvatars()];
      storeAvatars(all);
      setAvatars(all);
      setCurrentAvatar(newAvatar);

      toast({
        title: 'Avatar Generated!',
        description: 'Your DiceBear avatar has been created and saved in this browser.',
      });

      return newAvatar;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to generate avatar';
      setError(errorMessage);
      toast({ title: 'Generation Failed', description: errorMessage, variant: 'destructive' });
      throw err;
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadAvatar = async (avatar: Avatar) => {
    try {
      toast({ title: 'Downloading...', description: 'Preparing your avatar for download.' });
      const response = await fetch(avatar.url);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `avatar-${avatar.type}-${Date.now()}.${avatar.type === 'dicebear' ? 'svg' : 'png'}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast({ title: 'Download Complete', description: 'Your avatar has been downloaded successfully.' });
    } catch (err) {
      console.error('Error downloading avatar:', err);
      toast({ title: 'Download Failed', description: 'Failed to download avatar. Please try again.', variant: 'destructive' });
    }
  };

  const setAsProfilePicture = async (avatarId: string) => {
    const all = loadStoredAvatars().map((a) => ({ ...a, isProfilePicture: a.id === avatarId }));
    storeAvatars(all);
    setAvatars(all);
    const chosen = all.find((a) => a.id === avatarId) || null;
    if (chosen) setCurrentAvatar(chosen);
    if (session && chosen) {
      try { await saveAvatar(chosen.url); toast({ title: 'Profile picture saved to your account' }); }
      catch { toast({ title: 'Account avatar not saved', description: 'Try again in your account.', variant: 'destructive' }); }
    } else toast({ title: 'Local avatar selected', description: 'Sign in to save to your account.' });
  };

  return {
    generateAvatar,
    downloadAvatar,
    setAsProfilePicture,
    error,
    clearError: () => setError(null),
  };
}
