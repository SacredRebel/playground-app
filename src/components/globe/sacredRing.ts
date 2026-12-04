import * as THREE from 'three';

let texture: THREE.CanvasTexture | null = null;

// One shared gold sacred-geometry marker: concentric rings, twelve rays, a flower of life and a warm core.
export function sacredRingTexture(): THREE.CanvasTexture {
  if (texture) return texture;
  const size = 256, c = size / 2, canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d')!;
  g.strokeStyle = '#F2D48C'; g.shadowColor = '#E9B954'; g.shadowBlur = 6;
  const ring = (r: number, w: number, a = 1) => { g.globalAlpha = a; g.lineWidth = w; g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2); g.stroke(); };
  ring(120, 2.5); ring(104, 1.2, 0.8); ring(86, 1.5, 0.9); ring(46, 1.2, 0.8);
  g.globalAlpha = 0.6; g.lineWidth = 1;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.moveTo(c + Math.cos(a) * 50, c + Math.sin(a) * 50); g.lineTo(c + Math.cos(a) * 118, c + Math.sin(a) * 118); g.stroke(); }
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; g.globalAlpha = 0.9; g.fillStyle = '#F7E2A8'; g.beginPath(); g.arc(c + Math.cos(a) * 112, c + Math.sin(a) * 112, i % 2 ? 1.4 : 2.4, 0, Math.PI * 2); g.fill(); }
  const petal = 22; g.globalAlpha = 0.85; g.lineWidth = 1.3;
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.beginPath(); g.arc(c + Math.cos(a) * petal, c + Math.sin(a) * petal, petal, 0, Math.PI * 2); g.stroke(); }
  ring(petal, 1.3, 0.85);
  const core = g.createRadialGradient(c, c, 0, c, c, 26); core.addColorStop(0, 'rgba(255,240,200,1)'); core.addColorStop(0.35, 'rgba(255,200,110,0.75)'); core.addColorStop(1, 'rgba(255,180,80,0)');
  g.globalAlpha = 1; g.shadowBlur = 0; g.fillStyle = core; g.beginPath(); g.arc(c, c, 26, 0, Math.PI * 2); g.fill();
  texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  return texture;
}

// Multiplies the gold texture toward a theme accent (Night Gold stays as drawn).
export function ringTint(accent: string): THREE.Color {
  const a = new THREE.Color(accent), base = [242 / 255, 212 / 255, 140 / 255];
  const c = [a.r / base[0], a.g / base[1], a.b / base[2]], m = Math.max(...c) || 1;
  return new THREE.Color(c[0] / m, c[1] / m, c[2] / m);
}
