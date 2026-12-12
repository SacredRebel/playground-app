
import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAvatar } from '@/contexts/AvatarContext';
import type { AvatarType } from '@/contexts/AvatarContext';

const creationMethods = [
  {
    type: 'dicebear' as AvatarType,
    name: 'DiceBear',
    description: 'Simple SVG avatars',
    icon: '🎨',
    color: 'bg-blue-500'
  },
  {
    type: 'replicate' as AvatarType,
    name: 'Replicate AI',
    description: 'AI-generated portraits',
    icon: '🤖',
    color: 'bg-purple-500'
  },
  {
    type: 'hive' as AvatarType,
    name: 'The Hive',
    description: 'High-quality AI art',
    icon: '🐝',
    color: 'bg-yellow-500'
  },
  {
    type: 'readyplayerme' as AvatarType,
    name: 'Ready Player Me',
    description: '3D game avatars',
    icon: '🎮',
    color: 'bg-green-500'
  },
  {
    type: 'modelslab' as AvatarType,
    name: 'ModelsLab',
    description: 'Professional AI models',
    icon: '🎭',
    color: 'bg-red-500'
  }
];

export function AvatarCreationMethods() {
  const { selectedType, setSelectedType } = useAvatar();

  return (
    <Card>
      <CardContent className="p-6">
        <h3 className="text-lg font-semibold">Portrait maker</h3>
        <p className="mb-4 text-sm text-muted-foreground">Choose Creation Method</p>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-3">
          {creationMethods.map((method) => method.type === 'dicebear' ? (
            <Button
              key={method.type}
              variant={selectedType === method.type ? "default" : "outline"}
              className={`h-auto p-4 flex flex-col items-center gap-2 ${
                selectedType === method.type ? method.color : ''
              }`}
              onClick={() => setSelectedType(method.type)}
            >
              <span className="text-2xl">{method.icon}</span>
              <div className="text-center">
                <div className="font-medium text-xs">{method.name}</div>
                <div className="text-xs opacity-70">{method.description}</div>
              </div>
            </Button>
          ) : (
            // Not a button: this maker needs the v2 backend, so choosing it could only fail.
            <div key={method.type} className="flex flex-col items-center gap-2 rounded-md border border-dashed p-4 text-center text-muted-foreground" title="Needs the v2 backend">
              <span className="text-2xl opacity-70" aria-hidden>{method.icon}</span>
              <div className="font-medium text-xs text-foreground">{method.name}</div>
              <div className="text-xs">{method.description}</div>
              <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide">Planned</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">DiceBear works today. The other four makers need the v2 backend and are planned.</p>
      </CardContent>
    </Card>
  );
}
