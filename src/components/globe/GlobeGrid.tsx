
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useTheme } from '../../contexts/ThemeContext';

interface GlobeGridProps {
  showConnections?: boolean;
}

export function GlobeGrid({ showConnections = true }: GlobeGridProps) {
  const { dark } = useTheme();
  const LAT_STEP = 15, LON_STEP = 15;
  const radius = 3.02;
  
  const lines = useMemo(() => {
    if (!showConnections) return [];
    
    const items = [];
    
    // Latitude circles
    for (let lat = -90; lat <= 90; lat += LAT_STEP) {
      const phi = (90 - lat) * (Math.PI/180);
      const points = [];
      
      for (let lon = 0; lon <= 360; lon += 3) {
        const theta = lon * (Math.PI/180);
        const x = radius * Math.sin(phi) * Math.cos(theta);
        const y = radius * Math.cos(phi);
        const z = radius * Math.sin(phi) * Math.sin(theta);
        points.push(new THREE.Vector3(x, y, z));
      }
      
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      items.push(
        <primitive key={`lat-${lat}`} object={new THREE.Line(
          geometry,
          new THREE.LineBasicMaterial({ 
            color: dark ? "#D8B36A" : "#E8D5A3",
            opacity: dark ? 0.6 : 0.4,
            transparent: true,
            linewidth: 2
          })
        )} />
      );
    }
    
    // Longitude lines
    for (let lon = 0; lon < 360; lon += LON_STEP) {
      const theta = lon * (Math.PI/180);
      const points = [];
      
      for (let lat = -90; lat <= 90; lat += 3) {
        const phi = (90 - lat) * (Math.PI/180);
        const x = radius * Math.sin(phi) * Math.cos(theta);
        const y = radius * Math.cos(phi);
        const z = radius * Math.sin(phi) * Math.sin(theta);
        points.push(new THREE.Vector3(x, y, z));
      }
      
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      items.push(
        <primitive key={`lon-${lon}`} object={new THREE.Line(
          geometry,
          new THREE.LineBasicMaterial({ 
            color: dark ? "#D8B36A" : "#E8D5A3",
            opacity: dark ? 0.6 : 0.4,
            transparent: true,
            linewidth: 2
          })
        )} />
      );
    }
    
    return items;
  }, [dark, showConnections]);
  
  return <>{lines}</>;
}
