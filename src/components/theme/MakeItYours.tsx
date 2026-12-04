import {useEffect, useRef, useState, type ReactNode} from 'react';
import {Button} from '../ui/button';
import {Input} from '../ui/input';
import {Label} from '../ui/label';
import {autoFixContrast, contrast, DEFAULT_THEME, exportTheme, importTheme, presets, validateTheme, type Theme} from '../../lib/playground/theme/theme';
import {useInterfaceTheme} from './InterfaceTheme';
import {Switch} from '../ui/switch';
import {Slider} from '../ui/slider';
import {useSettings} from '../../contexts/SettingsContext';

const FONT_CSS: Record<Theme['font'], string> = {serif: "'Iowan Old Style',Palatino,Georgia,serif", sans: 'system-ui,sans-serif', rounded: "ui-rounded,'Arial Rounded MT Bold',system-ui,sans-serif"};

// A tiny living postcard of a theme: its sky, a card, the accent pill and a line of text.
function Postcard({t}: {t: Theme}) {
  return (
    <div className="relative h-24 overflow-hidden" style={{background: `radial-gradient(120% 90% at 50% -20%, ${t.glow}, ${t.background} 70%)`, borderRadius: t.radius === 'round' ? '1rem' : '.5rem'}}>
      <div className="absolute left-3 right-3 top-3 p-2.5" style={{background: t.card, opacity: t.cardStyle === 'glass' ? 0.88 : 1, borderRadius: t.radius === 'round' ? '.85rem' : '.4rem', boxShadow: t.cardStyle === 'soft' ? `0 10px 24px -12px ${t.text}55` : 'none'}}>
        <div className="text-[13px] font-semibold leading-tight" style={{color: t.text, fontFamily: FONT_CSS[t.font]}}>Good morning</div>
        <div className="mt-1.5 flex items-center gap-1.5">
          <span className="h-3.5 w-12 rounded-full" style={{background: t.accent}} />
          <span className="h-1.5 w-10 rounded-full opacity-40" style={{background: t.text}} />
        </div>
      </div>
    </div>
  );
}

function Choice<T extends string>({label, value, options, onChange}: {label: string; value: T; options: [T, string][]; onChange(v: T): void}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={label}>
        {options.map(([v, text]) => (
          <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}
            className={'rounded-full border px-3 py-1.5 text-sm transition ' + (value === v ? 'border-primary bg-primary text-primary-foreground' : 'hover:border-primary/60')}>{text}</button>
        ))}
      </div>
    </div>
  );
}

const Section = ({title, hint, children}: {title: string; hint: string; children: ReactNode}) => (
  <section className="space-y-4 rounded-2xl border bg-card p-5">
    <div><h2 className="text-lg font-semibold">{title}</h2><p className="text-sm text-muted-foreground">{hint}</p></div>
    {children}
  </section>
);

