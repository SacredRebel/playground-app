import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { AnimationMixer, Bone, Box3, Group, MathUtils, Mesh, LoopOnce, LoopRepeat, Quaternion, SkinnedMesh, Vector3, type Skeleton, type AnimationAction } from 'three';
import {expressionOffset} from './stock-preset.mjs';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { useHumanAvatar } from './HumanAvatarContext';
import type {PilotClip} from './avatar-pilot.mjs';
import type { CharacterLook, Position } from './types';
import {idleLife} from './idle-life';

const pitch = new Vector3(1, 0, 0), up = new Vector3(0, 1, 0);
const parentTurn = new Quaternion(), turn = new Quaternion(), side = new Vector3(), chestAxis = new Vector3();
// Turns a bone about a direction in the room, on top of the pose it has.
function turnInRoom(bone: Bone, axis: Vector3, angle: number) {
  bone.parent!.getWorldQuaternion(parentTurn);
  bone.quaternion.premultiply(turn.setFromAxisAngle(side.copy(axis).applyQuaternion(parentTurn.invert()), angle));
}

export function HumanModel({ position = { x: 0, z: 0 }, animated = false, sprint = false, worldAction = 'Idle', look, alive = false }: {
  /** Standing still: a fuller breath and a look to one side now and then. */
  alive?: boolean;
  look?: CharacterLook;
  position?: Position;
  animated?: boolean;
  sprint?: boolean;
  worldAction?: PilotClip;
}) {
  const { model,previewAction,stockPreset } = useHumanAvatar();
  const root = useRef<Group>(null);
  const initial = useRef<[number,number,number]>([position.x,0,position.z]);
  const active = useRef<AnimationAction | null>(null);
  const gait = useRef({ phase: 0, stride: 0 });
  const swing = useMemo(() => new Quaternion(), []);
  const canvas = useThree(state => state.gl.domElement);
  const life = useRef(0);
  const observed = useRef({clip: '', pose: '', changed: false, walkFrames: 0});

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
    const morphs:{mesh:Mesh;index:number;name:string;previous:number}[]=[];
    object.traverse(o=>{if(!(o instanceof Mesh)||!o.morphTargetDictionary||!o.morphTargetInfluences)return;for(const name of ['mouthSmileLeft','mouthSmileRight','browInnerUp']){const index=o.morphTargetDictionary[name];if(index!==undefined)morphs.push({mesh:o,index,name,previous:o.morphTargetInfluences[index]??0})}});
    const actions=new Map(model.gltf.animations.map(clip=>[clip.name.toLowerCase(),mixer.clipAction(clip)]));
    function action(pattern: RegExp) {
      const clip = model.gltf.animations.find(candidate => pattern.test(candidate.name));
      return clip ? mixer.clipAction(clip) : null;
    }
    const poseBones: Bone[] = [], poseMeshes: Mesh[] = [];
    object.traverse(node => { if (node instanceof Bone) poseBones.push(node); if (node instanceof Mesh && node.morphTargetInfluences) poseMeshes.push(node); });
    const living = ['Spine2', 'Head'].flatMap(name => { const bone = poseBones.find(b => b.name === name); return bone ? [{ bone, base: bone.quaternion.clone(), head: name === 'Head' }] : []; });
    return { object, mixer, limbs, chest, morphs, actions, poseBones, poseMeshes, living, idle: action(/idle|stand/i), walk: action(/walk/i), run: action(/run|jog/i) };
  }, [model]);

  // Higher Self colours are dyed onto the stock human; private models keep their own.
  useEffect(() => { if (look) model?.dye?.apply(look); }, [model, look?.skin, look?.hair, look?.outfit, look?.style?.eyeColor]);

  useEffect(() => {
    active.current = null;
    gait.current = { phase: 0, stride: 0 };
    observed.current = {clip: '', pose: '', changed: false, walkFrames: 0};
    return () => {
      for (const key of ['renderedAvatar','renderedClip','renderedClipTime','renderedPoseChanged','renderedWalkFrames','renderedX','renderedZ']) delete canvas.dataset[key];
      if (!prepared) return;
      prepared.mixer.stopAllAction();
      prepared.mixer.uncacheRoot(prepared.object);
      // SkeletonUtils clones own their skeletons; geometry/materials remain provider-owned.
      const skeletons = new Set<Skeleton>();
      prepared.object.traverse(node => { if (node instanceof SkinnedMesh) skeletons.add(node.skeleton); });
      skeletons.forEach(skeleton => skeleton.dispose());
    };
  }, [prepared, canvas]);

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
    for(const m of prepared.morphs)if(m.mesh.morphTargetInfluences)m.mesh.morphTargetInfluences[m.index]=m.previous;
    const next = moving ? movement ?? prepared.idle : animated ? prepared.actions.get(worldAction.toLowerCase())??prepared.idle : prepared.actions.get(previewAction.toLowerCase())??prepared.idle;
    if (next !== active.current) {
      const fade = moving ? 0.18 : 0.4; // walking reacts at once; posed clips blend softly
      active.current?.fadeOut(fade);
      if(next){const loop=/^(idle|walk|dance|run|meditation|speak|gesture|listen)$/i.test(next.getClip().name)||moving;next.reset().setEffectiveWeight(1).setLoop(loop?LoopRepeat:LoopOnce,loop?Infinity:1);next.clampWhenFinished=!loop;next.fadeIn(fade).play()}
      active.current = next;
    }
    next?.setEffectiveTimeScale(running && next === prepared.walk ? 1.55 : 1);
    // The mixer writes a bone only when its value changes, so the added life is taken off before it and put on after it.
    for (const l of prepared.living) l.bone.quaternion.copy(l.base);
    prepared.mixer.update(dt);
    for (const l of prepared.living) l.base.copy(l.bone.quaternion);
    life.current = MathUtils.damp(life.current, alive && animated && !moving ? 1 : 0, 5, dt);
    if (life.current > 0.001) {
      const now = idleLife(clock.elapsedTime);
      for (const l of prepared.living) {
        turnInRoom(l.bone, up, now.glance * (l.head ? 0.38 : 0.12) * life.current);
        if (!l.head) turnInRoom(l.bone, chestAxis.set(Math.cos(group.rotation.y), 0, -Math.sin(group.rotation.y)), -0.022 * now.breath * life.current);
      }
    }

    for(const m of prepared.morphs){const values=m.mesh.morphTargetInfluences;if(!values)continue;m.previous=values[m.index]??0;if(stockPreset&&model?.stockId===stockPreset.stockId)values[m.index]=MathUtils.clamp(m.previous+expressionOffset(m.name,stockPreset),0,1)}
    if (animated && !prepared.walk && !prepared.run) {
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
    // Observe the actual cloned skeleton/morph state after the mixer advances, not the selected UI button.
    const sample = observed.current, clip = next?.getClip().name ?? '';
    if (sample.clip !== clip) { sample.clip = clip; sample.pose = ''; sample.changed = false; }
    if (next && next.getEffectiveWeight() > .5 && !sample.changed) {
      const values = prepared.poseBones.flatMap(b => [...b.position.toArray(), ...b.quaternion.toArray(), ...b.scale.toArray()]);
      for (const mesh of prepared.poseMeshes) values.push(...(mesh.morphTargetInfluences ?? []));
      const pose = values.map(value => value.toFixed(4)).join(',');
      if (sample.pose && pose !== sample.pose) sample.changed = true;
      sample.pose = pose;
    }
    if (moving && next && /^(walk|run)$/i.test(clip) && next.time > 0) sample.walkFrames++;
    canvas.dataset.renderedAvatar = model?.name ?? '';
    canvas.dataset.renderedClip = clip;
    canvas.dataset.renderedClipTime = String(next?.time ?? 0);
    canvas.dataset.renderedPoseChanged = String(sample.changed);
    canvas.dataset.renderedWalkFrames = String(sample.walkFrames);
    canvas.dataset.renderedX = group.position.x.toFixed(3);
    canvas.dataset.renderedZ = group.position.z.toFixed(3);
  });

  return prepared ? <group ref={root} position={initial.current}><group scale={stockPreset&&model?.stockId===stockPreset.stockId?[stockPreset.width,stockPreset.height/1.8,stockPreset.width]:[1,1,1]}><primitive object={prepared.object} dispose={null} /></group></group> : null;
}
