import {useState, type CSSProperties, type ReactNode} from 'react';
import {Link, useSearchParams} from 'react-router-dom';
import {Page, EmptyState} from '@/components/kit/Page';
import {EarlierIdeas} from '@/components/kit/EarlierIdeas';
import {Section, Row, Fold, FoldGroup} from '@/components/kit/Section';
import {Chip, type ChipKind} from '@/components/kit/Chip';
import {Field, CONTROL} from '@/components/kit/Field';
import {useConfirm} from '@/components/kit/Confirm';
import {LoadingCards, SceneLoader, ErrorNote, PreviewNote, SeedOfLife} from '@/components/kit/Status';
import {MEMBERS_LOCK} from '@/components/kit/MembersGate';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {toast} from '@/hooks/use-toast';
import {presets, themeVars, type Theme} from '@/lib/playground/theme/theme';
import {DREAM_LIGHT, pageVars} from '@/lib/playground/theme/dream';
import {TabRow} from '@/components/kit/TabRow';
import {PLACES} from '@/lib/playground/navigation';

// The brand kit on one page (/style, not in the menu): every shared piece, so the look can be judged by eye.
// Add a piece here whenever the kit gains one.
const CHIPS: ChipKind[] = ['preview', 'demo', 'concept', 'proposal', 'soon'];

export default function Style() {
  const [params] = useSearchParams();
  const [crash, setCrash] = useState(params.get('crash') === '1');
  if (crash) throw new Error('Style page: crash screen demonstration');
  return (
    <Page emoji="🎨" eyebrow="Brand kit · Playground style" title="Style" purpose="Every shared piece of the Playground interface in one place. Pages use these; nothing here is invented data.">
      <p className="text-sm text-muted-foreground">For designers and developers: the kit's pieces are below, in the archive fold.</p>
      <EarlierIdeas>
      <Themes />
      <Type />
      <Cards />
      <Section title="Tabs" hint="One row, on top of the page. The menu names places; the tabs name the pages inside one."><TabRow label="Example" tabs={PLACES[1].tabs} active={PLACES[1].tabs[0]}/></Section>
      <Buttons />
      <Fields />
      <Chips />
      <Dialogs />
      <States onCrash={() => setCrash(true)} />
      </EarlierIdeas>
    </Page>
  );
}

function Grid({children}: {children: ReactNode}) {
  return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{children}</div>;
}

function Themes() {
  return (
    <Section emoji="🌈" title="Colours per theme" hint="Dream light is Night Gold by day. Then the eight themes a person can choose. Five colours each: background, glow, card, accent, text. Everything else is mixed from them.">
      <Grid><ThemeCard theme={DREAM_LIGHT} vars={pageVars(DREAM_LIGHT, true, false)}/>{presets.map(t => <ThemeCard key={t.id} theme={t}/>)}</Grid>
    </Section>
  );
}

function ThemeCard({theme, vars = themeVars(theme)}: {theme: Theme; vars?: Record<string, string>}) {
  const swatches: [string, string][] = [['Background', theme.background], ['Glow', theme.glow], ['Card', theme.card], ['Accent', theme.accent], ['Text', theme.text]];
  return (
    <div style={{...vars, background: `radial-gradient(ellipse at 50% 0%, ${theme.glow}, ${theme.background} 70%)`} as CSSProperties}
      className="min-w-0 space-y-3 rounded-3xl p-4 text-[var(--pg-text)] [color-scheme:var(--pg-scheme)]">
      <p className="pg-heading text-lg">{theme.name}</p>
      <ul className="space-y-1.5">{swatches.map(([name, hex]) => (
        <li key={name} className="flex items-center gap-2 text-xs">
          <span className="h-6 w-6 shrink-0 rounded-full border border-[color-mix(in_srgb,var(--pg-text)_20%,transparent)]" style={{background: hex}}/>
          <span className="min-w-0 flex-1">{name}</span>
          <span className="font-mono opacity-70">{hex}</span>
        </li>
      ))}</ul>
      <div className="space-y-2 rounded-2xl bg-[var(--pg-card)] p-3">
        <p className="text-sm">A card in {theme.name}</p>
        <div className="flex flex-wrap gap-2"><Button size="sm">Main</Button><Chip kind="preview"/></div>
      </div>
    </div>
  );
}

function Type() {
  return (
    <Section emoji="🔤" title="Type" hint="Serif headings in the theme's heading font, sans-serif text. Nothing smaller than 12 px.">
      <div className="space-y-3">
        <p className="pg-heading text-3xl text-[color-mix(in_srgb,var(--pg-accent)_55%,var(--pg-text))] sm:text-4xl">Page title</p>
        <p className="pg-heading text-2xl">Section title</p>
        <p className="pg-heading text-lg">Card title</p>
        <p>Body text: what a page is for, in one or two plain sentences.</p>
        <p className="text-sm text-muted-foreground">Small text: hints and details under a title.</p>
        <p className="text-xs uppercase tracking-[.2em] text-primary">Eyebrow · the small label above a title</p>
      </div>
    </Section>
  );
}

