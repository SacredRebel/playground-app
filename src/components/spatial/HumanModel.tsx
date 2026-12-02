import { expressionOffset } from '../../lib/playground/stock-preset.mjs';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AnimationMixer, Bone, Box3, Group, LoopOnce, LoopRepeat, MathUtils, Mesh, Quaternion, Vector3, type AnimationAction } from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { useHumanAvatar } from '../../contexts/HumanAvatarContext';
import type { Position } from '../../lib/playground/higher-self';

const pitch = new Vector3(1, 0, 0);

export function HumanModel({ position = { x: 0, z: 0 }, animated = false, sprint = false }: {
  position?: Position;
  animated?: boolean;
  sprint?: boolean;
}) {
  const { model, previewAction, stockPreset } = useHumanAvatar();
  const preset = stockPreset && model?.stockId === stockPreset.stockId ? stockPreset : null;
  const root = useRef<Group>(null);
  const active = useRef<AnimationAction | null>(null);
  const gait = useRef({ phase: 0, stride: 0 });
  const swing = useMemo(() => new Quaternion(), []);

  const prepared = useMemo(() => {
    if (!model) return null;
    const object = clone(model.gltf.scene);
    const box = new Box3().setFromObject(object);
    const scale = 1.8 / box.getSize(new Vector3()).y;
    const center = box.getCenter(new Vector3());
    object.scale.multiplyScalar(scale);
    object.position.sub(new Vector3(center.x, box.min.y, center.z).multiplyScalar(scale));

    const mixer = new AnimationMixer(object);
    const limbs: { bone: Bone; rest: Quaternion; side: number; joint: 'arm' | 'thigh' | 'knee' }[] = [];
    let chest: { bone: Bone; rest: Quaternion } | undefined;
    object.traverse(bone => {
      if (!(bone instanceof Bone)) return;
      const name = bone.name.toLowerCase().replace(/[^a-z]/g, '');
      const side = name.includes('left') || name.startsWith('bipl') ? 1
        : name.includes('right') || name.startsWith('bipr') ? -1 : 0;
      if (!chest && /(?:spine1|chest)$/.test(bone.name.toLowerCase().replace(/[^a-z0-9]/g, ''))) {
        chest = { bone, rest: bone.quaternion.clone() };
      }
      const joint = /(?:upleg|thigh)$/.test(name) ? 'thigh'
        : /(?:lowerleg|calf|leg)$/.test(name) ? 'knee'
        : name.endsWith('arm') && !name.endsWith('forearm') ? 'arm' : null;
      if (side && joint) limbs.push({ bone, rest: bone.quaternion.clone(), side, joint });
    });
    function action(pattern: RegExp) {
      const clip = model.gltf.animations.find(candidate => pattern.test(candidate.name));
      return clip ? mixer.clipAction(clip) : null;
    }
    const actions = new Map(model.gltf.animations.map(clip => [clip.name.toLowerCase(), mixer.clipAction(clip)]));
    const morphs: { mesh: Mesh; index: number; name: string; previous: number }[] = [];
    object.traverse(mesh => {
      if (!(mesh instanceof Mesh) || !mesh.morphTargetDictionary || !mesh.morphTargetInfluences) return;
      for (const name of ['mouthSmileLeft', 'mouthSmileRight', 'browInnerUp']) {
        const index = mesh.morphTargetDictionary[name];
        if (index !== undefined) morphs.push({ mesh, index, name, previous: mesh.morphTargetInfluences[index] ?? 0 });
      }
    });
    return { object, mixer, limbs, chest, actions, morphs, idle: action(/idle|stand/i), walk: action(/walk/i), run: action(/run|jog/i) };
  }, [model]);

  useEffect(() => {
    active.current = null;
    gait.current = { phase: 0, stride: 0 };
    return () => {
      if (!prepared) return;
      prepared.mixer.stopAllAction();
      prepared.mixer.uncacheRoot(prepared.object);
    };
  }, [prepared]);

  useFrame(({ clock }, delta) => {
    const group = root.current;
    if (!group || !prepared) return;
    const dt = Math.min(delta, 0.05);
    const dx = position.x - group.position.x;
    const dz = position.z - group.position.z;
    const moving = animated && Math.hypot(dx, dz) > 0.035;
    const running = moving && sprint;
    group.position.x = MathUtils.damp(group.position.x, position.x, running ? 12 : 9, dt);
    group.position.z = MathUtils.damp(group.position.z, position.z, running ? 12 : 9, dt);
    if (moving) {
      const angle = Math.atan2(dx, dz) - group.rotation.y;
      group.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-14 * dt));
    }

    const movement = running ? prepared.run ?? prepared.walk : prepared.walk;
    const next = moving ? movement ?? prepared.idle
      : animated ? prepared.idle : prepared.actions.get(previewAction.toLowerCase()) ?? prepared.idle;
    for (const morph of prepared.morphs) morph.mesh.morphTargetInfluences![morph.index] = morph.previous;
    if (next !== active.current) {
      active.current?.fadeOut(0.18);
      if(next) {
        const loop = animated || /^(idle|walk|dance|run|meditation|speak)$/i.test(next.getClip().name);
        next.reset().setEffectiveWeight(1).setLoop(loop ? LoopRepeat : LoopOnce, loop ? Infinity : 1);
        next.clampWhenFinished = !loop;
        next.fadeIn(0.18).play();
      }
      active.current = next;
    }
    next?.setEffectiveTimeScale(running && next === prepared.walk ? 1.55 : 1);
    prepared.mixer.update(dt);
    for (const morph of prepared.morphs) {
      const values = morph.mesh.morphTargetInfluences!;
      morph.previous = values[morph.index] ?? 0;
      if (preset) values[morph.index] = MathUtils.clamp(morph.previous + expressionOffset(morph.name, preset), 0, 1);
    }

    if (!prepared.walk && !prepared.run && (!next || animated)) {
      gait.current.phase += dt * (running ? 13 : 8);
      gait.current.stride = MathUtils.damp(gait.current.stride, moving ? (running ? 0.54 : 0.32) : 0, 12, dt);
      for (const limb of prepared.limbs) {
        const swingPhase = Math.sin(gait.current.phase) * limb.side;
        const bend = limb.joint === 'knee' ? Math.max(0, -swingPhase) * 0.7
          : limb.joint === 'arm' ? -swingPhase * 0.65 : swingPhase;
        const angle = bend * gait.current.stride;
        limb.bone.quaternion.copy(limb.rest).multiply(swing.setFromAxisAngle(pitch, angle));
      }
    }
    if (!next && prepared.chest) {
      const { bone, rest } = prepared.chest;
      const breath = Math.sin(clock.elapsedTime * 2.2) * 0.012;
      bone.quaternion.copy(rest).multiply(swing.setFromAxisAngle(pitch, breath + gait.current.stride * 0.12));
    }
  });

  return prepared ? <group ref={root}><group scale={preset ? [preset.width, preset.height / 1.8, preset.width] : [1, 1, 1]}><primitive object={prepared.object} dispose={null} /></group></group> : null;
}
