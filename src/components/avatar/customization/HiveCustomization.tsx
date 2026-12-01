
import React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';
import { useAvatar } from '@/contexts/AvatarContext';

export function HiveCustomization() {
  const { settings, updateSettings } = useAvatar();
  const hiveSettings = settings.hive!;

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="prompt">Prompt</Label>
        <Textarea
          id="prompt"
          value={hiveSettings.prompt}
          onChange={(e) => updateSettings('hive', { prompt: e.target.value })}
          placeholder="Describe your avatar..."
          rows={3}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="width">Width</Label>
          <Input
            id="width"
            type="number"
            value={hiveSettings.width}
            onChange={(e) => updateSettings('hive', { width: parseInt(e.target.value) })}
            min="256"
            max="1024"
            step="64"
          />
        </div>
        <div>
          <Label htmlFor="height">Height</Label>
          <Input
            id="height"
            type="number"
            value={hiveSettings.height}
            onChange={(e) => updateSettings('hive', { height: parseInt(e.target.value) })}
            min="256"
            max="1024"
            step="64"
          />
        </div>
      </div>

      <div>
        <Label>Steps: {hiveSettings.steps}</Label>
        <Slider
          value={[hiveSettings.steps]}
          onValueChange={([value]) => updateSettings('hive', { steps: value })}
          min={10}
          max={100}
          step={5}
          className="mt-2"
        />
      </div>
    </div>
  );
}
