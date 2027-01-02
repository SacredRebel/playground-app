import {useEffect, useState} from 'react';
import {Link} from 'react-router-dom';
import {Button} from '../ui/button';
import {CONTROL} from '../kit/Field';
import {useIdentity} from '../../contexts/IdentityContext';
import {adapter, isPreview} from '../../lib/playground/adapter';
import type {MissionState, MissionSummary} from '../../../docs/missions/adapter-contract.v1';
import {catalogMission, fieldPacket, pipeline, pipelineSteps, preparationChecks, siteCheck, type SiteChoice} from '../../lib/playground/mission-pipeline';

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

export function FieldPipeline({missionRef,quiet}: {missionRef: {id:string;version:number};quiet?:boolean}) {
  const mission=catalogMission(missionRef);
  return mission ? <Preparation key={mission.id+':'+mission.version} mission={mission} quiet={quiet}/> : null;
}
function Preparation({mission,quiet}: {mission:NonNullable<ReturnType<typeof catalogMission>>;quiet?:boolean}) {
  const {session} = useIdentity();
  const [learned,setLearned]=useState(false);
  const [checks, setChecks] = useState<boolean[]>(preparationChecks.map(() => false));
  const [siteValue, setSiteValue] = useState('public');
  const [status, setStatus] = useState<MissionSummary['status'] | null>(null);
  const [instance, setInstance] = useState<MissionState | null>(null);
  const [notice, setNotice] = useState('');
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
  return <section className="space-y-3" aria-label="Mission preparation">
    <ol className="flex flex-wrap gap-1" aria-label="Mission pipeline">
      {pipelineSteps.map((s, i) => <li key={s} aria-current={i === view.step ? 'step' : undefined} className={'rounded-full border px-2.5 py-1 text-xs ' + (i < view.step ? 'bg-emerald-50 text-emerald-900' : i === view.step ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}>{i + 1}. {s}</li>)}
    </ol>
    <p role="status" className="rounded-lg bg-muted p-3 text-sm"><strong>{view.title}:</strong> {view.next}</p>
    {!instance && <fieldset className="space-y-2">
      <legend className="text-sm font-medium">Preparation (self-reported)</legend>
      <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5 shrink-0" checked={learned} onChange={e=>setLearned(e.target.checked)}/>I completed preparatory learning.</label>
      {preparationChecks.map((c, i) => <label key={c} className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5 shrink-0" checked={checks[i]} onChange={(e) => setChecks((old) => old.map((v, j) => j === i ? e.target.checked : v))}/>{c}</label>)}
      <label className="block text-sm">Where will you work?
        <select className={CONTROL+' mt-1'} value={siteValue} onChange={(e) => setSiteValue(e.target.value)}>
          {siteOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </label>
      <p className={'text-xs ' + (siteResult.allowed ? 'text-muted-foreground' : 'text-destructive')}>{siteResult.reason}</p>
    </fieldset>}
    <div className="flex flex-wrap gap-2">
      {!instance && <Button variant={quiet?'outline':'default'} disabled={!learned || !checks.every(Boolean) || !siteResult.allowed} onClick={() => {
        try { download('field-preparation-' + mission.id + '.json', fieldPacket(mission, checks, site)); setNotice('Preparation packet saved to this device. It is not evidence or permission.'); }
        catch (e) { setNotice(e instanceof Error ? e.message : 'Could not prepare packet'); }
      }}>Download preparation packet</Button>}
      {!instance && siteResult.allowed && !(learned && checks.every(Boolean)) && <p className="w-full text-xs text-muted-foreground">Tick every preparation check above to download the packet.</p>}
      {instance && <Button asChild variant="outline"><Link to="/my-missions">Submit or track evidence</Link></Button>}
    </div>
    {notice && <p role="status" className="text-sm">{notice}</p>}
    <p className="text-xs text-muted-foreground">Proposed {mission.xp} XP is awarded only after an independent steward verifies private evidence for a published mission. XP cannot be cashed in and never converts to tokens. No land access is granted here.</p>
  </section>;
}
