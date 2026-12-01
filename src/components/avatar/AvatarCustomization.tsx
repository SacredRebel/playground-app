
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DiceBearCustomization } from './customization/DiceBearCustomization';
import { ReplicateCustomization } from './customization/ReplicateCustomization';
import { HiveCustomization } from './customization/HiveCustomization';
import { ReadyPlayerMeCustomization } from './customization/ReadyPlayerMeCustomization';
import { ModelsLabCustomization } from './customization/ModelsLabCustomization';
import { useAvatar } from '@/contexts/AvatarContext';

export function AvatarCustomization() {
  const { selectedType } = useAvatar();

  const renderCustomization = () => {
    switch (selectedType) {
      case 'dicebear':
        return <DiceBearCustomization />;
      case 'replicate':
        return <ReplicateCustomization />;
      case 'hive':
        return <HiveCustomization />;
      case 'readyplayerme':
        return <ReadyPlayerMeCustomization />;
      case 'modelslab':
        return <ModelsLabCustomization />;
      default:
        return null;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Customize Your Avatar</CardTitle>
      </CardHeader>
      <CardContent>
        {renderCustomization()}
      </CardContent>
    </Card>
  );
}
