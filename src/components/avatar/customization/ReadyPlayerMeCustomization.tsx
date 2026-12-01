
import React from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAvatar } from '@/contexts/AvatarContext';

export function ReadyPlayerMeCustomization() {
  const { settings, updateSettings } = useAvatar();
  const rpmSettings = settings.readyplayerme!;

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="gender">Gender</Label>
        <Select 
          value={rpmSettings.gender} 
          onValueChange={(value) => updateSettings('readyplayerme', { gender: value })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="male">Male</SelectItem>
            <SelectItem value="female">Female</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="bodyType">Body Type</Label>
        <Select 
          value={rpmSettings.bodyType} 
          onValueChange={(value) => updateSettings('readyplayerme', { bodyType: value })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="halfbody">Half Body</SelectItem>
            <SelectItem value="fullbody">Full Body</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="outfitGender">Outfit Style</Label>
        <Select 
          value={rpmSettings.outfitGender} 
          onValueChange={(value) => updateSettings('readyplayerme', { outfitGender: value })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="masculine">Masculine</SelectItem>
            <SelectItem value="feminine">Feminine</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
