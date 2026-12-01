import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { githubStorage } from '@/services/githubStorage';
import { OPENROUTER_KEY, OPENAI_KEY, getOpenRouterKey, getOpenAIKey, setKey } from '@/services/apiKeys';
import { useToast } from '@/hooks/use-toast';

// User-provided credentials. Everything is stored in localStorage in this
// browser only -- never committed, never sent anywhere except the provider.
export function ConnectionsPanel() {
  const { toast } = useToast();
  const [githubToken, setGithubToken] = useState(githubStorage.getToken() || '');
  const [openrouterKey, setOpenrouterKey] = useState(getOpenRouterKey() || '');
  const [openaiKey, setOpenaiKey] = useState(getOpenAIKey() || '');
  const [testing, setTesting] = useState(false);
  const [githubOk, setGithubOk] = useState<boolean | null>(null);

  const saveAll = () => {
    if (githubToken.trim()) githubStorage.setToken(githubToken);
    else githubStorage.clearToken();
    setKey(OPENROUTER_KEY, openrouterKey);
    setKey(OPENAI_KEY, openaiKey);
    toast({ title: 'Connections saved', description: 'Keys stored in this browser only.' });
  };

  const testGithub = async () => {
    if (githubToken.trim()) githubStorage.setToken(githubToken);
    setTesting(true);
    try {
      const error = await githubStorage.testConnection();
      setGithubOk(!error);
      toast(
        error
          ? { title: 'GitHub connection failed', description: error, variant: 'destructive' }
          : { title: 'GitHub connected', description: 'Projects will save to the data/ folder of this repo.' }
      );
    } finally {
      setTesting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Connections
          {githubOk === true && <Badge>GitHub OK</Badge>}
          {githubOk === false && <Badge variant="destructive">GitHub failed</Badge>}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Keys are stored in your browser (localStorage) only. The GitHub token powers project
          save/load; the AI keys power the voice/chat agent.
        </p>
        <div className="space-y-2">
          <Label htmlFor="github-token">GitHub fine-grained token (repo: playground-cosmos-view, Contents read/write)</Label>
          <div className="flex gap-2">
            <Input
              id="github-token"
              type="password"
              placeholder="github_pat_..."
              value={githubToken}
              onChange={(e) => setGithubToken(e.target.value)}
            />
            <Button variant="outline" onClick={testGithub} disabled={testing || !githubToken.trim()}>
              {testing ? 'Testing...' : 'Test'}
            </Button>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="openrouter-key">OpenRouter API key (chat)</Label>
          <Input
            id="openrouter-key"
            type="password"
            placeholder="sk-or-v1-..."
            value={openrouterKey}
            onChange={(e) => setOpenrouterKey(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="openai-key">OpenAI API key (voice transcription)</Label>
          <Input
            id="openai-key"
            type="password"
            placeholder="sk-..."
            value={openaiKey}
            onChange={(e) => setOpenaiKey(e.target.value)}
          />
        </div>
        <Button onClick={saveAll} className="w-full">Save Connections</Button>
      </CardContent>
    </Card>
  );
}
