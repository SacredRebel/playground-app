import * as THREE from 'three';
// Original procedural concept assets, not surveyed geometry. Shared geometry is intentionally simple for mobile.
const stone='#e4d8bd',trim='#bda77e',water='#579e98';
export function LemuriaSanctuary(){return <group position={[0,0,-10]}>
 <mesh position={[0,.07,0]}><cylinderGeometry args={[4.2,4.4,.14,64]}/><meshStandardMaterial color="#cfc2a8" roughness={.95}/></mesh>
 <mesh position={[0,.24,0]}><cylinderGeometry args={[3.7,4.05,.2,64]}/><meshStandardMaterial color={stone} roughness={.85}/></mesh>
 <mesh position={[0,.37,0]}><cylinderGeometry args={[3.3,3.65,.09,64]}/><meshStandardMaterial color="#eee5d1" roughness={.85}/></mesh>
 {Array.from({length:10},(_,i)=>{const a=(i+1)*Math.PI*2/12;return <group key={i} position={[Math.sin(a)*2.85,.4,Math.cos(a)*2.85]}>
  <mesh position={[0,.08,0]}><cylinderGeometry args={[.34,.39,.16,12]}/><meshStandardMaterial color={trim} roughness={.85}/></mesh>
  <mesh position={[0,1.12,0]}><cylinderGeometry args={[.19,.24,2,12]}/><meshStandardMaterial color={stone} roughness={.88}/></mesh>
  <mesh position={[0,2.14,0]}><cylinderGeometry args={[.33,.23,.16,12]}/><meshStandardMaterial color={trim} roughness={.8}/></mesh>
 </group>})}
 <mesh position={[0,2.68,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[2.85,.16,10,64]}/><meshStandardMaterial color={stone} roughness={.83}/></mesh>
 <mesh position={[0,2.88,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[2.85,.055,8,64]}/><meshStandardMaterial color={trim} metalness={.15} roughness={.55}/></mesh>
 <mesh position={[0,.49,0]}><cylinderGeometry args={[1.27,1.38,.16,48]}/><meshStandardMaterial color={trim} roughness={.8}/></mesh>
 <mesh position={[0,.58,0]}><cylinderGeometry args={[1.13,1.13,.035,48]}/><meshStandardMaterial color={water} roughness={.16} metalness={.12}/></mesh>
 <mesh position={[0,.69,0]}><cylinderGeometry args={[.38,.48,.26,24]}/><meshStandardMaterial color={stone} roughness={.85}/></mesh>
 <mesh position={[0,1.11,0]}><octahedronGeometry args={[.36,0]}/><meshStandardMaterial color="#91c5b5" metalness={.12} roughness={.25}/></mesh>
 {[1.7,2.2,3.15].map(radius=><mesh key={radius} rotation={[-Math.PI/2,0,0]} position={[0,.421,0]}><ringGeometry args={[radius,radius+.025,64]}/><meshBasicMaterial color="#b49b60" side={THREE.DoubleSide}/></mesh>)}
 {[-1,1].map(s=><group key={s} position={[s*4.4,0,1.1]}>{[-.9,.9].map(z=><group key={z} position={[0,0,z]}><mesh position={[0,.15,0]}><boxGeometry args={[1.45,.3,1.45]}/><meshStandardMaterial color="#b09b7f" roughness={.95}/></mesh><mesh position={[0,.31,0]}><boxGeometry args={[1.27,.04,1.27]}/><meshStandardMaterial color="#5b5942" roughness={1}/></mesh>{[-.37,0,.37].map((x,i)=><group key={x} position={[x,.32,0]}><mesh position={[0,.24,0]}><cylinderGeometry args={[.035,.055,.46,6]}/><meshStandardMaterial color="#636748"/></mesh><mesh position={[0,.56,0]} scale={[.25,.42,.25]}><icosahedronGeometry args={[1,1]}/><meshStandardMaterial color={i===1?'#376e59':'#829c62'} roughness={.9}/></mesh></group>)}</group>)}</group>)}
 </group>}
