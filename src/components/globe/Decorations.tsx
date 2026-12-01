
import React, { useMemo } from 'react';
import * as THREE from 'three';

export function Decorations() {
  const decorations = useMemo(() => {
    const items = [];
    for (let i = 0; i < 100; i++) {
      const phi = Math.random() * Math.PI * 2;
      const theta = Math.random() * Math.PI;
      const radius = 3.15; // Updated radius for the larger globe (3 + 0.15 offset)
      
      const x = radius * Math.sin(theta) * Math.cos(phi);
      const y = radius * Math.sin(theta) * Math.sin(phi);
      const z = radius * Math.cos(theta);
      
      items.push(
        <mesh key={`decoration-${i}`} position={[x, y, z]}>
          <sphereGeometry args={[0.004, 8, 8]} />
          <meshStandardMaterial color="#D8B36A" emissive="#D8B36A" emissiveIntensity={0.5} />
        </mesh>
      );
    }
    return items;
  }, []);

  return <>{decorations}</>;
}
