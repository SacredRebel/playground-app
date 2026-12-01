
import React from 'react';
import { motion } from 'framer-motion';

interface VoiceBotButtonProps {
  onClick: () => void;
}

export function VoiceBotButton({ onClick }: VoiceBotButtonProps) {
  return (
    <motion.button
      onClick={onClick}
      className="px-5 py-2 bg-primary text-white rounded-full shadow-lg"
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      style={{ boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}
    >
      🎙 Voice
    </motion.button>
  );
}
