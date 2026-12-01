
import React, { useEffect } from 'react';
import Globe3D from '../components/Globe3D';
import { UniversalHeader } from '../components/UniversalHeader';
import { useModal } from '../contexts/ModalContext';
import { motion } from 'framer-motion';
import { useIdentity } from '../contexts/IdentityContext';
import { Link } from 'react-router-dom';
import {useNodeCatalog} from '../hooks/useNodes';
import { useTheme } from '../contexts/ThemeContext';

export default function Home() {
  const {nodes,status}=useNodeCatalog();
  const { open } = useModal();
  const { dark } = useTheme();
  const { profile } = useIdentity();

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
            : 'linear-gradient(135deg, #FDF8F0 0%, #F5F0E8 50%, #EDE8D8 100%)',
          zIndex: 0
        }}
      />
      
      {/* Globe Container */}
      <div className="absolute inset-0 z-10">
        <Globe3D onSelect={open} nodes={nodes} />
        <div className="absolute top-24 left-4 right-4 z-20 flex flex-wrap justify-center gap-2 pointer-events-auto"><Link className="rounded-full bg-primary px-4 py-2 text-primary-foreground text-sm" to="/higher-self">Create your Higher Self</Link><Link className="rounded-full border bg-background px-4 py-2 text-sm" to="/spatial">Enter spatial world</Link><Link className="rounded-full border bg-background px-4 py-2 text-sm" to="/missions">Missions</Link><Link className="rounded-full border bg-background px-4 py-2 text-sm" to="/communities">Communities</Link><Link className="rounded-full border bg-background px-4 py-2 text-sm" to="/land-atlas">Land discovery</Link></div>
        {profile?.avatar_url && <Link to="/account" className="absolute bottom-16 left-4 z-20 flex items-center gap-2 rounded-xl bg-background/90 p-2"><img referrerPolicy="no-referrer" src={profile.avatar_url} alt="Your saved avatar" className="h-10 w-10 rounded-full"/><span className="text-xs">Your identity · private overlay</span></Link>}
        <p className="absolute bottom-4 left-4 z-20 max-w-[65%] rounded bg-background/90 px-2 py-1 text-xs text-foreground pointer-events-none">{status==='published'?'Published directory · region markers, not live presence':status==='loading'?'Loading community directory…':'Preview globe · illustrative locations, not verified community activity'}</p>
      </div>
      
      <div className="relative z-20">
        <UniversalHeader showOnHomePage />
      </div>
    </div>
  );
}
