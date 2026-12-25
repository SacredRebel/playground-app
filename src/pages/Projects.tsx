import { PrivateProjectWorkspace } from '../components/playground/PrivateProjectWorkspace';
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Badge } from '../components/ui/badge';
import {
  Plus, Save, FolderOpen, Trash2, Link2, ZoomIn, ZoomOut,
  Maximize2, X, Download, Loader2, Pencil,
} from 'lucide-react';
import { useProjects, Project, ProjectNode, ProjectConnection } from '../hooks/useProjects';
import { githubStorage } from '../services/githubStorage';
import { useToast } from '../hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { Page } from '../components/kit/Page';
import { Card } from '../components/kit/Section';
import { useConfirm } from '../components/kit/Confirm';
import { useBackClose } from '../hooks/useBackClose';
import { EarlierIdeas } from '../components/kit/EarlierIdeas';

// v1.1 Projects: mobile-first mind-map canvas.
// Unified Pointer Events (works for mouse, touch, pen), one-finger drag,
// two-finger pinch zoom, double-tap to add, tap-tap to connect.

const NODE_COLORS = ['#6366f1', '#22c55e', '#eab308', '#ef4444', '#06b6d4', '#ec4899', '#f97316', '#a855f7'];
const NODE_W = 144;
const NODE_H = 64;

type View = { x: number; y: number; s: number };
type DragInfo =
  | { type: 'node'; id: string; grabX: number; grabY: number }
  | { type: 'pan'; startViewX: number; startViewY: number; startSX: number; startSY: number }
  | { type: 'pinch' }
  | null;

export default function Projects() {
  const [legacy, setLegacy] = useState(false);
  useBackClose(legacy, () => setLegacy(false));
  if (legacy) return <LegacyProjects onPrivate={() => setLegacy(false)} />;
  return <Page emoji="📋" eyebrow="Studio · Your projects" title="Projects" purpose="Create and resume your private work.">
      <PrivateProjectWorkspace />
      <EarlierIdeas>
      <Card className="space-y-2">
        <h2 className="font-semibold">Legacy map canvas</h2>
        <p className="text-sm text-muted-foreground">This separate GitHub-backed canvas is not your private project workspace. Do not enter confidential information here. Existing maps are not imported automatically.</p>
        <Button variant="outline" onClick={() => setLegacy(true)}>Open legacy map canvas</Button>
      </Card>
      </EarlierIdeas>
  </Page>;
}

