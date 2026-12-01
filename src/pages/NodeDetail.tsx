import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import useNodes from '../hooks/useNodes';

interface NodeDetailProps {
  id: string;
  onClose: () => void;
}

const NodeDetail = ({ id, onClose }: NodeDetailProps) => {
  const nodes = useNodes();
  const navigate = useNavigate();
  const node = nodes.find((n) => n.id === id);

  if (!node) {
    return null;
  }

  const hasDestination = !!node.url;

  const handleEnterNode = () => {
    if (!node.url) return;
    if (!node.url.startsWith('/') || node.url.startsWith('//')) {
      if (node.url.startsWith('https://')) window.open(node.url, '_blank', 'noopener,noreferrer');
    } else {
      if (!node.url.startsWith('/') || node.url.startsWith('//')) return;
      onClose();
      navigate(node.url);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999]"
      onClick={onClose}
    >
      <motion.div
        className="bg-card p-6 rounded-2xl w-11/12 max-w-md shadow-lg border border-primary/30"
        initial={{ scale: 0.8, y: 30, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.8, y: 30, opacity: 0 }}
        transition={{ type: 'spring', damping: 20 }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-2xl font-bold mb-4 text-primary">{node.name}</h2>

        <p className="text-xs uppercase mb-2">{node.status || "demo"} · {node.status==="verified"?"verified listing":"not verified activity"}</p>
        <div className="mb-6">
          <p className="text-foreground/80">
            {node.description || `Explore the ${node.name} node and discover its unique features and opportunities.`}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-background/50 p-4 rounded-lg">
            <h3 className="font-medium text-primary">Location</h3>
            <p className="text-sm">{node.status==='demo'?'Illustrative position': 'Coarse region pin'}</p>
          </div>
          <div className="bg-background/50 p-4 rounded-lg">
            <h3 className="font-medium text-primary">Type</h3>
            <p className="text-sm capitalize">{node.node_type || 'internal'}</p>
          </div>
        </div>

        <div className="flex justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-primary/50 rounded-full text-foreground hover:bg-primary/10 transition-colors"
          >
            Close
          </button>
          <button
            onClick={handleEnterNode}
            disabled={!hasDestination}
            className="px-4 py-2 bg-primary text-white rounded-full hover:bg-primary-alt transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {hasDestination ? `Enter ${node.name}` : 'No destination yet'}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default NodeDetail;