function Cards() {
  return (
    <Section emoji="🃏" title="Cards and surfaces" hint="The round soft card holds every section. Glass is for things that float over a scene, like the header and the globe filters.">
      <div className="grid gap-4 md:grid-cols-2">
        <Section title="A card section" hint="Title, a one-line hint, then its content." demo>
          <ul className="space-y-2">
            <Row title="A row" detail="With a detail under it" end="Value"/>
            <Row title="Another row" end={<Chip kind="concept"/>}/>
          </ul>
          <FoldGroup title="Closed rows of one kind"><Fold flat emoji="🌿" title="A row that opens" count={2}><p className="text-sm">Its words.</p></Fold><Fold flat emoji="🌱" title="Another one"><p className="text-sm">Its words.</p></Fold></FoldGroup>
        </Section>
        <div className="space-y-4">
          <div className="pg-glass rounded-full px-5 py-3 text-sm">Glass surface (header, globe filters, menu)</div>
          <div className="pg-hairline pg-glow rounded-3xl p-5 text-sm">Gold hairline with the soft glow</div>
          <EmptyState emoji="🌱" title="Empty state">What is missing, and one thing to do about it.</EmptyState>
        </div>
      </div>
    </Section>
  );
}

function Buttons() {
  return (
    <Section emoji="🔘" title="Buttons" hint="One look per job. Every button is at least 44 px to tap.">
      <div className="flex flex-wrap items-center gap-3">
        <Button>Main action</Button>
        <Button variant="outline">Secondary</Button>
        <Button variant="ghost">Quiet</Button>
        <Button variant="destructive">Delete</Button>
        <Button disabled>Saving…</Button>
        <Button asChild variant="link"><Link to="/help">A text link</Link></Button>
      </div>
    </Section>
  );
}

function Fields() {
  return (
    <Section emoji="✏️" title="Form fields" hint="A label, the control, then a hint or an error. 44 px tall, in the theme's colours.">
      <div className="grid gap-4 md:grid-cols-2">
        <Field id="style-name" label="Your name" hint="Shown on your profile."><Input id="style-name" className={CONTROL} placeholder="River"/></Field>
        <Field id="style-kind" label="Kind of mission">
          <select id="style-kind" className={CONTROL} defaultValue="land"><option value="land">Land care</option><option value="build">Building</option><option value="learn">Learning</option></select>
        </Field>
        <Field id="style-note" label="A longer note"><textarea id="style-note" className={CONTROL} rows={3} placeholder="Write a few lines…"/></Field>
        <Field id="style-email" label="Email" error="This does not look like an email address."><Input id="style-email" className={CONTROL} defaultValue="river@" aria-invalid aria-describedby="style-email-error"/></Field>
      </div>
    </Section>
  );
}

function Chips() {
  return (
    <Section emoji="🏷️" title="Labels" hint="Small honest labels: they say what a thing really is.">
      <div className="flex flex-wrap gap-2">{CHIPS.map(k => <Chip key={k} kind={k}/>)}</div>
    </Section>
  );
}

function Dialogs() {
  const confirm = useConfirm();
  const [answer, setAnswer] = useState<string>();
  return (
    <Section emoji="💬" title="Confirm dialog and messages" hint="Ask before anything that cannot be undone. A short message confirms what worked and fades on its own.">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" onClick={async () => setAnswer(await confirm({title: 'Delete this map?', body: 'It cannot be brought back.', confirm: 'Delete', danger: true}) ? 'You chose Delete.' : 'You chose Cancel.')}>Open the confirm dialog</Button>
        <Button variant="outline" onClick={() => toast({title: 'Saved', description: 'Your changes are kept.'})}>Show a success message</Button>
        {answer && <p role="status" className="text-sm text-muted-foreground">{answer}</p>}
      </div>
    </Section>
  );
}

function States({onCrash}: {onCrash: () => void}) {
  return (
    <Section emoji="⏳" title="Loading, empty, error and preview" hint="One look for each moment. A page never shows “nothing here” while it is still loading.">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2"><p className="text-sm font-medium">A page loading</p><LoadingCards count={2}/></div>
        <div className="space-y-2"><p className="text-sm font-medium">A 3D scene opening</p><div className="relative h-56 overflow-hidden rounded-3xl"><SceneLoader inline what="the globe"/></div></div>
        <div className="space-y-2"><p className="text-sm font-medium">Something failed</p><ErrorNote title="Missions could not load." onRetry={() => toast({title: 'Trying again…'})}>Everything else on this page still works.</ErrorNote></div>
        <div className="space-y-2"><p className="text-sm font-medium">A preview</p><PreviewNote what="your wallet"/></div>
      </div>
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Button variant="outline" onClick={onCrash}>Show the crash screen</Button>
        <Button asChild variant="outline"><Link to="/a-page-that-does-not-exist">Show page not found</Link></Button>
        <span className="flex items-center gap-2 text-sm text-muted-foreground"><SeedOfLife className="h-6 w-6 text-primary"/>Members lock: {MEMBERS_LOCK ? 'on' : 'off'} (Rule 2, switched on by Paul later)</span>
      </div>
    </Section>
  );
}
