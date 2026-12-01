
import React, { useState } from 'react';
import { Html } from '@react-three/drei';
import { useTheme } from '../../contexts/ThemeContext';

interface NodeMarkerProps {
  node: {
    id: string;
    name: string;
    lat: number;
    lng: number;
    status?:'verified'|'concept'|'proposal'|'demo';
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
  const color={verified:'#39846b',concept:'#4c7299',proposal:'#a97d3e',demo:'#777777'}[node.status??'demo'];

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
          aria-label={node.name+' — '+(node.status??'demo')}
          onMouseEnter={() => setHovered(true)} 
          onMouseLeave={() => setHovered(false)} 
          onClick={e => {
            e.stopPropagation();
            onClick(node.id);
          }} 
          style={{
            background: color,
            color:'#fff',
            boxShadow: hovered ? '0 4px 20px rgba(216, 179, 106, 0.6), 0 2px 8px rgba(0,0,0,0.3)' : '0 2px 8px rgba(216, 179, 106, 0.4), 0 1px 4px rgba(0,0,0,0.2)',
            textShadow: '0 1px 2px rgba(0,0,0,0.3)',
            fontSize: '10px',
            minWidth: '60px',
            border: '1px solid rgba(255,255,255,0.3)',
            borderRadius: '8px'
          }} 
          className="font-light text-xs"
        >
          {node.name} · {node.status??'demo'}
        </button>
      </Html>
      <mesh>
        <sphereGeometry args={[sphereSize, 8, 8]} />
        <meshStandardMaterial 
          color={color} 
          emissive={color} 
          emissiveIntensity={0.4} 
        />
      </mesh>
    </group>
  );
}
