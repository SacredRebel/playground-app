
import React, { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface NodePortalProps {
  children: React.ReactNode;
  isOpen: boolean;
  onClose: () => void;
}

export default function NodePortal({ children, isOpen, onClose }: NodePortalProps) {
  const portalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (portalRef.current && !portalRef.current.contains(event.target as Node)) {
        onClose();
      }
    }
    
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          initial={{ opacity: 0 }} 
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            ref={portalRef}
            className="bg-background p-6 rounded-2xl w-11/12 max-w-md shadow-lg z-[9999]"
            initial={{ scale: 0.8, y: 30, opacity: 0 }} 
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.8, y: 30, opacity: 0 }}
            transition={{ type: "spring", damping: 20 }}
          >
            {children}
            <button 
              onClick={onClose} 
              className="mt-4 px-3 py-1 rounded-full bg-primary text-white text-sm hover:bg-primary-alt transition-colors"
            >
              Close
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
