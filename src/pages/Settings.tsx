import {useEffect,useRef,useState, type ReactNode} from 'react';
import {Link, useSearchParams} from 'react-router-dom';
import {Page, EmptyState} from '../components/kit/Page';
import {Section, Row} from '../components/wallet/Section';
import {RowGroup, SettingRow} from '../components/kit/Section';
import {Glyph} from '../components/theme/Glyph';
import {MakeItYours} from '../components/theme/MakeItYours';
import {useInterfaceTheme} from '../components/theme/InterfaceTheme';
import {ConnectionsPanel} from '../components/settings/ConnectionsPanel';
import {deviceData,removeScopedDeviceData,resetSharedPreferences,ownProfileExport} from '../components/settings/device-data';
import {useTheme} from '../contexts/ThemeContext';
import {useSettings} from '../contexts/SettingsContext';
import {useAvatar} from '../contexts/AvatarContext';
import {useIdentity} from '../contexts/IdentityContext';
import {FINANCE_PAGES} from '../lib/flags';
import {availableModels} from '../services/openrouterService';
import {Button} from '../components/ui/button';
import {Fold} from '../components/kit/Section';
import {CONTROL} from '../components/kit/Field';
import {Input} from '../components/ui/input';
import {Label} from '../components/ui/label';
import {Switch} from '../components/ui/switch';
import {Slider} from '../components/ui/slider';
import {Tabs, TabsContent, TabsList, TabsTrigger} from '../components/ui/tabs';

// Every control here either changes something now or says plainly that it is only saved for later.
const tabs = [['profile', '👤', 'Identity'], ['look', '🎨', 'Make it yours'], ['globe', '🌍', 'Globe'], ['voice', '🎙️', 'Voice'], ['connections', '🔌', 'Connections'], ['data', '🔐', 'Data and privacy'], ['notifications', '🔔', 'Notifications'], ['zomes', '🧩', 'Zomes']];
const select = CONTROL;

function Toggle({id, label, hint, checked, onChange}: {id: string; label: string; hint?: string; checked: boolean; onChange(v: boolean): void}) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3">
      <div><Label htmlFor={id}>{label}</Label>{hint && <p className="text-xs text-muted-foreground">{hint}</p>}</div>
      <Switch id={id} checked={checked} onCheckedChange={onChange}/>
    </div>
  );
}

function Pick({label, value, options, onChange}: {label: string; value: string | number; options: string[]; onChange(v: string): void}) {
  return (
    <div className="space-y-2" role="group" aria-label={label}>
      <p className="text-sm font-medium">{label}</p>
      <div className="flex flex-wrap gap-2">{options.map(o => <Button key={o} className="min-h-11 capitalize" variant={value === o ? 'default' : 'outline'} aria-pressed={value === o} onClick={() => onChange(o)}>{o}</Button>)}</div>
    </div>
  );
}

function Range({id, label, value, shown, min, max, step, disabled, onChange}: {id: string; label: string; value: number; shown: ReactNode; min: number; max: number; step: number; disabled?: boolean; onChange(v: number): void}) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between"><Label id={id}>{label}</Label><span className="text-sm text-muted-foreground">{shown}</span></div>
      <Slider aria-labelledby={id} disabled={disabled} value={[value]} min={min} max={max} step={step} onValueChange={([v]) => onChange(v)}/>
    </div>
  );
}

