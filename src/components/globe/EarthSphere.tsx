import { useMemo } from 'react';
import { useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { EARTH_RADIUS, SUN_DIRECTION } from './geo';

const vertex = /* glsl */`
varying vec2 vUv; varying vec3 vNormalW; varying vec3 vViewW;
void main(){
  vUv = uv;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vViewW = normalize(cameraPosition - world.xyz);
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

// day: NASA Blue Marble (June 2004). night: NASA Black Marble 2012 city lights (grayscale).
const fragment = /* glsl */`
uniform sampler2D dayMap; uniform sampler2D nightMap; uniform vec3 sunDir; uniform float mode; uniform vec3 tint;
varying vec2 vUv; varying vec3 vNormalW; varying vec3 vViewW;
void main(){
  vec3 n = normalize(vNormalW), v = normalize(vViewW);
  float d = dot(n, sunDir);
  float day = mode > 0.5 && mode < 1.5 ? 1.0 : smoothstep(-0.2, 0.3, d); // 1 = day look; a wide, soft dusk
  vec3 albedo = texture2D(dayMap, vUv).rgb;
  float night = texture2D(nightMap, vUv).r;
  vec3 lit = albedo * (0.22 + 1.1 * smoothstep(-0.05, 0.75, d));
  vec3 lights = vec3(1.0, 0.74, 0.36) * (night * sqrt(night)) * 1.7;
  vec3 col = mix(albedo * 0.05 + lights, lit, day);
  float dusk = smoothstep(-0.24, 0.02, d) * (1.0 - smoothstep(0.02, 0.38, d));
  if (mode < 0.5) col += vec3(1.0, 0.56, 0.34) * dusk * (0.05 + 0.3 * albedo.r); // warm light along the dusk
  if (mode > 1.5) { float land = smoothstep(0.16, 0.3, dot(albedo, vec3(0.3, 0.6, 0.1))); col = mix(tint * 0.1, tint * 0.55, land) * (0.45 + 0.55 * smoothstep(-0.3, 0.8, d)); } // 2 = minimal
  float edge = 1.0 - max(dot(n, v), 0.0), rim = edge * edge * edge;
  col += vec3(0.32, 0.58, 1.0) * rim * (0.12 + 0.45 * day);
  gl_FragColor = vec4(col, 1.0);
}`;

const atmosphereVertex = /* glsl */`
varying vec3 vNormalW; varying vec3 vViewW;
void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vNormalW = normalize(mat3(modelMatrix) * normal); vViewW = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
const atmosphereFragment = /* glsl */`
uniform vec3 sunDir; varying vec3 vNormalW; varying vec3 vViewW;
void main(){
  // back faces: 0 at the shell's outer edge, ~0.4 at the Earth's limb, so the glow hugs the limb and fades outward
  float f = smoothstep(0.0, 0.4, -dot(normalize(vViewW), normalize(vNormalW))); f *= f;
  float lit = 0.35 + 0.65 * smoothstep(-0.4, 0.5, dot(normalize(vNormalW), sunDir));
  gl_FragColor = vec4(vec3(0.38, 0.62, 1.0) * f * lit * 0.85, f * lit);
}`;

export function EarthSphere({ look = 'night', accent = '#d8b36a' }: { look?: 'night' | 'day' | 'minimal'; accent?: string }) {
  const [day, night] = useLoader(THREE.TextureLoader, ['/textures/earth-day.jpg', '/textures/earth-night.jpg']);
  const uniforms = useMemo(() => {
    for (const t of [day, night]) { t.anisotropy = 4; t.needsUpdate = true; }
    return { dayMap: { value: day }, nightMap: { value: night }, sunDir: { value: SUN_DIRECTION }, mode: { value: 0 }, tint: { value: new THREE.Color() } };
  }, [day, night]);
  uniforms.mode.value = look === 'day' ? 1 : look === 'minimal' ? 2 : 0;
  uniforms.tint.value.set(accent);
  return (
    <>
      <mesh name="earth">
        <sphereGeometry args={[EARTH_RADIUS, 72, 48]} />
        <shaderMaterial vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} toneMapped={false} />
      </mesh>
      <mesh scale={1.09} raycast={() => null}>
        <sphereGeometry args={[EARTH_RADIUS, 48, 32]} />
        <shaderMaterial vertexShader={atmosphereVertex} fragmentShader={atmosphereFragment} uniforms={{ sunDir: { value: SUN_DIRECTION } }}
          side={THREE.BackSide} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
    </>
  );
}
