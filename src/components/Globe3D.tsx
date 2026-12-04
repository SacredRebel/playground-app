import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useInterfaceTheme } from './theme/InterfaceTheme';
import * as THREE from 'three';
import useNodes, { type Node } from '../hooks/useNodes';
import { GlobeObject } from './globe/GlobeObject';
import { EARTH_RADIUS } from './globe/geo';
import { useSettings } from '../contexts/SettingsContext';

interface Globe3DProps {
  onSelect: (id: string) => void;
  nodes?: Node[];
}

// Fit the globe to the narrower side of the view (phones get a farther camera).
function FitCamera() {
  const { camera, size } = useThree();
  useEffect(() => {
    const vfov = THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * (size.width / size.height));
    const distance = EARTH_RADIUS / Math.sin(0.37 * Math.min(vfov, hfov));
    camera.position.set(0, distance * 0.5, distance * 0.866);
    camera.lookAt(0, 0, 0);
  }, [camera, size.width, size.height]);
  return null;
}

function Stars() {
  const geometry = useMemo(() => {
    const p: number[] = [];
    for (let i = 0; i < 700; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(45 + Math.random() * 20);
      p.push(v.x, v.y, v.z);
    }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <points geometry={geometry} raycast={() => null}><pointsMaterial color="#FFF3D6" size={0.12} sizeAttenuation transparent opacity={0.75} depthWrite={false} /></points>;
}

const Globe3D: React.FC<Globe3DProps> = ({ onSelect, nodes }) => {
  const fallbackNodes = useNodes(nodes === undefined);
  const [globeReady, setGlobeReady] = useState(false);
  const { settings } = useSettings();
  const { theme, still } = useInterfaceTheme();

  return (
    <div className="absolute inset-0" style={{ zIndex: 0 }}>
      {!globeReady && (
        <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
          <div className="text-primary text-xl">Loading Globe...</div>
        </div>
      )}
      <Canvas dpr={[1, 1.5]} camera={{ position: [0, 3, 9], fov: 45, near: 0.05, far: 200 }} gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}>
        <FitCamera />
        <Stars />
        <Suspense fallback={null}>
          <GlobeObject
            nodes={nodes ?? fallbackNodes}
            onSelect={onSelect}
            rotationSpeed={settings.globeRotationSpeed}
            nodeSize={settings.nodeSize}
            showConnections={settings.showConnections}
            autoRotate={settings.autoRotate}
            still={still}
            look={theme.globe}
            accent={theme.accent}
          />
          <Ready onReady={() => setGlobeReady(true)} />
        </Suspense>
        <OrbitControls
          enablePan={false}
          minDistance={EARTH_RADIUS * 1.18}
          maxDistance={EARTH_RADIUS * 6}
          rotateSpeed={0.4}
          zoomSpeed={0.6}
          minPolarAngle={Math.PI * 0.1}
          maxPolarAngle={Math.PI * 0.9}
          enableDamping
          dampingFactor={0.05}
        />
      </Canvas>
    </div>
  );
};

function Ready({ onReady }: { onReady: () => void }) {
  useEffect(onReady, [onReady]);
  return null;
}

export default Globe3D;
