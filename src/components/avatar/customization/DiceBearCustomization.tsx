
import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAvatar } from '@/contexts/AvatarContext';

const diceBearStyles = [
  'avataaars', 'big-ears', 'big-ears-neutral', 'big-smile', 'bottts', 'croodles',
  'fun-emoji', 'icons', 'identicon', 'initials', 'lorelei', 'micah', 'miniavs',
  'open-peeps', 'personas', 'pixel-art'
];

const colors = [
  'b6e3f4', 'c0aede', 'd1d4f9', 'ffd5dc', 'ffdfbf'
];

export function DiceBearCustomization() {
  const { settings, updateSettings } = useAvatar();
  const diceBearSettings = settings.dicebear!;

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="style">Avatar Style</Label>
        <Select 
          value={diceBearSettings.style} 
          onValueChange={(value) => updateSettings('dicebear', { style: value })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {diceBearStyles.map((style) => (
              <SelectItem key={style} value={style}>
                {style.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="seed">Seed (for randomization)</Label>
        <div className="flex gap-2">
          <Input
            id="seed"
            value={diceBearSettings.seed}
            onChange={(e) => updateSettings('dicebear', { seed: e.target.value })}
            placeholder="Enter seed or leave empty for random"
          />
          <Button 
            variant="outline" 
            onClick={() => updateSettings('dicebear', { seed: Math.random().toString(36).substring(7) })}
          >
            Random
          </Button>
        </div>
      </div>

      <div>
        <Label>Background Color</Label>
        <div className="flex gap-2 mt-2">
          {colors.map((color) => (
            <button
              key={color}
              className={`w-8 h-8 rounded-full border-2 ${
                diceBearSettings.backgroundColor === color ? 'border-primary' : 'border-gray-300'
              }`}
              style={{ backgroundColor: `#${color}` }}
              onClick={() => updateSettings('dicebear', { backgroundColor: color })}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