const newId = (name: string) => ('custom-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) + '-' + Date.now().toString(36)).slice(0, 48);

// The globe's own turn: on or off and how fast. It always stops while you touch it and waits 20 s.
function GlobeTurn() {
  const {settings, updateSetting} = useSettings();
  return (
    <Section title="Globe" hint="It stops the moment you touch it, and turns again slowly after 20 seconds of rest.">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <Label htmlFor="globe-turn">Turn on its own</Label>
        <Switch id="globe-turn" checked={settings.autoRotate} onCheckedChange={v => updateSetting('autoRotate', v)} />
      </div>
      <div className="space-y-2">
        <div className="flex justify-between"><Label id="globe-speed">Speed</Label><span className="text-sm text-muted-foreground">{settings.globeRotationSpeed}x</span></div>
        <Slider aria-labelledby="globe-speed" disabled={!settings.autoRotate} value={[settings.globeRotationSpeed]} min={0.1} max={3} step={0.1} onValueChange={([v]) => updateSetting('globeRotationSpeed', v)} />
      </div>
    </Section>
  );
}

export function MakeItYours() {
  const {theme, state, setActive, saveCustom, removeCustom, preview, reset} = useInterfaceTheme();
  const [draft, setDraft] = useState<Theme | null>(null);
  const [note, setNote] = useState('');
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => () => preview(null), [preview]);

  const edit = (patch: Partial<Theme>) => { const next = {...(draft ?? {...theme, name: theme.name.startsWith('My ') ? theme.name : 'My ' + theme.name}), ...patch}; setDraft(next); preview(next); };
  const cancel = () => { setDraft(null); preview(null); };
  const report = draft ? autoFixContrast(draft) : null;
  const isCustom = (id: string) => state.custom.some(c => c.id === id);

  const save = () => {
    if (!draft) return;
    try {
      const fixed = autoFixContrast(draft).theme;
      const t = validateTheme({...fixed, id: isCustom(draft.id) ? draft.id : newId(draft.name || 'theme')});
      saveCustom(t); setDraft(null); setNote(`Saved “${t.name}”.`);
    } catch (e) { setNote((e as Error).message); }
  };
  const download = (t: Theme) => {
    const url = URL.createObjectURL(new Blob([exportTheme(t)], {type: 'application/json'}));
    const a = Object.assign(document.createElement('a'), {href: url, download: `${t.id}.playground-theme.json`}); a.click(); URL.revokeObjectURL(url);
  };
  const load = async (f: File | undefined) => {
    if (!f) return;
    try {
      const t = importTheme(await f.text());
      const clash = presets.some(p => p.id === t.id) || isCustom(t.id);
      saveCustom(clash ? {...t, id: newId(t.name)} : t); setNote(`Imported “${t.name}”.`);
    } catch (e) { setNote((e as Error).message); }
    if (file.current) file.current.value = '';
  };

  const t = draft ?? theme;
  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h2 className="text-2xl font-semibold">Make it yours</h2>
        <p className="text-sm text-muted-foreground">Your Playground, your colours. Pick a mood or shape your own, like dressing your avatar. Everything changes as you go.</p>
      </header>

      <Section title="Moods" hint="Tap one to wear it. Night Gold is home.">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[...presets, ...state.custom].map(p => {
            const on = !draft && theme.id === p.id;
            return (
              <button key={p.id} type="button" onClick={() => { cancel(); setActive(p.id); }} aria-pressed={on}
                className={'group space-y-2 rounded-2xl border p-2 text-left transition hover:-translate-y-0.5 ' + (on ? 'border-primary ring-2 ring-primary/40' : 'hover:border-primary/60')}>
                <Postcard t={p} />
                <span className="flex items-center justify-between px-1 text-sm font-medium">{p.name}{on && <span aria-hidden>✓</span>}</span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => { cancel(); reset(); setNote('Back to Night Gold.'); }}>Reset to Night Gold</Button>
        </div>
      </Section>

      <Section title="Shape your own" hint="Start from what you're wearing. Nothing is kept until you save.">
        <div className="grid gap-3 sm:grid-cols-5">
          {([['accent', 'Accent'], ['background', 'Sky'], ['glow', 'Glow'], ['card', 'Cards'], ['text', 'Words']] as const).map(([k, label]) => (
            <label key={k} className="flex items-center gap-2 rounded-2xl border p-2 text-sm">
              <input type="color" value={t[k]} onChange={e => edit({[k]: e.target.value})} aria-label={label} className="h-9 w-9 cursor-pointer rounded-full border-0 bg-transparent p-0" />
              {label}
            </label>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Choice label="Corners" value={t.radius} onChange={v => edit({radius: v})} options={[['soft', 'Soft'], ['round', 'Round']]} />
          <Choice label="Cards" value={t.cardStyle} onChange={v => edit({cardStyle: v})} options={[['glass', 'Glass'], ['solid', 'Solid'], ['soft', 'Soft shadow']]} />
          <Choice label="Headings" value={t.font} onChange={v => edit({font: v})} options={[['serif', 'Storybook serif'], ['sans', 'Clean sans'], ['rounded', 'Rounded']]} />
          <Choice label="Icons" value={t.icons} onChange={v => edit({icons: v})} options={[['emoji', 'Emoji 🌱'], ['line', 'Line icons']]} />
          <Choice label="Motion" value={t.motion} onChange={v => edit({motion: v})} options={[['full', 'Full'], ['gentle', 'Gentle'], ['still', 'Still']]} />
          <Choice label="Globe" value={t.globe} onChange={v => edit({globe: v})} options={[['night', 'Night lights'], ['day', 'Day'], ['minimal', 'Minimal']]} />
        </div>

        {report && report.fixed.length > 0 && (
          <div role="status" className="space-y-2 rounded-2xl border border-dashed border-primary/70 p-3 text-sm">
            <p>💛 Some words would be hard to read here (words {contrast(draft!.text, draft!.card).toFixed(1)}:1, accent {contrast(draft!.accent, draft!.card).toFixed(1)}:1; easy reading needs 4.5:1 and 3:1).
              Playground already shows a readable version; saving keeps it.</p>
            <Button size="sm" variant="outline" onClick={() => edit(report.theme)}>Use the readable colours</Button>
          </div>
        )}

        {draft && (
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-[12rem] flex-1 space-y-1.5"><Label htmlFor="theme-name">Name</Label>
              <Input id="theme-name" value={draft.name} maxLength={40} onChange={e => edit({name: e.target.value})} /></div>
            <Button onClick={save} disabled={!draft.name.trim()}>Save theme</Button>
            <Button variant="ghost" onClick={cancel}>Undo changes</Button>
          </div>
        )}
      </Section>

      <Section title="Your themes" hint="Keep several, share them as a small file, bring one in from a friend.">
        {state.custom.length === 0 ? <p className="text-sm text-muted-foreground">No saved themes yet.</p> : (
          <ul className="space-y-2">
            {state.custom.map(c => (
              <li key={c.id} className="flex flex-wrap items-center gap-2 rounded-2xl border p-2">
                <span className="h-6 w-6 rounded-full" style={{background: `linear-gradient(135deg, ${c.background} 50%, ${c.accent} 50%)`}} aria-hidden />
                <span className="flex-1 text-sm font-medium">{c.name}</span>
                <Button size="sm" variant="ghost" onClick={() => { cancel(); setActive(c.id); }}>Wear</Button>
                <Button size="sm" variant="ghost" onClick={() => { setDraft(c); preview(c); }}>Edit</Button>
                <Button size="sm" variant="ghost" onClick={() => download(c)}>Export</Button>
                <Button size="sm" variant="ghost" onClick={() => removeCustom(c.id)} aria-label={`Delete ${c.name}`}>Delete</Button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => download(theme)}>Export what I'm wearing</Button>
          <Button variant="outline" onClick={() => file.current?.click()}>Import a theme</Button>
          <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={e => load(e.target.files?.[0])} aria-label="Theme file" />
        </div>
      </Section>
      <GlobeTurn/>
      {note && <p role="status" className="text-sm text-primary">{note}</p>}
      <p className="text-xs text-muted-foreground">Saved on this device. {DEFAULT_THEME.name} is always one tap away.</p>
    </div>
  );
}
