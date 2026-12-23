import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, PerformanceMonitor } from '@react-three/drei';
import { useInterfaceTheme } from './theme/InterfaceTheme';
import * as THREE from 'three';
import useNodes, { type Node } from '../hooks/useNodes';
import { GlobeObject } from './globe/GlobeObject';
import { MIN_ALT, type GlobeApi } from './globe/ClusterLayer';
import { SceneLoader } from './kit/Status';
import { Chip, stageKind } from './kit/Chip';
import type { Cluster } from '../lib/playground/globe/cluster';
import { EARTH_RADIUS } from './globe/geo';
import { useSettings } from '../contexts/SettingsContext';
import { useImageryCredit } from './globe/closeImagery';
import { ImageryCreditPill } from './globe/CloseImageryLayer';
import { ground, useGroundClose } from './globe/groundView';

interface Globe3DProps {
  onSelect: (id: string) => void;
  nodes?: Node[];
  api?: MutableRefObject<GlobeApi | null>;
  /** Show the close-up imagery credit inside the globe; Home puts it in its own credit line instead. */
  ownCredit?: boolean;
  /** Something covers the globe: it loads, but does not spend time drawing. */
  covered?: boolean;
  /** Arrive gently the first time it is seen. */
  opening?: boolean;
}

const MAX_DISTANCE = EARTH_RADIUS * 6;
const onVisibility = (f: () => void) => { document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); };

const STATUS_COLOR = { verified: '#39846b', concept: '#4c7299', proposal: '#a97d3e', demo: '#777777' } as const;
const PILL = 'whitespace-nowrap rounded-full border border-[color-mix(in_srgb,var(--pg-accent)_60%,transparent)] bg-[color-mix(in_srgb,var(--pg-bg)_80%,transparent)] text-[var(--pg-text)] shadow-[0_0_14px_color-mix(in_srgb,var(--pg-accent)_45%,transparent)] transition-colors hover:bg-[var(--pg-card)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--pg-accent)]';

// A label looks as slim as before; what answers a tap is 44 px high.
const TAP = " relative after:absolute after:inset-x-0 after:top-1/2 after:h-11 after:-translate-y-1/2 after:content-['']";

// Fit the globe to the narrower side of the view (phones get a farther camera).
function FitCamera({ turn }: { turn: MutableRefObject<{ rest: number }> }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const vfov = THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * (size.width / size.height));
    // Never past the farthest zoom: the globe would count as zoomed in, and never turn (it did not, on phones).
    const distance = Math.min(MAX_DISTANCE, EARTH_RADIUS / Math.sin(0.37 * Math.min(vfov, hfov)));
    camera.position.set(0, distance * 0.5, distance * 0.866);
    camera.lookAt(0, 0, 0);
    turn.current.rest = distance;
  }, [camera, size.width, size.height, turn]);
  return null;
}

// Turning follows the height: close to the ground a drag moves the land about as far as the hand, like a map.
function ZoomFeel({ turn }: { turn: MutableRefObject<{ rest: number }> }) {
  const { camera, controls } = useThree();
  useFrame(() => {
    const c = controls as unknown as { rotateSpeed?: number } | null, rest = turn.current.rest - EARTH_RADIUS;
    const alt = camera.position.length() - EARTH_RADIUS;
    // Below the original closest zoom (only reachable with close imagery) a drag keeps moving the land about as far as the hand.
    if (c && rest > 0) c.rotateSpeed = 0.4 * THREE.MathUtils.clamp(alt / rest, 0.02, 1) * Math.min(1, alt / MIN_ALT);
  });
  return null;
}

// The drawing loop does not restart by itself after a rest.
function Wake({ loop }: { loop: string }) {
  const invalidate = useThree(s => s.invalidate);
  useEffect(() => { invalidate(); }, [loop, invalidate]);
  return null;
}

