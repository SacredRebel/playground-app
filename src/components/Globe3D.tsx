
import React, { useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import useNodes,{type Node} from '../hooks/useNodes';
import { GlobeObject } from './globe/GlobeObject';
import { useTheme } from '../contexts/ThemeContext';
import { useSettings } from '../contexts/SettingsContext';

interface Globe3DProps {
  onSelect: (id: string) => void;
  nodes?:Node[];
}

const Globe3D: React.FC<Globe3DProps> = ({ onSelect, nodes }) => {
  const fallbackNodes=useNodes(nodes===undefined);
  const [globeReady, setGlobeReady] = useState(false);
  const [lowPower,setLowPower]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce), (max-width: 640px)').matches);
  const { dark } = useTheme();
  const { settings } = useSettings();
  
  useEffect(() => {
    const timer = setTimeout(() => {
      setGlobeReady(true);
    }, 500);
    
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="absolute inset-0" style={{ zIndex: 0 }}>
      {!globeReady && (
        <div className="absolute inset-0 flex items-center justify-center z-10">
          <div className="text-primary text-xl">Loading Globe...</div>
        </div>
      )}
      <button type="button" className="absolute bottom-2 right-2 z-[1001] rounded-lg border bg-background px-3 py-2 text-xs" onClick={()=>setLowPower(x=>!x)} aria-pressed={lowPower}>{lowPower?"Resume globe animation":"Pause globe animation"}</button>
      <Canvas frameloop={lowPower||!settings.autoRotate?"demand":"always"} dpr={lowPower?1:[1,1.5]} camera={{ position: [0, 0, 10], fov: 60 }}>
        <color attach="background" args={['transparent']} />
        <ambientLight intensity={dark ? 0.4 : 0.6} />
        <directionalLight 
          position={[5, 5, 5]} 
          intensity={dark ? 0.6 : 0.8}
          castShadow
        />
        <pointLight 
          position={[-5, 5, -5]} 
          intensity={dark ? 0.4 : 0.2}
          color={dark ? "#D8B36A" : "#FFFFFF"}
        />
        {dark && (
          <pointLight 
            position={[0, 0, 8]} 
            intensity={0.3}
            color="#D8B36A"
          />
        )}
        <GlobeObject 
          nodes={nodes??fallbackNodes}
          onSelect={onSelect} 
          rotationSpeed={settings.globeRotationSpeed}
          nodeSize={settings.nodeSize}
          showConnections={settings.showConnections}
          autoRotate={!lowPower&&settings.autoRotate}
        />
        <OrbitControls
          enablePan={false}
          minDistance={2}
          maxDistance={10}
          rotateSpeed={0.4}
          zoomSpeed={0.6}
          minPolarAngle={Math.PI * 0.1}
          maxPolarAngle={Math.PI * 0.9}
          enableDamping={!lowPower}
          dampingFactor={0.05}
        />
      </Canvas>
    </div>
  );
};

export default Globe3D;
