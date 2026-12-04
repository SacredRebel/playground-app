import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { PageHeader } from '../components/PageHeader';
import { useTheme } from '../contexts/ThemeContext';
import { useSettings } from '../contexts/SettingsContext';
import { useAvatar } from '../contexts/AvatarContext';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Switch } from '../components/ui/switch';
import { Slider } from '../components/ui/slider';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { User, Globe, Mic, Database, Plug, Download, Trash2, Moon, Sun, Palette } from 'lucide-react';
import { availableModels } from '../services/openrouterService';
import { ConnectionsPanel } from '../components/settings/ConnectionsPanel';
import { useToast } from '../hooks/use-toast';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MakeItYours } from '../components/theme/MakeItYours';
import { PageIntro } from '../components/kit/Page';

// v1.1 Settings: every control on this page does something real.
// Dead settings from the old page (fake integrations, notifications with no
// notification system, performance flags nothing read) have been removed.

const APP_STORAGE_KEYS = [
  'app-settings',
  'playground-avatars',
  'playground-github-token',
  'playground-openrouter-key',
  'playground-openai-key',
];

export default function Settings() {
  const { dark, toggle } = useTheme();
  const [searchParams] = useSearchParams(); const tabParam = searchParams.get('tab');
  const { settings, updateSetting, applyGlobeSettings } = useSettings();
  const { currentAvatar } = useAvatar();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [confirmClear, setConfirmClear] = useState(false);

  const storageInfo = useMemo(() => {
    let bytes = 0;
    let keys = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      keys++;
      bytes += (localStorage.getItem(k)?.length || 0) + k.length;
    }
    return { keys, kb: Math.round(bytes / 102.4) / 10 };
  }, [confirmClear]);

  const exportAllData = () => {
    const data: Record<string, unknown> = { exportedAt: new Date().toISOString() };
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || k.includes('token') || k.includes('-key')) continue; // never export secrets
      try {
        data[k] = JSON.parse(localStorage.getItem(k) || 'null');
      } catch {
        data[k] = localStorage.getItem(k);
      }
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `playground-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: 'Data exported', description: 'Local app data downloaded (API keys excluded).' });
  };

  const clearAppData = (includeKeys: boolean) => {
    if (!confirmClear) {
      setConfirmClear(true);
      toast({ title: 'Are you sure?', description: 'Tap the same button again to confirm.', variant: 'destructive' });
      setTimeout(() => setConfirmClear(false), 5000);
      return;
    }
    for (const k of APP_STORAGE_KEYS) {
      if (!includeKeys && (k.includes('token') || k.includes('-key'))) continue;
      localStorage.removeItem(k);
    }
    setConfirmClear(false);
    toast({ title: 'Local data cleared', description: 'Reloading with fresh defaults...' });
    setTimeout(() => window.location.reload(), 800);
  };

  return (
    <main className="min-h-screen bg-background">
      <PageHeader />
      <div className="px-4 pt-24 pb-10 md:px-6 md:pt-28">
        <div className="max-w-3xl mx-auto space-y-5">
          <PageIntro emoji="⚙️" eyebrow="Your settings" title="Settings" purpose="Your profile, how Playground looks, how the globe moves, voice, connections and your data." />
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <Tabs defaultValue={tabParam === 'look' ? 'look' : 'profile'} className="w-full">
              <TabsList className="w-full flex flex-wrap h-auto gap-1 justify-start">
                <TabsTrigger value="profile" className="flex min-h-11 items-center gap-1"><User className="h-4 w-4" />Profile</TabsTrigger>
                <TabsTrigger value="look" className="flex min-h-11 items-center gap-1"><Palette className="h-4 w-4" />Make it yours</TabsTrigger>
                <TabsTrigger value="globe" className="flex min-h-11 items-center gap-1"><Globe className="h-4 w-4" />Globe</TabsTrigger>
                <TabsTrigger value="voice" className="flex min-h-11 items-center gap-1"><Mic className="h-4 w-4" />Voice</TabsTrigger>
                <TabsTrigger value="connections" className="flex min-h-11 items-center gap-1"><Plug className="h-4 w-4" />Connections</TabsTrigger>
                <TabsTrigger value="data" className="flex min-h-11 items-center gap-1"><Database className="h-4 w-4" />Data</TabsTrigger>
              </TabsList>

              <TabsContent value="profile" className="space-y-4 mt-4">
                <Card>
                  <CardHeader><CardTitle>Identity</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center gap-4">
                      <button
                        onClick={() => navigate('/avatar')}
                        className="w-16 h-16 rounded-full bg-primary/10 border border-primary/30 overflow-hidden flex items-center justify-center shrink-0"
                        title="Change avatar"
                      >
                        {currentAvatar ? (
                          <img src={currentAvatar.url} alt="avatar" className="w-full h-full object-cover" />
                        ) : (
                          <User className="h-7 w-7 text-primary" />
                        )}
                      </button>
                      <div className="flex-1 space-y-2">
                        <Label htmlFor="username">Display name</Label>
                        <Input
                          id="username"
                          value={settings.username}
                          onChange={(e) => updateSetting('username', e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input id="email" type="email" value={settings.email} onChange={(e) => updateSetting('email', e.target.value)} />
                    </div>
                    <Button variant="outline" size="sm" onClick={() => navigate('/avatar')}>Open Avatar Studio</Button>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle>Appearance</CardTitle></CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {dark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                        <span>Dark mode</span>
                      </div>
                      <Switch checked={dark} onCheckedChange={toggle} />
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="look" className="mt-4"><MakeItYours /></TabsContent>

              <TabsContent value="globe" className="space-y-4 mt-4">
                <Card>
                  <CardHeader><CardTitle>Globe Behavior <Badge variant="secondary" className="ml-2">Live</Badge></CardTitle></CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-2">
                      <div className="flex justify-between"><Label>Rotation speed</Label><span className="text-sm text-muted-foreground">{settings.globeRotationSpeed}x</span></div>
                      <Slider value={[settings.globeRotationSpeed]} min={0} max={3} step={0.1} onValueChange={([v]) => updateSetting('globeRotationSpeed', v)} />
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between"><Label>Node size</Label><span className="text-sm text-muted-foreground">{settings.nodeSize}</span></div>
                      <Slider value={[settings.nodeSize]} min={1} max={10} step={1} onValueChange={([v]) => updateSetting('nodeSize', v)} />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label>Show connections</Label>
                      <Switch checked={settings.showConnections} onCheckedChange={(v) => updateSetting('showConnections', v)} />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label>Turn on its own</Label>
                      <Switch checked={settings.autoRotate} onCheckedChange={(v) => updateSetting('autoRotate', v)} />
                    </div>
                    <Button className="w-full" onClick={() => { applyGlobeSettings(); toast({ title: 'Globe updated', description: 'Settings applied to the globe.' }); }}>
                      Apply Globe Settings
                    </Button>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="voice" className="space-y-4 mt-4">
                <Card>
                  <CardHeader><CardTitle>Voice Agent</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Enable voice agent</Label>
                        <p className="text-xs text-muted-foreground">Shows/hides the floating assistant everywhere</p>
                      </div>
                      <Switch checked={settings.voiceEnabled} onCheckedChange={(v) => updateSetting('voiceEnabled', v)} />
                    </div>
                    <div className="space-y-2">
                      <Label>AI model</Label>
                      <Select value={settings.aiModel} onValueChange={(v) => updateSetting('aiModel', v)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {availableModels.map((m) => (
                            <SelectItem key={m.id} value={m.id}>{m.name} — {m.description}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Personality</Label>
                      <div className="flex flex-wrap gap-2">
                        {['friendly', 'professional', 'technical'].map((p) => (
                          <Button key={p} size="sm" variant={settings.aiPersonality === p ? 'default' : 'outline'} onClick={() => updateSetting('aiPersonality', p)} className="capitalize">
                            {p}
                          </Button>
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Chat and voice transcription are unavailable until authenticated server-side provider integrations are configured.
                    </p>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="connections" className="space-y-4 mt-4">
                <ConnectionsPanel />
              </TabsContent>

              <TabsContent value="data" className="space-y-4 mt-4">
                <Card>
                  <CardHeader><CardTitle>Local Data</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                      {storageInfo.keys} items · ~{storageInfo.kb} KB stored in this browser. Legacy GitHub project storage is disabled; existing repository data is untouched.
                    </p>
                    <Button variant="outline" className="w-full" onClick={exportAllData}>
                      <Download className="h-4 w-4 mr-2" /> Export app data (JSON)
                    </Button>
                    <Button variant={confirmClear ? 'destructive' : 'outline'} className="w-full" onClick={() => clearAppData(true)}>
                      <Trash2 className="h-4 w-4 mr-2" /> {confirmClear ? 'Tap again to confirm' : 'Clear app data'}
                    </Button>
                    <p className="text-xs text-muted-foreground">
                      Exports omit legacy API key and token entries. Clearing resets settings and avatars in this browser only — nothing in GitHub is touched.
                    </p>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </motion.div>
        </div>
      </div>
    </main>
  );
}