function LegacyProjects({onPrivate}:{onPrivate:()=>void}) {
  const { projects, loading, saving, saveProject, createProject, deleteProject, exportProject } = useProjects();
  const { toast } = useToast();
  const navigate = useNavigate();
  const confirm = useConfirm();

  const [current, setCurrent] = useState<Project | null>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, s: 1 });
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [selectedConn, setSelectedConn] = useState<string | null>(null);
  const [editingNode, setEditingNode] = useState<ProjectNode | null>(null);
  const [connectMode, setConnectMode] = useState(false);
  const [connectFrom, setConnectFrom] = useState<string | null>(null);
  const [showProjects, setShowProjects] = useState(false);
  const [newName, setNewName] = useState('');
  const [dirty, setDirty] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<DragInfo>(null);
  const pinch = useRef({ dist: 0 });
  const moved = useRef(false);
  const lastTap = useRef({ t: 0, x: 0, y: 0 });
  const layerRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const raf = useRef<number | null>(null);
  const lastMove = useRef<{ x: number; y: number } | null>(null);
  const dragNodeEl = useRef<HTMLElement | null>(null);
  const dragPos = useRef({ x: 0, y: 0 });
  const wheelCommit = useRef<ReturnType<typeof setTimeout> | null>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const currentRef = useRef(current);
  currentRef.current = current;

  const connected = githubStorage.isConfigured();

  // Auto-open the most recent project once loaded
  useEffect(() => {
    if (!current && projects.length > 0) setCurrent(projects[0]);
  }, [projects, current]);

  const mutate = useCallback((fn: (p: Project) => Project) => {
    setCurrent((p) => (p ? fn(p) : p));
    setDirty(true);
  }, []);

  const rel = (e: { clientX: number; clientY: number }) => {
    const r = containerRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const toWorld = (sx: number, sy: number, v: View = viewRef.current) => ({
    x: (sx - v.x) / v.s,
    y: (sy - v.y) / v.s,
  });

  const addNodeAt = useCallback((wx: number, wy: number) => {
    const node: ProjectNode = {
      id: crypto.randomUUID(),
      x: wx - NODE_W / 2,
      y: wy - NODE_H / 2,
      title: 'New node',
      color: NODE_COLORS[Math.floor(Math.random() * NODE_COLORS.length)],
      fontSize: 14,
    };
    mutate((p) => ({ ...p, nodes: [...p.nodes, node] }));
    setSelectedNode(node.id);
    setEditingNode(node);
  }, [mutate]);

  const addNodeCenter = () => {
    if (!current) return;
    const r = containerRef.current!.getBoundingClientRect();
    const w = toWorld(r.width / 2, r.height / 2);
    addNodeAt(w.x, w.y);
  };

  const handleNodeTap = (id: string) => {
    if (connectMode) {
      if (!connectFrom) {
        setConnectFrom(id);
        toast({ title: 'Now tap a second node', description: 'to create the connection' });
      } else if (connectFrom !== id) {
        const conn: ProjectConnection = { id: crypto.randomUUID(), from: connectFrom, to: id, style: 'solid' };
        mutate((p) => ({ ...p, connections: [...p.connections, conn] }));
        setConnectFrom(null);
      } else {
        setConnectFrom(null);
      }
      return;
    }
    setSelectedNode((s) => (s === id ? null : id));
    setSelectedConn(null);
  };

  useBackClose(showProjects, () => setShowProjects(false));
  useBackClose(!!editingNode, () => setEditingNode(null));

  // ---------- Pointer handling (mouse + touch unified) ----------
  // Perf architecture: while a gesture is active we write transforms and
  // positions DIRECTLY to the DOM at requestAnimationFrame rate and never
  // touch React state. State is committed once, when the finger lifts.
  // This keeps pan/zoom/drag at native 60fps regardless of map size.

  const applyView = (v: View) => {
    if (layerRef.current) {
      layerRef.current.style.transform = `translate3d(${v.x}px, ${v.y}px, 0) scale(${v.s})`;
    }
    if (gridRef.current) {
      gridRef.current.style.backgroundSize = `${24 * v.s}px ${24 * v.s}px`;
      gridRef.current.style.backgroundPosition = `${v.x}px ${v.y}px`;
    }
  };
  const commitView = useCallback(() => setView({ ...viewRef.current }), []);

  const updateLinesFor = (nodeId: string, cx: number, cy: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    svg.querySelectorAll(`line[data-from="${nodeId}"]`).forEach((el) => {
      el.setAttribute('x1', String(cx));
      el.setAttribute('y1', String(cy));
    });
    svg.querySelectorAll(`line[data-to="${nodeId}"]`).forEach((el) => {
      el.setAttribute('x2', String(cx));
      el.setAttribute('y2', String(cy));
    });
  };

  const frame = () => {
    raf.current = null;
    const d = drag.current;
    const lm = lastMove.current;
    if (!d || !lm) return;

    if (d.type === 'pinch' && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch.current.dist > 0 && dist > 0) {
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const v = viewRef.current;
        const s = Math.min(3, Math.max(0.25, v.s * (dist / pinch.current.dist)));
        const w = { x: (mid.x - v.x) / v.s, y: (mid.y - v.y) / v.s };
        viewRef.current = { s, x: mid.x - w.x * s, y: mid.y - w.y * s };
        applyView(viewRef.current);
      }
      pinch.current.dist = dist;
      return;
    }
    if (d.type === 'node') {
      const v = viewRef.current;
      const nx = (lm.x - v.x) / v.s - d.grabX;
      const ny = (lm.y - v.y) / v.s - d.grabY;
      dragPos.current = { x: nx, y: ny };
      if (dragNodeEl.current) {
        dragNodeEl.current.style.left = `${nx}px`;
        dragNodeEl.current.style.top = `${ny}px`;
      }
      updateLinesFor(d.id, nx + NODE_W / 2, ny + NODE_H / 2);
      return;
    }
    if (d.type === 'pan') {
      viewRef.current = {
        ...viewRef.current,
        x: d.startViewX + (lm.x - d.startSX),
        y: d.startViewY + (lm.y - d.startSY),
      };
      applyView(viewRef.current);
    }
  };

  const schedule = () => {
    if (raf.current == null) raf.current = requestAnimationFrame(frame);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    containerRef.current?.setPointerCapture(e.pointerId);
    const p = rel(e);
    pointers.current.set(e.pointerId, p);
    moved.current = false;

    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current.dist = Math.hypot(a.x - b.x, a.y - b.y);
      dragNodeEl.current = null;
      drag.current = { type: 'pinch' };
      return;
    }

    const nodeEl = (e.target as HTMLElement).closest('[data-node-id]') as HTMLElement | null;
    if (nodeEl && current) {
      const id = nodeEl.dataset.nodeId!;
      const node = current.nodes.find((n) => n.id === id);
      if (node) {
        const w = toWorld(p.x, p.y);
        dragNodeEl.current = nodeEl;
        dragPos.current = { x: node.x, y: node.y };
        drag.current = { type: 'node', id, grabX: w.x - node.x, grabY: w.y - node.y };
        return;
      }
    }
    drag.current = {
      type: 'pan',
      startViewX: viewRef.current.x,
      startViewY: viewRef.current.y,
      startSX: p.x,
      startSY: p.y,
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    const p = rel(e);
    const prev = pointers.current.get(e.pointerId)!;
    if (Math.hypot(p.x - prev.x, p.y - prev.y) > 4) moved.current = true;
    pointers.current.set(e.pointerId, p);
    lastMove.current = p;
    if (drag.current) schedule();
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const p = rel(e);
    const d = drag.current;
    pointers.current.delete(e.pointerId);
    if (raf.current != null) {
      cancelAnimationFrame(raf.current);
      raf.current = null;
      frameFlush(d);
    }

    if (d?.type === 'node') {
      if (moved.current) {
        // commit final position once
        const { x, y } = dragPos.current;
        setCurrent((proj) =>
          proj ? { ...proj, nodes: proj.nodes.map((n) => (n.id === d.id ? { ...n, x, y } : n)) } : proj
        );
        setDirty(true);
      } else {
        handleNodeTap(d.id);
      }
      dragNodeEl.current = null;
    } else if (d?.type === 'pan') {
      if (moved.current) {
        commitView();
      } else {
        setSelectedNode(null);
        setSelectedConn(null);
        if (connectMode && connectFrom) setConnectFrom(null);
        const now = Date.now();
        const lt = lastTap.current;
        if (now - lt.t < 320 && Math.hypot(p.x - lt.x, p.y - lt.y) < 40 && current) {
          const w = toWorld(p.x, p.y);
          addNodeAt(w.x, w.y);
          lastTap.current = { t: 0, x: 0, y: 0 };
        } else {
          lastTap.current = { t: now, x: p.x, y: p.y };
        }
      }
    } else if (d?.type === 'pinch') {
      commitView();
    }

    if (pointers.current.size === 0) {
      drag.current = null;
      lastMove.current = null;
    } else if (pointers.current.size === 1 && d?.type === 'pinch') {
      const [pt] = [...pointers.current.values()];
      drag.current = {
        type: 'pan',
        startViewX: viewRef.current.x,
        startViewY: viewRef.current.y,
        startSX: pt.x,
        startSY: pt.y,
      };
    }
  };

  // run one last frame synchronously so the release position is exact
  const frameFlush = (_d: DragInfo) => {
    frame();
  };

  const onWheel = (e: React.WheelEvent) => {
    const p = rel(e);
    const v = viewRef.current;
    const s = Math.min(3, Math.max(0.25, v.s * (e.deltaY < 0 ? 1.1 : 0.9)));
    const w = { x: (p.x - v.x) / v.s, y: (p.y - v.y) / v.s };
    viewRef.current = { s, x: p.x - w.x * s, y: p.y - w.y * s };
    applyView(viewRef.current);
    if (wheelCommit.current) clearTimeout(wheelCommit.current);
    wheelCommit.current = setTimeout(commitView, 150);
  };

  const zoomBy = (f: number) => {
    const r = containerRef.current!.getBoundingClientRect();
    const cx = r.width / 2, cy = r.height / 2;
    const v = viewRef.current;
    const s = Math.min(3, Math.max(0.25, v.s * f));
    const w = { x: (cx - v.x) / v.s, y: (cy - v.y) / v.s };
    viewRef.current = { s, x: cx - w.x * s, y: cy - w.y * s };
    applyView(viewRef.current);
    commitView();
  };

  const fitView = () => {
    if (!current || current.nodes.length === 0 || !containerRef.current) return;
    const r = containerRef.current.getBoundingClientRect();
    const xs = current.nodes.map((n) => n.x), ys = current.nodes.map((n) => n.y);
    const minX = Math.min(...xs) - 60, maxX = Math.max(...xs) + NODE_W + 60;
    const minY = Math.min(...ys) - 60, maxY = Math.max(...ys) + NODE_H + 60;
    const s = Math.min(2, Math.max(0.25, Math.min(r.width / (maxX - minX), r.height / (maxY - minY))));
    viewRef.current = { s, x: r.width / 2 - ((minX + maxX) / 2) * s, y: r.height / 2 - ((minY + maxY) / 2) * s };
    applyView(viewRef.current);
    commitView();
  };

  // ---------- persistence ----------
  const doSave = async () => {
    if (!current) return;
    const { created_at, updated_at, ...rest } = current;
    const ok = await saveProject(rest);
    if (ok) setDirty(false);
  };

  const openProject = async (p: Project) => {
    if (dirty && !await confirm({ title: 'Discard unsaved changes?', confirm: 'Discard', danger: true })) return;
    setCurrent(p);
    setDirty(false);
    setSelectedNode(null);
    setSelectedConn(null);
    setShowProjects(false);
    setTimeout(fitView, 50);
  };

  const doCreate = async () => {
    const name = newName.trim() || `Map ${projects.length + 1}`;
    const p = await createProject(name);
    if (p) {
      setCurrent({ ...p, nodes: [], connections: [] });
      setDirty(false);
      setNewName('');
      setShowProjects(false);
    }
  };

  const deleteSelected = () => {
    if (selectedNode) {
      mutate((p) => ({
        ...p,
        nodes: p.nodes.filter((n) => n.id !== selectedNode),
        connections: p.connections.filter((c) => c.from !== selectedNode && c.to !== selectedNode),
      }));
      setSelectedNode(null);
      setEditingNode(null);
    } else if (selectedConn) {
      mutate((p) => ({ ...p, connections: p.connections.filter((c) => c.id !== selectedConn) }));
      setSelectedConn(null);
    }
  };

  const center = (n: ProjectNode) => ({ x: n.x + NODE_W / 2, y: n.y + NODE_H / 2 });

  return (
    <main className="min-h-screen bg-background flex flex-col">
      {/* Top bar, under the Playground bar */}
      <div className="fixed top-3 inset-x-0 z-40 px-3">
        <div className="max-w-5xl mx-auto flex items-center gap-2 bg-card/90 backdrop-blur border rounded-2xl px-3 py-1.5 shadow-sm">
          <h2 className="shrink-0 text-xs uppercase tracking-[.2em] text-primary max-sm:sr-only">Projects</h2>
          <Button size="sm" variant="outline" className="min-h-11 shrink-0" onClick={onPrivate}>Private projects</Button>
          <button className="min-h-11 font-semibold truncate flex-1 text-left" onClick={() => setShowProjects(true)}>
            {current ? current.name : loading ? 'Loading…' : 'No project'}
            {dirty && <span className="text-primary ml-1">•</span>}
          </button>
          <Button size="sm" variant="ghost" className="min-w-11" onClick={() => setShowProjects(true)} title="Projects" aria-label="Projects">
            <FolderOpen className="h-4 w-4" />
          </Button>
          {current && (
            <Button size="sm" variant="ghost" className="min-w-11" onClick={() => exportProject(current)} title="Export JSON" aria-label="Export JSON">
              <Download className="h-4 w-4" />
            </Button>
          )}
          <Button size="sm" className="min-w-11" variant={current ? 'default' : 'outline'} onClick={doSave} disabled={!current || saving || !connected} title="Save project">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span className="ml-1 hidden sm:inline">Save</span>
          </Button>
        </div>
        {!connected && (
          <div className="max-w-5xl mx-auto mt-2 flex items-center gap-2 bg-primary/10 border border-primary/40 text-foreground rounded-2xl px-3 py-2 text-sm">
            <span className="flex-1">Preview: private project storage is not connected.</span>
            <Button size="sm" variant="outline" onClick={() => navigate('/settings')}>Settings</Button>
          </div>
        )}
      </div>

      {/* Canvas */}
      <div
        ref={containerRef}
        className="fixed inset-0 pt-20 overflow-hidden select-none"
        style={{ touchAction: 'none', overscrollBehavior: 'none' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
      >
        <div
          ref={gridRef}
          className="absolute inset-0"
          style={{
            backgroundImage: 'radial-gradient(circle, hsl(var(--muted-foreground) / 0.25) 1px, transparent 1px)',
            backgroundSize: `${24 * view.s}px ${24 * view.s}px`,
            backgroundPosition: `${view.x}px ${view.y}px`,
          }}
        />
        <div ref={layerRef} className="absolute top-0 left-0" style={{ transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.s})`, transformOrigin: '0 0', willChange: 'transform' }}>
          {/* Connections */}
          <svg ref={svgRef} style={{ position: 'absolute', top: 0, left: 0, width: 1, height: 1, overflow: 'visible' }}>
            {current?.connections.map((c) => {
              const a = current.nodes.find((n) => n.id === c.from);
              const b = current.nodes.find((n) => n.id === c.to);
              if (!a || !b) return null;
              const ca = center(a), cb = center(b);
              const sel = selectedConn === c.id;
              return (
                <g key={c.id}>
                  <line data-from={c.from} data-to={c.to} x1={ca.x} y1={ca.y} x2={cb.x} y2={cb.y} stroke="transparent" strokeWidth={18}
                    style={{ cursor: 'pointer' }}
                    onPointerDown={(e) => { e.stopPropagation(); setSelectedConn(c.id); setSelectedNode(null); }} />
                  <line data-from={c.from} data-to={c.to} x1={ca.x} y1={ca.y} x2={cb.x} y2={cb.y}
                    stroke={sel ? 'hsl(var(--primary))' : (c.color || 'hsl(var(--muted-foreground))')}
                    strokeWidth={sel ? 3 : 2}
                    strokeDasharray={c.style === 'dashed' ? '8 6' : c.style === 'dotted' ? '2 6' : undefined} />
                </g>
              );
            })}
          </svg>
          {/* Nodes */}
          {current?.nodes.map((n) => {
            const sel = selectedNode === n.id;
            const isFrom = connectFrom === n.id;
            return (
              <div
                key={n.id}
                data-node-id={n.id}
                className="absolute rounded-xl shadow-md border-2 px-3 py-2 flex flex-col justify-center"
                style={{
                  left: n.x, top: n.y, width: NODE_W, minHeight: NODE_H,
                  background: 'hsl(var(--card))',
                  borderColor: sel || isFrom ? 'hsl(var(--primary))' : (n.color || '#6366f1'),
                  boxShadow: sel ? '0 0 0 4px hsl(var(--primary) / 0.25)' : undefined,
                  cursor: 'grab',
                }}
              >
                <div className="w-2 h-2 rounded-full absolute top-2 right-2" style={{ background: n.color || '#6366f1' }} />
                <div className="font-medium leading-tight break-words" style={{ fontSize: n.fontSize || 14 }}>{n.title}</div>
                {n.description && <div className="text-xs text-muted-foreground truncate">{n.description}</div>}
                {sel && !connectMode && (
                  <button
                    aria-label="Edit node"
                    className="absolute -top-5 -left-5 grid h-11 w-11 place-items-center bg-primary text-primary-foreground rounded-full shadow"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => setEditingNode(n)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Empty states */}
        {!loading && current && current.nodes.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <p className="text-muted-foreground text-center px-8">Double-tap anywhere or hit <b>+</b> to add your first node</p>
          </div>
        )}
        {!loading && !current && (
          <div className="absolute inset-0 flex items-center justify-center">
            <Button onClick={() => setShowProjects(true)}><Plus className="h-4 w-4 mr-1" /> Create your first map</Button>
          </div>
        )}
      </div>

      {/* Bottom toolbar */}
      <div className="fixed bottom-4 inset-x-0 z-40 flex justify-center px-3">
        <div className="flex items-center gap-1 bg-card/95 backdrop-blur border rounded-2xl p-1.5 shadow-lg">
          <Button size="icon" variant="ghost" onClick={addNodeCenter} disabled={!current} title="Add node"><Plus className="h-5 w-5" /></Button>
          <Button size="icon" variant={connectMode ? 'default' : 'ghost'} disabled={!current}
            onClick={() => { setConnectMode((m) => !m); setConnectFrom(null); }} title="Connect nodes">
            <Link2 className="h-5 w-5" />
          </Button>
          <Button size="icon" variant="ghost" onClick={deleteSelected} disabled={!selectedNode && !selectedConn} title="Delete selection">
            <Trash2 className="h-5 w-5" />
          </Button>
          <div className="w-px h-6 bg-border mx-1" />
          <Button size="icon" variant="ghost" onClick={() => zoomBy(0.8)} title="Zoom out"><ZoomOut className="h-5 w-5" /></Button>
          <Button size="icon" variant="ghost" onClick={() => zoomBy(1.25)} title="Zoom in"><ZoomIn className="h-5 w-5" /></Button>
          <Button size="icon" variant="ghost" onClick={fitView} disabled={!current?.nodes.length} title="Fit view"><Maximize2 className="h-5 w-5" /></Button>
        </div>
      </div>
      {connectMode && (
        <div className="fixed bottom-20 inset-x-0 z-40 flex justify-center">
          <Badge>{connectFrom ? 'Tap the target node' : 'Tap the first node'}</Badge>
        </div>
      )}

      {/* Both panels open along the bottom of the canvas. On a phone nothing darkens behind them, and Back closes them. */}
      {/* Node editor sheet */}
      {editingNode && current && (
        <div className="fixed inset-0 z-50 sm:bg-black/40" onClick={() => setEditingNode(null)}>
          <div className="absolute bottom-0 inset-x-0 bg-card max-sm:!bg-[var(--pg-card)] border-t rounded-t-2xl p-4 space-y-4 max-h-[75vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Edit node</h3>
              <Button size="icon" variant="ghost" className="h-11 w-11" aria-label="Close node editor" onClick={() => setEditingNode(null)}><X className="h-4 w-4" /></Button>
            </div>
            <Input
              value={current.nodes.find((n) => n.id === editingNode.id)?.title || ''}
              onChange={(e) => mutate((p) => ({ ...p, nodes: p.nodes.map((n) => (n.id === editingNode.id ? { ...n, title: e.target.value } : n)) }))}
              placeholder="Title"
            />
            <Textarea
              value={current.nodes.find((n) => n.id === editingNode.id)?.notes || ''}
              onChange={(e) => mutate((p) => ({ ...p, nodes: p.nodes.map((n) => (n.id === editingNode.id ? { ...n, notes: e.target.value } : n)) }))}
              placeholder="Notes"
              rows={3}
            />
            <div>
              <p className="text-sm text-muted-foreground mb-2">Color</p>
              <div className="flex flex-wrap gap-2">
                {NODE_COLORS.map((c) => (
                  <button key={c} className="w-11 h-11 rounded-full border-2" aria-label={'Colour ' + c}
                    style={{ background: c, borderColor: current.nodes.find((n) => n.id === editingNode.id)?.color === c ? 'hsl(var(--foreground))' : 'transparent' }}
                    onClick={() => mutate((p) => ({ ...p, nodes: p.nodes.map((n) => (n.id === editingNode.id ? { ...n, color: c } : n)) }))} />
                ))}
              </div>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-2">Text size</p>
              <div className="flex gap-2">
                {[{ l: 'S', v: 12 }, { l: 'M', v: 14 }, { l: 'L', v: 18 }].map((o) => (
                  <Button key={o.l} size="sm"
                    variant={(current.nodes.find((n) => n.id === editingNode.id)?.fontSize || 14) === o.v ? 'default' : 'outline'}
                    onClick={() => mutate((p) => ({ ...p, nodes: p.nodes.map((n) => (n.id === editingNode.id ? { ...n, fontSize: o.v } : n)) }))}>
                    {o.l}
                  </Button>
                ))}
              </div>
            </div>
            <Button variant="destructive" className="w-full" onClick={() => { setSelectedNode(editingNode.id); setEditingNode(null); setTimeout(deleteSelected, 0); }}>
              <Trash2 className="h-4 w-4 mr-2" /> Delete node
            </Button>
          </div>
        </div>
      )}

      {/* Projects panel */}
      {showProjects && (
        <div className="fixed inset-0 z-50 sm:bg-black/40" onClick={() => setShowProjects(false)}>
          <div className="absolute bottom-0 inset-x-0 bg-card max-sm:!bg-[var(--pg-card)] border-t rounded-t-2xl p-4 space-y-3 max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Your maps</h3>
              <Button size="icon" variant="ghost" className="h-11 w-11" aria-label="Close your maps" onClick={() => setShowProjects(false)}><X className="h-4 w-4" /></Button>
            </div>
            <div className="flex gap-2">
              <Input placeholder="New map name" value={newName} onChange={(e) => setNewName(e.target.value)} />
              <Button onClick={doCreate} disabled={!connected}><Plus className="h-4 w-4" /></Button>
            </div>
            {!connected && <p className="text-xs text-muted-foreground">Project creation and saving are unavailable until private storage is connected.</p>}
            {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
            {projects.map((p) => (
              <div key={p.id} className={`flex items-center gap-2 border rounded-xl px-3 py-2 ${current?.id === p.id ? 'border-primary' : ''}`}>
                <button className="flex-1 text-left" onClick={() => openProject(p)}>
                  <div className="font-medium">{p.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {p.nodes.length} nodes · {p.updated_at ? new Date(p.updated_at).toLocaleDateString() : ''}
                  </div>
                </button>
                <Button size="icon" variant="ghost" onClick={async () => { if (await confirm({ title: `Delete "${p.name}"?`, confirm: 'Delete', danger: true })) { deleteProject(p.id); if (current?.id === p.id) setCurrent(null); } }}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            {!loading && projects.length === 0 && <p className="text-sm text-muted-foreground">No maps yet — create one above.</p>}
          </div>
        </div>
      )}
    </main>
  );
}
