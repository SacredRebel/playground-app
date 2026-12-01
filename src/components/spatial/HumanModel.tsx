import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {AnimationMixer,Box3,Vector3,Group,MathUtils} from 'three';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {useHumanAvatar} from '../../contexts/HumanAvatarContext';
import type {Position} from '../../lib/playground/higher-self';
export function HumanModel({position={x:0,z:0},animated=false}:{position?:Position;animated?:boolean}){
 const {model}=useHumanAvatar();const root=useRef<Group>(null);
 const prepared=useMemo(()=>{if(!model)return null;const object=clone(model.gltf.scene);const box=new Box3().setFromObject(object);const size=box.getSize(new Vector3());const center=box.getCenter(new Vector3());const scale=1.8/size.y;object.scale.multiplyScalar(scale);object.position.sub(new Vector3(center.x,box.min.y,center.z).multiplyScalar(scale));const mixer=new AnimationMixer(object);const idle=model.gltf.animations.find(c=>/idle|stand/i.test(c.name));const walk=model.gltf.animations.find(c=>/walk/i.test(c.name));return {object,mixer,idle:idle?mixer.clipAction(idle):null,walk:walk?mixer.clipAction(walk):null}},[model]);
 useEffect(()=>()=>{if(prepared){prepared.mixer.stopAllAction();prepared.mixer.uncacheRoot(prepared.object)}},[prepared]);
 const moving=useRef<boolean|null>(null);useEffect(()=>{moving.current=null},[prepared]);
 useFrame((_state,dt)=>{if(!root.current||!prepared)return;const g=root.current,dx=position.x-g.position.x,dz=position.z-g.position.z;const walking=animated&&Math.hypot(dx,dz)>.035;g.position.x=MathUtils.lerp(g.position.x,position.x,Math.min(1,dt*9));g.position.z=MathUtils.lerp(g.position.z,position.z,Math.min(1,dt*9));if(walking)g.rotation.y=Math.atan2(dx,dz);if(moving.current!==walking){moving.current=walking;const active=walking?prepared.walk??prepared.idle:prepared.idle;for(const action of [prepared.idle,prepared.walk])if(action&&action!==active)action.fadeOut(.18);active?.reset().fadeIn(.18).play()}prepared.mixer.update(Math.min(dt,.05))});
 return prepared?<group ref={root}><primitive object={prepared.object} dispose={null}/></group>:null
}
