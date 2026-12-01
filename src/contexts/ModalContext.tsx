
import React, { createContext, useState, useContext } from 'react';

interface ModalContextType {
  activeId: string | null;
  open: (id: string) => void;
  close: () => void;
}

const ModalContext = createContext<ModalContextType | undefined>(undefined);
export const useModal = () => {
  const context = useContext(ModalContext);
  if (!context) {
    throw new Error('useModal must be used within a ModalProvider');
  }
  return context;
};

export function ModalProvider({ children }: { children: React.ReactNode }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  
  return (
    <ModalContext.Provider value={{ 
      activeId, 
      open: (id) => setActiveId(id), 
      close: () => setActiveId(null) 
    }}>
      {children}
    </ModalContext.Provider>
  );
}
