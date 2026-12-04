
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { UniversalHeader } from '../components/UniversalHeader';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';

export default function Tools() {
  const [activeCategory, setActiveCategory] = useState('all');

  const softwareTools = [
    {
      name: "AI Content Generator",
      description: "Create engaging content with AI-powered writing assistance",
      icon: "🤖",
      status: "Available"
    },
    {
      name: "3D Model Builder",
      description: "Design and create 3D models for your virtual worlds",
      icon: "🧊",
      status: "Available"
    },
    {
      name: "Mindforge",
      description: "Advanced AI thinking and reasoning platform",
      icon: "🧠",
      status: "Available"
    },
    {
      name: "Render Engine",
      description: "High-performance 3D rendering and visualization",
      icon: "🎨",
      status: "Available"
    },
    {
      name: "Analytics Dashboard",
      description: "Track performance and engagement across your digital assets",
      icon: "📊",
      status: "Available"
    },
    {
      name: "NFT Minter",
      description: "Create and mint NFTs directly from your digital creations",
      icon: "💎",
      status: "Beta"
    },
    {
      name: "Voice Synthesizer",
      description: "Generate realistic voice overs and audio content",
      icon: "🎙️",
      status: "Coming Soon"
    },
    {
      name: "Collaboration Suite",
      description: "Real-time collaboration tools for team projects",
      icon: "👥",
      status: "Available"
    }
  ];

  const hardwareTools = [
    {
      name: "Smartphone",
      description: "Mobile device for on-the-go access and AR experiences",
      icon: "📱",
      status: "Available"
    },
    {
      name: "Computer",
      description: "High-performance desktop or laptop for intensive tasks",
      icon: "💻",
      status: "Available"
    },
    {
      name: "VR Glasses",
      description: "Virtual reality headsets for immersive experiences",
      icon: "🥽",
      status: "Available"
    },
    {
      name: "Drones",
      description: "Aerial devices for capturing and exploration",
      icon: "🚁",
      status: "Available"
    },
    {
      name: "Hologram Device",
      description: "3D holographic projection and display technology",
      icon: "📡",
      status: "Beta"
    },
    {
      name: "Smart Watch",
      description: "Wearable device for notifications and health tracking",
      icon: "⌚",
      status: "Available"
    },
    {
      name: "Motion Capture",
      description: "Advanced motion tracking for animation and VR",
      icon: "🎯",
      status: "Available"
    },
    {
      name: "Neural Interface",
      description: "Brain-computer interface technology",
      icon: "🧬",
      status: "Coming Soon"
    }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Available': return 'bg-green-100 text-green-800';
      case 'Beta': return 'bg-blue-100 text-blue-800';
      case 'Coming Soon': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <UniversalHeader />
      
      <div className="pt-20 p-6">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <h1 className="text-4xl font-bold mb-2">Creator Tools</h1>
            <p className="text-muted-foreground">Powerful tools to enhance your creative workflow</p>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Software Tools Column */}
            <div>
              <h2 className="text-2xl font-semibold mb-6 flex items-center gap-2">
                💻 Software Tools
              </h2>
              <div className="space-y-4">
                {softwareTools.map((tool, index) => (
                  <motion.div
                    key={tool.name}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card className="hover:shadow-lg transition-shadow">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="text-2xl">{tool.icon}</div>
                            <CardTitle className="text-lg">{tool.name}</CardTitle>
                          </div>
                          <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(tool.status)}`}>
                            {tool.status}
                          </span>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <p className="text-muted-foreground text-sm mb-4">{tool.description}</p>
                        <Button 
                          className="w-full" 
                          size="sm"
                          disabled
                          title="Tool launches are wired up in a later pass"
                        >
                          Coming Soon
                        </Button>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Hardware Tools Column */}
            <div>
              <h2 className="text-2xl font-semibold mb-6 flex items-center gap-2">
                🔧 Hardware Tools
              </h2>
              <div className="space-y-4">
                {hardwareTools.map((tool, index) => (
                  <motion.div
                    key={tool.name}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card className="hover:shadow-lg transition-shadow">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="text-2xl">{tool.icon}</div>
                            <CardTitle className="text-lg">{tool.name}</CardTitle>
                          </div>
                          <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(tool.status)}`}>
                            {tool.status}
                          </span>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <p className="text-muted-foreground text-sm mb-4">{tool.description}</p>
                        <Button 
                          className="w-full" 
                          size="sm"
                          disabled
                          title="Tool launches are wired up in a later pass"
                        >
                          Coming Soon
                        </Button>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
