import {useEffect, useState} from 'react';
import {Link} from 'react-router-dom';
import {Button} from '../ui/button';
import {useIdentity} from '../../contexts/IdentityContext';
import {adapter, isPreview} from '../../lib/playground/adapter';
import type {MissionState, MissionSummary} from '../../../docs/missions/adapter-contract.v1';
import {fieldPacket, missionModes, pipeline, pipelineSteps, preparationChecks, siteCheck, type SiteChoice, type WorldPath} from '../../lib/playground/regenerative-bridge';

function download(name: string, data: unknown) {
  const u = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'}));
  const a = document.createElement('a');
  a.href = u; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
}

const siteOptions: {value: string; label: string}[] = [
  {value: 'public', label: 'Public land with open access'},
  {value: 'own', label: 'Land I own or legally control'},
  {value: 'host', label: 'A host site with written permission'},
];

export function FieldPipeline({path, learned}: {path: WorldPath; learned: boolean}) {
  const {session} = useIdentity();
  const modes = missionModes(path);
  const [missionId, setMissionId] = useState(modes[0].id);
  const [checks, setChecks] = useState<boolean[]>(preparationChecks.map(() => false));
  const [siteValue, setSiteValue] = useState('public');
  const [status, setStatus] = useState<MissionSummary['status'] | null>(null);
  const [instance, setInstance] = useState<MissionState | null>(null);
  const [notice, setNotice] = useState('');
  const mission = modes.find((m) => m.id === missionId) ?? modes[0];
  const site: SiteChoice = siteValue.startsWith('named:') ? {kind: 'named', siteId: siteValue.slice(6)} : {kind: siteValue as 'public' | 'own' | 'host'};
  const siteResult = siteCheck(mission, site);

  useEffect(() => {
    let active = true;
    setStatus(null); setInstance(null);
    adapter.getMission({id: mission.id, version: mission.version}).then((m) => { if (active) setStatus(m.status); }).catch(() => { if (active) setStatus(null); });
    if (!isPreview && session) adapter.getMyMissions().then((page) => {
      const found = page.items.find((i) => i.mission.id === mission.id && i.mission.version === mission.version);
      if (active) setInstance(found?.state ?? null);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [mission.id, mission.version, session]);

  const view = pipeline({learned, preparation: checks, missionStatus: status, instanceState: instance});
  const draftParam = status === 'published' ? '' : '&draft=1';
  return <section className="space-y-3 rounded-xl border bg-card p-4" aria-label="From virtual learning to a real mission">
    <h3 className="text-lg font-semibold">Take it into the real world</h3>
    <label className="block text-sm">Real mission from the library
      <select className="mt-1 block w-full rounded border bg-background p-2" value={missionId} onChange={(e) => { setMissionId(e.target.value); setChecks(preparationChecks.map(() => false)); setNotice(''); }}>
        {modes.map((m) => <option key={m.id} value={m.id}>{m.title} · {m.status} · {m.remote ? 'remote possible' : 'on location'}</option>)}
      </select>
    </label>
    <ol className="flex flex-wrap gap-1" aria-label="Mission pipeline">
      {pipelineSteps.map((s, i) => <li key={s} aria-current={i === view.step ? 'step' : undefined} className={'rounded-md border px-2 py-1 text-xs ' + (i < view.step ? 'bg-emerald-50 text-emerald-900' : i === view.step ? 'bg-[#173e36] text-white' : 'text-muted-foreground')}>{i + 1}. {s}</li>)}
    </ol>
    <p role="status" className="rounded-lg bg-muted p-3 text-sm"><strong>{view.title}:</strong> {view.next}</p>
    {!instance && <fieldset className="space-y-2">
      <legend className="text-sm font-medium">Preparation (self-reported)</legend>
      {preparationChecks.map((c, i) => <label key={c} className="flex gap-2 text-sm"><input type="checkbox" checked={checks[i]} onChange={(e) => setChecks((old) => old.map((v, j) => j === i ? e.target.checked : v))}/>{c}</label>)}
      <label className="block text-sm">Where will you work?
        <select className="mt-1 block w-full rounded border bg-background p-2" value={siteValue} onChange={(e) => setSiteValue(e.target.value)}>
          {siteOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          {path.siteId && <option value={'named:' + path.siteId}>{path.worldTitle} (on site)</option>}
        </select>
      </label>
      <p className={'text-xs ' + (siteResult.allowed ? 'text-muted-foreground' : 'text-red-700')}>{siteResult.reason}</p>
    </fieldset>}
    <div className="flex flex-wrap gap-2">
      {!instance && <Button disabled={!checks.every(Boolean) || !siteResult.allowed} onClick={() => {
        try { download('field-preparation-' + mission.id + '.json', fieldPacket(mission, checks, site)); setNotice('Preparation packet saved to this device. It is not evidence or permission.'); }
        catch (e) { setNotice(e instanceof Error ? e.message : 'Could not prepare packet'); }
      }}>Download preparation packet</Button>}
      <Button asChild variant="outline"><Link to={'/missions/' + mission.id + '?version=' + mission.version + draftParam}>{view.canAccept ? 'Open mission to accept' : 'Read mission'}</Link></Button>
      {instance && <Button asChild variant="outline"><Link to="/my-missions">Submit or track evidence</Link></Button>}
    </div>
    {notice && <p role="status" className="text-sm">{notice}</p>}
    <p className="text-xs text-muted-foreground">Proposed {mission.xp} XP is awarded only after an independent steward verifies private evidence for a published mission. XP cannot be cashed in and never converts to tokens. No land access is granted here.</p>
  </section>;
}