const rowIcon = (e: string, label: string) => <span className="flex items-center gap-3"><span aria-hidden className="text-lg text-[var(--pg-accent)]"><Glyph e={e}/></span>{label}</span>;
const RESET_KEYS = ['app-settings', 'playground-avatars', 'playground-github-token', 'playground-openrouter-key', 'playground-openai-key'];
export default function Settings() {
  const [params, setParams] = useSearchParams();
  const tab = tabs.some(t => t[0] === params.get('tab')) ? params.get('tab')! : 'profile';
  const {settings, updateSetting} = useSettings();
  const {dark, toggle} = useTheme();
  const {theme, setActive, reset} = useInterfaceTheme();
  const {currentAvatar} = useAvatar();
  const {session, profile, loading:identityLoading} = useIdentity();
  // On phones the section chips scroll sideways: keep the open one in view.
  const list=useRef<HTMLDivElement>(null);
  useEffect(()=>{list.current?.querySelector('[data-state=active]')?.scrollIntoView?.({block:'nearest',inline:'nearest'})},[tab]);
  const owner=session?.user.id??null;
  const [confirm,setConfirm]=useState<{owner:string|null;value:string}|null>(null), [armed,setArmed]=useState(false), [note,setNote]=useState(''), [confirmAll,setConfirmAll]=useState(''), [armedAll,setArmedAll]=useState(false);
  const confirmed=confirm!==null&&confirm.owner===owner&&confirm.value==='DELETE';
  useEffect(()=>{setConfirm(null);setArmed(false);setNote('')},[owner]);
  const scopeLabel=session?'this account':'the shared guest preview';
  const kept=Object.keys(deviceData(localStorage,owner)).length;

  const exportData = () => {
    if(identityLoading)return;
    try {
    const data = {
      version:1,
      scope:session?'account-device':'guest-device',
      exportedAt: new Date().toISOString(),
      account: session ? {email: session.user.email,...ownProfileExport(owner,profile)} : null,
      device: deviceData(localStorage,owner),
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'}));
    const link=Object.assign(document.createElement('a'),{href:url,download:`playground-data-${data.exportedAt.slice(0,10)}.json`});
    document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
    setNote('Your data file was downloaded. Sign-in tokens and keys are left out. Keep the file private; it may contain your profile and draft names.');
    }catch{setNote('Export could not be prepared. No records were removed.');}
  };
  // Main's controls, unchanged: reset settings and avatars, delete everything on this device.
  const resetAll = () => {
    if (!armedAll) { setArmedAll(true); return; }
    RESET_KEYS.forEach(k => localStorage.removeItem(k));
    window.location.reload();
  };
  const deleteEverything = () => { localStorage.clear(); sessionStorage.clear(); window.location.assign('/'); };
  const resetSettings = () => {
    if (!armed) { setArmed(true); return; }
    try{if(!resetSharedPreferences(localStorage)){setNote('Some shared preferences could not be reset.');setArmed(false);return;}window.location.reload();}catch{setNote('Browser storage is unavailable.');setArmed(false);}
  };
  const deleteDevice = () => {
    if(identityLoading||!confirmed)return;
    try{if(!removeScopedDeviceData(localStorage,owner)){setNote('Some selected records could not be removed. Retry or review browser storage.');return;}setConfirm(null);window.location.reload();}catch{setNote('Selected device records could not be removed.');}
  };

  return (
    <Page emoji="⚙️" eyebrow="Your settings" title="Settings" purpose="Your profile, how Playground looks, how the globe moves, voice, connections, notifications and your data.">
      <Tabs value={tab} onValueChange={v => setParams({tab: v}, {replace: true})} orientation="vertical" className="lg:grid lg:grid-cols-[13rem_minmax(0,48rem)] lg:items-start lg:gap-8">
        <TabsList ref={list} className="flex h-auto w-full min-w-0 justify-start gap-1 overflow-x-auto bg-transparent p-1 lg:sticky lg:top-0 lg:flex-col lg:items-stretch lg:overflow-visible">
          {tabs.map(([v, emoji, label]) => <TabsTrigger key={v} value={v} className="min-h-11 shrink-0 gap-2 rounded-full border px-4 data-[state=active]:border-[var(--pg-accent)] data-[state=active]:text-[var(--pg-accent)] lg:justify-start lg:border-transparent"><span aria-hidden><Glyph e={emoji}/></span>{label}</TabsTrigger>)}
        </TabsList>

        <TabsContent value="profile" className="mt-4 lg:mt-0 space-y-4">
          <Section emoji="👤" title="Identity">
            <div className="flex items-start gap-4 max-sm:flex-col max-sm:gap-3">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border text-2xl text-[var(--pg-accent)] sm:mt-6">
                {currentAvatar ? <img src={currentAvatar.url} alt="Your avatar" className="h-full w-full object-cover"/> : <span aria-hidden><Glyph e="👤"/></span>}
              </div>
              <div className="w-full min-w-0 flex-1">
                <RowGroup label="On this device" note="These two are only notes for this device.">
                  <SettingRow label="Display name" value={settings.username || 'Not set'}><div className="space-y-2"><Label htmlFor="username">Display name (device note)</Label><Input id="username" value={settings.username} onChange={e => updateSetting('username', e.target.value)}/></div></SettingRow>
                  <SettingRow label="Email" value={settings.email || 'Not set'}><div className="space-y-2"><Label htmlFor="email">Email (device note)</Label><Input id="email" type="email" autoComplete="email" value={settings.email} onChange={e => updateSetting('email', e.target.value)}/></div></SettingRow>
                </RowGroup>
              </div>
            </div>
            <RowGroup label="Your account" note="Name and email here are notes kept on this device. They do not change your account profile. Your public name, if you ever choose to have one, is the display name there.">
              <SettingRow label={rowIcon('🧍', 'Character')} to="/avatar"/>
              <SettingRow label={rowIcon('🏅', 'Earned')} to="/progress"/>
              <SettingRow label={rowIcon('🪪', 'Profile')} to="/account"/>
            </RowGroup>
          </Section>
        </TabsContent>

        <TabsContent value="look" className="mt-4 lg:mt-0 space-y-5">
          <Section emoji="🌗" title="Comfort">
            <Toggle id="dark" label="Dark mode" hint="Affects the few panels that do not follow your theme. Your mood below sets the colours." checked={dark} onChange={toggle}/>
            <Toggle id="reduced-motion" label="Reduce motion" hint="Stills animations and the globe’s turning." checked={settings.reducedMotion} onChange={v => updateSetting('reducedMotion', v)}/>
            <Toggle id="high-contrast" label="High contrast" hint="Wears the High Contrast mood. Off returns to Night Gold." checked={theme.id === 'high-contrast'} onChange={v => v ? setActive('high-contrast') : reset()}/>
          </Section>
          <MakeItYours/>
        </TabsContent>

        <TabsContent value="globe" className="mt-4 lg:mt-0 space-y-4">
          <Section emoji="🌍" title="Globe" hint="Changes apply at once. The globe stops the moment you touch it and turns again after 20 seconds of rest.">
            <Toggle id="globe-turn" label="Turn on its own" checked={settings.autoRotate} onChange={v => updateSetting('autoRotate', v)}/>
            <Range id="globe-speed" label="Rotation speed" value={settings.globeRotationSpeed} shown={`${settings.globeRotationSpeed}x`} min={0.1} max={3} step={0.1} disabled={!settings.autoRotate} onChange={v => updateSetting('globeRotationSpeed', v)}/>
            <Range id="node-size" label="Hub marker size" value={settings.nodeSize} shown={settings.nodeSize} min={1} max={10} step={1} onChange={v => updateSetting('nodeSize', v)}/>
            <Toggle id="connections" label="Show connections" hint="Lines between connected communities." checked={settings.showConnections} onChange={v => updateSetting('showConnections', v)}/>
          </Section>
          <Section emoji="⚡" title="Performance" hint="For slower devices.">
            <Pick label="Render quality" value={settings.renderQuality} options={['low', 'medium', 'high']} onChange={v => updateSetting('renderQuality', v)}/>
            <Toggle id="background-effects" label="Background effects" hint="The stars behind the globe." checked={settings.backgroundEffects} onChange={v => updateSetting('backgroundEffects', v)}/>
          </Section>
        </TabsContent>

        <TabsContent value="voice" className="mt-4 lg:mt-0">
          <Section emoji="🎙️" title="Voice agent" hint="The voice assistant is not switched on in this version. These choices are saved on this device for when it is.">
            <Toggle id="voice" label="Enable voice agent" checked={settings.voiceEnabled} onChange={v => updateSetting('voiceEnabled', v)}/>
            <label className="block space-y-2 text-sm font-medium">AI model
              <select className={select} value={settings.aiModel} onChange={e => updateSetting('aiModel', e.target.value)}>{availableModels.map(m => <option key={m.id} value={m.id}>{m.name} — {m.description}</option>)}</select>
            </label>
            <Range id="mic" label="Microphone sensitivity" value={settings.micSensitivity} shown={settings.micSensitivity} min={0} max={10} step={1} onChange={v => updateSetting('micSensitivity', v)}/>
            <label className="block space-y-2 text-sm font-medium">Voice language
              <select className={select} value={settings.voiceLanguage} onChange={e => updateSetting('voiceLanguage', e.target.value)}>
                {[['en-US', 'English (US)'], ['en-GB', 'English (UK)'], ['es-ES', 'Spanish'], ['fr-FR', 'French'], ['de-DE', 'German']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
            <Pick label="Personality" value={settings.aiPersonality} options={['friendly', 'professional', 'creative', 'technical']} onChange={v => updateSetting('aiPersonality', v)}/>
          </Section>
        </TabsContent>

        <TabsContent value="connections" className="mt-4 lg:mt-0 space-y-4">
          <ConnectionsPanel/>
          <Section emoji="🔌" title="Services">
            <ul className="space-y-2">
              {FINANCE_PAGES && <Row title="MetaMask and Phantom wallets" detail="Connected from your wallet, test network only." end={<Button asChild size="sm" variant="outline"><Link to="/wallet">Open wallet</Link></Button>}/>}
              <Row title="TradingView" detail="Market data needs a server integration." end="Not connected"/>
              <Row title="ElevenLabs" detail="Voice synthesis needs a server integration." end="Not connected"/>
            </ul>
          </Section>
        </TabsContent>

        <TabsContent value="data" className="mt-4 lg:mt-0 space-y-4">
          <Section emoji="📦" title="Export my data" hint={`${kept} items are kept in this browser.${session ? ' Your account profile is included too; other account records are not in this file yet.' : ''}`}>
            <Fold title="What is in the file" summary="Sign-in tokens and keys are left out.">
            <p className="text-sm text-muted-foreground">Exports known character, theme, world and contribution records for {scopeLabel}, plus shared non-identifying preferences. This is not a complete account archive. Legacy shared avatar records, browser identity notes, credentials, other accounts and unknown records are excluded. Guest records are shared with anyone using guest mode on this browser. Account database records other than your displayed profile are not included.</p>
            </Fold>
            <Button className="min-h-11" disabled={identityLoading} onClick={exportData}>Export my data (JSON)</Button>
          </Section>
          <Section emoji="🗑️" title="Delete" hint="Deleting here cannot be undone.">
            <Button className="min-h-11" variant="outline" onClick={resetAll}>{armedAll ? 'Tap again to reset' : 'Reset settings and avatars'}</Button>
            <div className="space-y-2">
              <Label htmlFor="delete-everything">Delete everything Playground keeps in this browser: worlds, character, themes, settings and your sign-in. Type DELETE to confirm.</Label>
              <Input id="delete-everything" value={confirmAll} onChange={e => setConfirmAll(e.target.value)}/>
              <Button className="min-h-11" variant="destructive" disabled={confirmAll !== 'DELETE'} onClick={deleteEverything}>Delete everything on this device</Button>
            </div>
            <p className="pt-2 text-sm font-medium">Or remove only {scopeLabel}'s records. Export what you need first.</p>
            <Button className="min-h-11" variant="outline" onClick={resetSettings}>{armed?'Confirm reset of shared preferences':'Reset shared browser preferences'}</Button>
            {armed&&<Button variant="ghost" onClick={()=>setArmed(false)}>Cancel reset</Button>}
            <p className="text-xs text-muted-foreground">Shared preference reset removes this browser’s settings and legacy device identity notes, not account records or credentials.</p>
            <div className="space-y-2">
              <Label htmlFor="delete-device">Remove saved character, themes, world drafts and contribution preferences for {scopeLabel} from this browser. Type DELETE to confirm.</Label>
              <Input id="delete-device" disabled={identityLoading} value={confirm!==null&&confirm.owner===owner?confirm.value:''} onChange={e=>setConfirm({owner,value:e.target.value})}/>
              <Button className="min-h-11" variant="destructive" disabled={identityLoading||!confirmed} onClick={deleteDevice}>Remove selected device records</Button>
            </div>
            <p className="text-xs text-muted-foreground">Removing only these records leaves other account scopes, shared avatar records, credentials and sign-in sessions in place. Neither option deletes your account or its server data.</p>
            <p className="text-sm">To delete your account itself, use <Link className="underline" to="/account">Profile</Link>. Use <Link className="underline" to="/settings?tab=connections">Connections</Link> for legacy credentials.</p>
          </Section>
          <Section emoji="🌱" title="Off means off" hint="Our design rule: when you say off, your data stays on your device.">
            <p className="text-sm">Signed out, your settings, themes, worlds and character stay in this browser. Signed in, what you save to your account goes to Playground’s database. One switch that keeps everything on your device is not built yet.</p>
          </Section>
          <Section emoji="🛡️" title="Security">
            <p className="text-sm">Sign-in uses an email link or Google, so there is no Playground password to change. Two-step sign-in and recovery codes are not offered yet. Playground never asks for a wallet seed phrase.</p>
            <Link className="text-sm underline" to="/privacy">Privacy and terms preview</Link>
          </Section>
        </TabsContent>

        <TabsContent value="notifications" className="mt-4 lg:mt-0">
          <Section emoji="🔔" title="Notifications" hint="Playground does not send email or push messages yet.">
            <Toggle id="price-alerts" label="Price alerts" hint="Shows your alerts in the trading simulator." checked={settings.priceAlerts} onChange={v => updateSetting('priceAlerts', v)}/>
            <Toggle id="portfolio-updates" label="Portfolio updates" hint="Saved for later: nothing sends these yet." checked={settings.portfolioUpdates} onChange={v => updateSetting('portfolioUpdates', v)}/>
            <Toggle id="new-assets" label="New asset notifications" hint="Saved for later: nothing sends these yet." checked={settings.newAssets} onChange={v => updateSetting('newAssets', v)}/>
          </Section>
        </TabsContent>

        <TabsContent value="zomes" className="mt-4 lg:mt-0">
          <EmptyState emoji="🧩" title="No Zomes added">
            <p>Open-source modules you can plug into Playground. Adding and removing them arrives with the Zomes registry.</p>
            <Button asChild className="mt-3" variant="outline"><Link to="/zomes">See Zomes</Link></Button>
          </EmptyState>
        </TabsContent>
      </Tabs>
      <p role="status" className="text-sm">{note}</p>
    </Page>
  );
}
