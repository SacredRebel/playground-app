
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { UniversalHeader } from '../components/UniversalHeader';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Search } from 'lucide-react';

export default function Zomes() {
  const [searchQuery, setSearchQuery] = useState('');

  const zomes = [
    {
      id: 1,
      name: "Innovation Hub",
      description: "A space for breakthrough ideas and collaborative innovation",
      members: 156,
      type: "Public",
      icon: "💡"
    },
    {
      id: 2,
      name: "Creative Commons",
      description: "Where artists and creators come together to share and inspire",
      members: 289,
      type: "Public",
      icon: "🎨"
    },
    {
      id: 3,
      name: "Tech Nexus",
      description: "Advanced technology discussions and development",
      members: 423,
      type: "Private",
      icon: "⚡"
    },
    {
      id: 4,
      name: "Learning Circle",
      description: "Educational resources and skill-sharing community",
      members: 178,
      type: "Public",
      icon: "📚"
    },
    {
      id: 5,
      name: "Render Studio",
      description: "3D rendering and visualization community",
      members: 234,
      type: "Public",
      icon: "🎬"
    },
    {
      id: 6,
      name: "Mindforge Labs",
      description: "AI research and development collaborative space",
      members: 345,
      type: "Private",
      icon: "🧠"
    },
    {
      id: 7,
      name: "Oomph Creative",
      description: "High-energy creative projects and rapid prototyping",
      members: 189,
      type: "Public",
      icon: "🚀"
    },
    {
      id: 8,
      name: "Crypto Collective",
      description: "Blockchain technology and cryptocurrency discussions",
      members: 567,
      type: "Public",
      icon: "₿"
    },
    {
      id: 9,
      name: "Design Systems",
      description: "UI/UX design patterns and system architecture",
      members: 298,
      type: "Public",
      icon: "🎯"
    },
    {
      id: 10,
      name: "Data Science Hub",
      description: "Analytics, machine learning, and data visualization",
      members: 412,
      type: "Private",
      icon: "📊"
    }
  ];

  const filteredZomes = zomes.filter(zome => 
    zome.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    zome.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
            <h1 className="text-4xl font-bold mb-2">Zomes</h1>
            <p className="text-muted-foreground">Discover and join specialized communities</p>
          </motion.div>

          {/* Search Bar */}
          <div className="relative mb-8">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={20} />
            <Input
              placeholder="Search zomes and apps..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 max-w-md"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredZomes.map((zome, index) => (
              <motion.div
                key={zome.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="hover:shadow-lg transition-shadow h-full">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="text-3xl">{zome.icon}</div>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        zome.type === 'Public' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-blue-100 text-blue-800'
                      }`}>
                        {zome.type}
                      </span>
                    </div>
                    <CardTitle>{zome.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground mb-4">{zome.description}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">
                        {zome.members} members
                      </span>
                      <Button size="sm" disabled title="Communities go live with the v2 backend">
                        Coming Soon
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mt-12"
          >
            <Card>
              <CardHeader>
                <CardTitle>Create Your Own Zome</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-6">
                  Start your own community space and bring together like-minded individuals.
                </p>
                <Button size="lg" disabled title="Communities go live with the v2 backend">Create Zome — Coming Soon</Button>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
