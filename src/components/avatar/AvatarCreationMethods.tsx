
import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAvatar } from '@/contexts/AvatarContext';
import type { AvatarType } from '@/contexts/AvatarContext';

// Only DiceBear makes a portrait today; the other four makers always failed, so they are hidden until they work.
const creationMethods = [
  {
    type: 'dicebear' as AvatarType,
    name: 'DiceBear',
    description: 'Simple SVG avatars',
    icon: '🎨',
    color: 'bg-blue-500'
  }
];

export function AvatarCreationMethods() {
  const { selectedType, setSelectedType } = useAvatar();

  return (
    <Card>
      <CardContent className="p-6">
        <h3 className="text-lg font-semibold mb-4">Portrait maker</h3>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-3">
          {creationMethods.map((method) => (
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
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
