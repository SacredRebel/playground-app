import React from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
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
    return <div className="fixed inset-0 z-[9999] grid place-items-center bg-black/50"><div className="bg-card p-5 rounded-xl"><p>Community unavailable or loading.</p><button onClick={onClose}>Close</button></div></div>;
  }

  const hasDestination = !!node.url;

  const handleEnterNode = () => {
    if (!node.url) return;
    if (node.url.startsWith('http')) {
      window.open(node.url, '_blank','noopener,noreferrer');
    } else {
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

        <p className="mb-2 capitalize font-semibold">{node.status} · {node.region}</p><div className="mb-6">
          <p className="text-foreground/80">
            {node.description || `Explore the ${node.name} node and discover its unique features and opportunities.`}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-background/50 p-4 rounded-lg">
            <h3 className="font-medium text-primary">Location</h3>
            <p className="text-sm">{node.region} · illustrative regional placement</p>
          </div>
          <div className="bg-background/50 p-4 rounded-lg">
            <h3 className="font-medium text-primary">Type</h3>
            <p className="text-sm capitalize">{node.node_type || 'internal'}</p>
          </div>
        </div>

        {node.mission&&<p className="mb-3">{node.mission}</p>}{node.source_url&&<a className="underline block mb-3" href={node.source_url} target="_blank" rel="noreferrer">Public provenance source</a>}{node.status==='proposal'&&<p className="text-sm mb-3">Proposal only; no private land access or site missions authorized.</p>}<Link className="underline block mb-4" onClick={onClose} to={'/missions?region='+encodeURIComponent(node.region)}>Discover regional missions</Link><div className="flex justify-between">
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
