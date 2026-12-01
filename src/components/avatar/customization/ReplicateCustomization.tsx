
import React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useAvatar } from '@/contexts/AvatarContext';

const styles = ['realistic', 'cartoon', 'anime', 'artistic', 'photographic'];

export function ReplicateCustomization() {
  const { settings, updateSettings } = useAvatar();
  const replicateSettings = settings.replicate!;

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="prompt">Prompt</Label>
        <Textarea
          id="prompt"
          value={replicateSettings.prompt}
          onChange={(e) => updateSettings('replicate', { prompt: e.target.value })}
          placeholder="Describe your avatar..."
          rows={3}
        />
      </div>

      <div>
        <Label htmlFor="style">Style</Label>
        <Select 
          value={replicateSettings.style} 
          onValueChange={(value) => updateSettings('replicate', { style: value })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {styles.map((style) => (
              <SelectItem key={style} value={style}>
                {style.charAt(0).toUpperCase() + style.slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
