import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { OPENAI_KEY, OPENROUTER_KEY } from '@/services/apiKeys';
import { githubStorage } from '@/services/githubStorage';

export function ConnectionsPanel() {
  const { toast } = useToast();
  function clearLegacyCredentials() {
    githubStorage.clearToken();
    localStorage.removeItem(OPENAI_KEY);
    localStorage.removeItem(OPENROUTER_KEY);
    toast({ title: 'Legacy credentials removed from this browser', description: 'Revoke or rotate old credentials at their providers separately.' });
  }
  return (
    <Card>
      <CardHeader><CardTitle>Connections</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">Preview: private project storage, AI chat and transcription are not connected. Provider credentials belong in authenticated server integrations, not in your browser.</p>
        <p className="text-sm">Existing projects in the legacy repository are unchanged. If you previously entered credentials here, remove them and rotate them at their providers.</p>
        <Button variant="outline" onClick={clearLegacyCredentials}>Remove legacy browser credentials</Button>
      </CardContent>
    </Card>
  );
}