function Stars() {
  const geometry = useMemo(() => {
    const p: number[] = [];
    for (let i = 0; i < 700; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(45 + Math.random() * 20);
      p.push(v.x, v.y, v.z);
    }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <points geometry={geometry} raycast={() => null}><pointsMaterial color="#FFF3D6" size={0.12} sizeAttenuation transparent opacity={0.75} depthWrite={false} /></points>;
}

const Globe3D: React.FC<Globe3DProps> = ({ onSelect, nodes, api, ownCredit = true, covered = false, opening = false }) => {
  const hidden = useSyncExternalStore(onVisibility, () => document.hidden);
  const loop = hidden ? 'never' : covered ? 'demand' : 'always';
  const [slow, setSlow] = useState(false);
  const imageryCredit = useImageryCredit();
  const close = useGroundClose();
  const fallbackNodes = useNodes(nodes === undefined);
  const list = nodes ?? fallbackNodes;
  const byId = useMemo(() => new Map(list.map(n => [n.id, n])), [list]);
  const [clusters, setClusters] = useState<Cluster[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const elements = useRef(new Map<string, HTMLElement>());
  const ownApi = useRef<GlobeApi | null>(null), globeApi = api ?? ownApi;
  // Any touch, drag, wheel, pinch or fly-to stops the turning (see lib/playground/globe/turn.ts).
  const turn = useRef<{ last: number | null; rest: number }>({ last: null, rest: 0 });
  const focus = useCallback(() => { turn.current.last = performance.now(); }, []);
  const held = useRef(false);
  const [globeReady, setGlobeReady] = useState(false);
  const [hereId, setHereId] = useState<string | null>(null);
  const here = hereId ? byId.get(hereId) : undefined;
  // A wheel turn over a label (they sit right on the places) still zooms the globe, toward that place.
  const canvas = useRef<HTMLCanvasElement>(null);
  const passWheel = (e: React.WheelEvent) => { canvas.current?.dispatchEvent(new WheelEvent('wheel', e.nativeEvent)); };
  const { settings } = useSettings();
  const { theme, still } = useInterfaceTheme();

  return (
    <div className="absolute inset-0" style={{ zIndex: 0 }} onPointerDownCapture={focus} onWheelCapture={focus} onTouchStartCapture={focus}>
      {!globeReady && <div className="pointer-events-none absolute inset-0 z-10"><SceneLoader inline what="the globe" /></div>}
      <Canvas ref={canvas} resize={{ offsetSize: true }} frameloop={loop} dpr={slow ? 0.75 : [1, settings.renderQuality === 'low' ? 1 : settings.renderQuality === 'medium' ? 1.25 : 1.5]} camera={{ position: [0, 3, 9], fov: 45, near: 0.005, far: 200 }} gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}>
        <Wake loop={loop} />
        {/* No graphics card: fewer pixels on the globe. The names are page text and stay sharp. */}
        {globeReady && loop === 'always' && !slow && <PerformanceMonitor onDecline={() => setSlow(true)} />}
        <FitCamera turn={turn} />
        <ZoomFeel turn={turn} />
        {settings.backgroundEffects && <Stars />}
        <Suspense fallback={null}>
          <GlobeObject
            nodes={list}
            onClusters={setClusters}
            elements={elements}
            api={globeApi}
            onFocus={focus}
            onNear={setHereId}
            onPlace={id => { if (byId.has(id)) onSelect(id); }}
            rotationSpeed={settings.globeRotationSpeed}
            nodeSize={settings.nodeSize}
            showConnections={settings.showConnections}
            autoRotate={settings.autoRotate}
            turn={turn}
            opening={opening}
            still={still}
            look={theme.globe}
            accent={theme.accent}
          />
          <Ready onReady={() => setGlobeReady(true)} />
        </Suspense>
        <OrbitControls
          makeDefault
          onStart={() => { held.current = true; focus(); }}
          onEnd={() => { held.current = false; focus(); }}
          // Only a person's drag counts: the camera fitting itself at load must not stop the first turn.
          onChange={() => { if (held.current) focus(); }}
          enablePan={false}
          minDistance={EARTH_RADIUS + MIN_ALT}
          maxDistance={MAX_DISTANCE}
          rotateSpeed={0.4}
          zoomSpeed={0.6}
          minPolarAngle={Math.PI * 0.1}
          maxPolarAngle={Math.PI * 0.9}
          enableDamping
          dampingFactor={0.05}
        />
      </Canvas>
      <div data-globe-names className="pointer-events-none absolute inset-0 overflow-hidden" style={{ zIndex: 5 }} onWheel={passWheel}>
        {clusters.map(c => {
          const lead = byId.get(c.lead);
          if (!lead) return null;
          const members = c.ids.map(id => byId.get(id)!).filter(Boolean);
          const ref = (el: HTMLDivElement | null) => { if (el) elements.current.set(c.lead, el); else elements.current.delete(c.lead); };
          const hub = lead.id === 'lemuria';
          const label = (n: Node) => `${n.name}, ${n.listed ? 'listed, not verified' : n.online ? 'online community' : n.stage ?? n.status}. Open community card`;
          // Places at (nearly) the same spot never split by zooming: list them instead.
          const zoomOrList = () => (members.every(m => kmBetween(m, lead) < 1.5) || globeApi.current?.atClosest() ? setExpanded(expanded === c.lead ? null : c.lead) : globeApi.current?.flyTo(c.lead, { fit: c.ids }));
          return (
            <div key={c.lead} ref={ref} data-ground={lead.online ? undefined : ''} className="absolute left-0 top-0 transition-opacity data-[close]:opacity-80 data-[close]:hover:opacity-100" style={{ transform: 'translate(-999px,-999px)' }}>
              {c.ids.length > 1 ? (
                <button type="button" aria-label={`${c.ids.length} communities around ${lead.name}. Zoom in`} aria-expanded={expanded === c.lead} onClick={zoomOrList}
                  className={PILL + TAP + ' pointer-events-auto flex items-center gap-2 py-1 pl-1 pr-3 text-xs font-medium'}>
                  <span className="grid h-7 min-w-7 place-items-center rounded-full bg-[var(--pg-fill)] px-1.5 text-sm font-semibold text-[var(--pg-on-accent)]">{c.ids.length}</span>
                  <span className={hub ? 'text-sm font-semibold' : ''}>{lead.name}</span>
                </button>
              ) : (
                <button type="button" aria-label={label(lead)} onClick={() => globeApi.current?.flyTo(lead.id, { card: true, then: () => onSelect(lead.id) })}
                  className={PILL + TAP + ' pointer-events-auto px-3 py-1 text-xs font-medium'}>
                  <span className={hub ? 'text-sm font-semibold tracking-wide' : ''}>{lead.name}</span>
                  <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle" style={{ background: lead.listed ? 'var(--pg-text)' : STATUS_COLOR[lead.status] }} aria-hidden />
                  <span className="ml-1 text-[11px] uppercase tracking-wider text-[var(--pg-accent)]">{lead.listed ? 'listed' : lead.online ? 'online' : lead.status}</span>
                </button>
              )}
              {expanded === c.lead && c.ids.length > 1 && (
                <ul className="pointer-events-auto absolute left-1/2 top-full mt-2 w-max max-w-[80vw] -translate-x-1/2 space-y-1 rounded-3xl border border-[color-mix(in_srgb,var(--pg-accent)_40%,transparent)] bg-[color-mix(in_srgb,var(--pg-bg)_92%,transparent)] p-1.5">
                  {members.map(m => (
                    <li key={m.id}><button type="button" aria-label={label(m)} onClick={() => { setExpanded(null); onSelect(m.id); }}
                      className="min-h-11 w-full rounded-2xl px-3 py-1.5 text-left text-xs text-[var(--pg-text)] hover:bg-[color-mix(in_srgb,var(--pg-accent)_20%,transparent)]">
                      <span className="font-medium">{m.name}</span> <span className="opacity-70">{m.listed ? 'listed' : m.online ? 'online' : m.status}</span></button></li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
      {ownCredit && <ImageryCreditPill className="absolute bottom-1 left-2 z-20" />}
      {/* Zoomed in near a place: what is here, one tap from its card; and the way back out. */}
      {(here || close) && (
        <div className={`pointer-events-none absolute inset-x-0 ${imageryCredit ? 'bottom-20 sm:bottom-16' : 'bottom-9'} z-20 flex flex-wrap items-center justify-center gap-2 px-3`}>
          {close && <button type="button" onClick={() => ground.back()} className="pg-glass pointer-events-auto flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pg-accent)]"><span aria-hidden>←</span>Back to the globe</button>}
          {here && <div className="pg-glass pointer-events-auto flex max-w-full items-center gap-2 rounded-full py-1.5 pl-4 pr-1.5 text-sm shadow-lg">
            <span className="min-w-0 truncate"><span className="text-xs opacity-70">Here: </span><span className="font-semibold">{here.name}</span></span>
            <Chip kind={stageKind(here)} />
            <button type="button" onClick={() => onSelect(here.id)} className="min-h-11 shrink-0 rounded-full bg-[var(--pg-fill)] px-4 text-sm font-medium text-[var(--pg-on-accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pg-accent)]">Open card</button>
          </div>}
        </div>
      )}
    </div>
  );
};

// Great-circle distance in km.
function kmBetween(a: Node, b: Node) {
  const r = Math.PI / 180, h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

function Ready({ onReady }: { onReady: () => void }) {
  useEffect(onReady, [onReady]);
  return null;
}

export default Globe3D;
