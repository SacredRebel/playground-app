
import React, { useEffect } from 'react';
import Globe3D from '../components/Globe3D';
import { UniversalHeader } from '../components/UniversalHeader';
import { useModal } from '../contexts/ModalContext';
import { motion } from 'framer-motion';
import { useTheme } from '../contexts/ThemeContext';
import { useNodeCatalog } from '../hooks/useNodes';

export default function Home() {
  const { open } = useModal();
  const { dark } = useTheme();
  const { nodes } = useNodeCatalog();

  useEffect(() => {
    document.body.classList.add('home-page');
    document.body.style.overflow = 'hidden';
    
    return () => {
      document.body.classList.remove('home-page');
      document.body.style.overflow = 'auto';
    };
  }, []);

  return (
    <div className="w-full h-screen relative overflow-hidden">
      {/* Fixed Background */}
      <div 
        className="fixed inset-0 w-full h-full"
        style={{
          background: dark 
            ? 'radial-gradient(ellipse at center, rgba(20, 25, 40, 0.9) 0%, rgba(5, 10, 25, 0.95) 50%, rgba(0, 0, 10, 1) 100%)'
            : 'radial-gradient(ellipse at 50% 45%, var(--pg-glow) 0%, var(--pg-card) 45%, #2b2318 100%)', // the Earth needs space behind it; light mode gets a warm dawn edge
          zIndex: 0
        }}
      />
      
      {/* Globe Container */}
      <div className="absolute inset-0 z-10">
        <Globe3D onSelect={open} nodes={nodes} />
      </div>
      
      <div className="relative z-20">
        <UniversalHeader showOnHomePage />
      </div>
      <p className="pointer-events-none fixed bottom-2 left-3 z-20 text-[10px] text-white/50">Earth imagery: NASA Blue Marble &amp; Black Marble</p>
    </div>
  );
}
