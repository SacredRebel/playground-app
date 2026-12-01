import React from 'react';
import { motion } from 'framer-motion';
import { UniversalHeader } from '../components/UniversalHeader';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';

// v1 honesty pass: nothing on this page had a working handler, and the
// "connected" states were fake. Everything is now clearly labeled as
// planned. Real integrations arrive with the v2 backend.
export default function Create() {
  const socialPlatforms = [
    { name: 'Facebook', color: 'bg-blue-600' },
    { name: 'Instagram', color: 'bg-gradient-to-r from-purple-500 to-pink-500' },
    { name: 'Twitter', color: 'bg-black' },
    { name: 'LinkedIn', color: 'bg-blue-700' },
    { name: 'TikTok', color: 'bg-black' },
  ];

  const studioTools = [
    { icon: '📝', bg: 'bg-blue-100', fg: 'text-blue-600', name: 'AI Writing Assistant', desc: 'Generate engaging content with AI' },
    { icon: '🎨', bg: 'bg-purple-100', fg: 'text-purple-600', name: 'Design Studio', desc: 'Create visual content and graphics' },
    { icon: '📊', bg: 'bg-green-100', fg: 'text-green-600', name: 'Analytics Dashboard', desc: 'Track performance across platforms' },
  ];

  return (
    <div className="min-h-screen bg-background">
      <UniversalHeader />

      <div className="pt-20 p-6">
        <div className="max-w-7xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-4xl font-bold">Create & Connect</h1>
              <Badge variant="secondary">Planned</Badge>
            </div>
            <p className="text-muted-foreground">
              Social and content integrations are planned for the v2 backend. Nothing here is connected yet.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Card>
              <CardHeader>
                <CardTitle>Social Media Platforms</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {socialPlatforms.map((platform, index) => (
                    <motion.div
                      key={platform.name}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="flex items-center justify-between p-4 border rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full ${platform.color} flex items-center justify-center text-white text-sm font-bold`}>
                          {platform.name[0]}
                        </div>
                        <span className="font-medium">{platform.name}</span>
                      </div>
                      <Button size="sm" variant="outline" disabled title="Integrations arrive with the v2 backend">
                        Coming Soon
                      </Button>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Oomph Integration</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <div className="w-20 h-20 bg-gradient-to-r from-orange-400 to-red-500 rounded-full mx-auto mb-4 flex items-center justify-center text-white text-2xl font-bold">
                    O
                  </div>
                  <h3 className="text-xl font-semibold mb-2">Connect to Oomph</h3>
                  <p className="text-muted-foreground mb-6">Enhance your content creation with AI-powered tools</p>
                  <Button size="lg" disabled title="Integrations arrive with the v2 backend">
                    Coming Soon
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="mt-8">
            <CardHeader>
              <CardTitle>Content Creation Studio</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {studioTools.map((tool) => (
                  <div key={tool.name} className="text-center p-6 border rounded-lg hover:shadow-md transition-shadow">
                    <div className={`w-12 h-12 ${tool.bg} rounded-full mx-auto mb-4 flex items-center justify-center`}>
                      <span className={`${tool.fg} text-xl`}>{tool.icon}</span>
                    </div>
                    <h3 className="font-semibold mb-2">{tool.name}</h3>
                    <p className="text-sm text-muted-foreground mb-4">{tool.desc}</p>
                    <Button size="sm" disabled title="Arrives with the v2 backend">
                      Coming Soon
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
