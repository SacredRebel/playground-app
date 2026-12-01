
import React, { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useTheme } from '../../contexts/ThemeContext';
import useNodes from '../../hooks/useNodes';
import { GlobeGrid } from './GlobeGrid';
import { Decorations } from './Decorations';
import { NodeMarker } from './NodeMarker';

interface GlobeObjectProps {
  onSelect: (id: string) => void;
  rotationSpeed?: number;
  nodeSize?: number;
  showConnections?: boolean;
  autoRotate?: boolean;
}

export function GlobeObject({ 
  onSelect, 
  rotationSpeed = 1, 
  nodeSize = 5, 
  showConnections = true, 
  autoRotate = true 
}: GlobeObjectProps) {
  const { dark } = useTheme();
  const groupRef = useRef<THREE.Group>(null);
  const nodes = useNodes();
  const isDragging = useRef(false);
  const previousMousePosition = useRef({ x: 0, y: 0 });
  
  // Convert settings to usable values
  const actualRotationSpeed = (rotationSpeed / 1000); // Convert to smaller values
  const actualNodeSize = nodeSize / 100; // Convert to smaller scale
  
  useFrame(() => {
    if (groupRef.current && !isDragging.current && autoRotate) {
      groupRef.current.rotation.y += actualRotationSpeed;
    }
  });

  return (
    <group 
      ref={groupRef}
      onPointerDown={(e) => {
        isDragging.current = true;
        previousMousePosition.current = { x: e.clientX, y: e.clientY };
        e.stopPropagation();
      }}
      onPointerMove={(e) => {
        if (isDragging.current) {
          const deltaX = e.clientX - previousMousePosition.current.x;
          previousMousePosition.current = { x: e.clientX, y: e.clientY };
        }
      }}
      onPointerUp={() => {
        isDragging.current = false;
      }}
      onPointerLeave={() => {
        isDragging.current = false;
      }}
    >
      <mesh castShadow receiveShadow>
        <sphereGeometry args={[3, 128, 128]} />
        <meshStandardMaterial
          color={dark ? '#1A1F2C' : '#FDFCF9'}
          opacity={dark ? 0.9 : 0.95}
          transparent={true}
          roughness={dark ? 0.3 : 0.1}
          metalness={dark ? 0.1 : 0.05}
        />
      </mesh>
      
      <mesh scale={[1.02, 1.02, 1.02]}>
        <sphereGeometry args={[3, 64, 64]} />
        <meshBasicMaterial
          color={dark ? '#D8B36A' : '#F0D699'}
          opacity={dark ? 0.1 : 0.05}
          transparent={true}
          side={THREE.BackSide}
        />
      </mesh>
      
      <GlobeGrid showConnections={showConnections} />
      <Decorations />
      {nodes.map((node) => (
        <NodeMarker key={node.id} node={node} onClick={onSelect} size={actualNodeSize} />
      ))}
    </group>
  );
}
