
import React from 'react';
import { motion } from 'framer-motion';

interface NodeMarkerProps {
  lat: number;
  lng: number;
  onHover: () => void;
  onClick: () => void;
}

export default function NodeMarker({ lat, lng, onHover, onClick }: NodeMarkerProps) {
  return (
    <motion.div
      className="absolute w-4 h-4 bg-primary rounded-full cursor-pointer"
      style={{ 
        left: lng, 
        top: lat,
      }}
      whileHover={{ 
        scale: 1.5, 
        backgroundColor: 'var(--gold-alt)',
        boxShadow: '0 0 15px var(--gold)'
      }}
      onHoverStart={onHover}
      onHoverEnd={onHover}
      onClick={onClick}
    />
  );
}
