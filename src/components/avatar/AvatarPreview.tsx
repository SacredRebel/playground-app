
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, Heart, User, Loader2 } from 'lucide-react';
import { useAvatar } from '@/contexts/AvatarContext';
import { useAvatarGeneration } from '@/hooks/useAvatarGeneration';

export function AvatarPreview() {
  const { currentAvatar, selectedType, isGenerating } = useAvatar();
  const { generateAvatar, downloadAvatar, setAsProfilePicture } = useAvatarGeneration();

  const handleGenerate = async () => {
    try {
      await generateAvatar(selectedType);
    } catch (error) {
      console.error('Generation failed:', error);
    }
  };

  const getMethodName = (type: string) => {
    const names = {
      dicebear: 'DiceBear',
      replicate: 'Replicate AI',
      hive: 'The Hive',
      readyplayerme: 'Ready Player Me',
      modelslab: 'ModelsLab'
    };
    return names[type as keyof typeof names] || type;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Avatar Preview</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="aspect-square bg-gradient-to-br from-primary/10 to-primary/30 rounded-lg flex items-center justify-center overflow-hidden">
          {isGenerating ? (
            <div className="flex flex-col items-center space-y-2">
              <Loader2 className="w-8 h-8 animate-spin" />
              <p className="text-sm text-muted-foreground">Generating...</p>
            </div>
          ) : currentAvatar ? (
            <img 
              src={currentAvatar.url} 
              alt="Generated Avatar" 
              className="w-full h-full object-cover"
              onError={(e) => {
                console.error('Failed to load avatar image');
                e.currentTarget.style.display = 'none';
              }}
            />
          ) : (
            <div className="text-center">
              <div className="text-6xl mb-2">👤</div>
              <p className="text-sm text-muted-foreground">
                Select a method and generate your avatar
              </p>
            </div>
          )}
        </div>

        <div className="text-center">
          <p className="text-sm text-muted-foreground mb-2">
            Selected: {getMethodName(selectedType)}
          </p>
        </div>

        <Button 
          onClick={handleGenerate} 
          disabled={isGenerating}
          className="w-full"
          size="lg"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Generating...
            </>
          ) : (
            `Generate ${getMethodName(selectedType)} Avatar`
          )}
        </Button>

        {currentAvatar && !isGenerating && (
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => downloadAvatar(currentAvatar)}
              className="flex-1"
            >
              <Download className="w-4 h-4 mr-2" />
              Download
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAsProfilePicture(currentAvatar.id)}
              className="flex-1"
            >
              <User className="w-4 h-4 mr-2" />
              Set as Profile
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
