
import React, { useState } from 'react';
import { Html } from '@react-three/drei';
import { useTheme } from '../../contexts/ThemeContext';

interface NodeMarkerProps {
  node: {
    id: string;
    name: string;
    lat: number;
    lng: number;
  };
  onClick: (id: string) => void;
  size?: number;
}

export function NodeMarker({
  node,
  onClick,
  size = 0.05
}: NodeMarkerProps) {
  const [hovered, setHovered] = useState(false);
  const { dark } = useTheme();

  const phi = (90 - node.lat) * (Math.PI / 180);
  const theta = node.lng * (Math.PI / 180);
  const radius = 3.06;
  
  const x = radius * Math.sin(phi) * Math.cos(theta);
  const y = radius * Math.cos(phi);
  const z = radius * Math.sin(phi) * Math.sin(theta);

  const sphereSize = Math.max(0.003, size);

  return (
    <group position={[x, y, z]}>
      <Html center distanceFactor={8} zIndexRange={[1000, 0]} occlude={false} style={{
        pointerEvents: 'auto',
        userSelect: 'none'
      }} transform sprite>
        <button 
          onMouseEnter={() => setHovered(true)} 
          onMouseLeave={() => setHovered(false)} 
          onClick={e => {
            e.stopPropagation();
            onClick(node.id);
          }} 
          style={{
            background: hovered ? 'linear-gradient(135deg, #EACC88 0%, #D8B36A 100%)' : 'linear-gradient(135deg, #D8B36A 0%, #B8954A 100%)',
            boxShadow: hovered ? '0 4px 20px rgba(216, 179, 106, 0.6), 0 2px 8px rgba(0,0,0,0.3)' : '0 2px 8px rgba(216, 179, 106, 0.4), 0 1px 4px rgba(0,0,0,0.2)',
            textShadow: '0 1px 2px rgba(0,0,0,0.3)',
            fontSize: '10px',
            minWidth: '60px',
            border: '1px solid rgba(255,255,255,0.3)',
            borderRadius: '8px'
          }} 
          className="font-light text-xs"
        >
          {node.name}
        </button>
      </Html>
      <mesh>
        <sphereGeometry args={[sphereSize, 8, 8]} />
        <meshStandardMaterial 
          color={hovered ? "#EACC88" : "#D8B36A"} 
          emissive={hovered ? "#EACC88" : "#D8B36A"} 
          emissiveIntensity={0.4} 
        />
      </mesh>
    </group>
  );
}
