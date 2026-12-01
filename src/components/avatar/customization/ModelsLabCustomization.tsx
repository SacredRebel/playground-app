
import React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useAvatar } from '@/contexts/AvatarContext';

const models = [
  'realistic-vision-v13',
  'dreamshaper-v7',
  'deliberate-v2',
  'anything-v4',
  'openjourney'
];

export function ModelsLabCustomization() {
  const { settings, updateSettings } = useAvatar();
  const modelsLabSettings = settings.modelslab!;

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="prompt">Prompt</Label>
        <Textarea
          id="prompt"
          value={modelsLabSettings.prompt}
          onChange={(e) => updateSettings('modelslab', { prompt: e.target.value })}
          placeholder="Describe your avatar..."
          rows={3}
        />
      </div>

      <div>
        <Label htmlFor="model">AI Model</Label>
        <Select 
          value={modelsLabSettings.model_id} 
          onValueChange={(value) => updateSettings('modelslab', { model_id: value })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {models.map((model) => (
              <SelectItem key={model} value={model}>
                {model.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="width">Width</Label>
          <Input
            id="width"
            type="number"
            value={modelsLabSettings.width}
            onChange={(e) => updateSettings('modelslab', { width: parseInt(e.target.value) })}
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
            value={modelsLabSettings.height}
            onChange={(e) => updateSettings('modelslab', { height: parseInt(e.target.value) })}
            min="256"
            max="1024"
            step="64"
          />
        </div>
      </div>
    </div>
  );
}
