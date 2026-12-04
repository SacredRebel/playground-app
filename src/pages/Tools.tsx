import { Button } from '../components/ui/button';
import { Glyph } from '../components/theme/Glyph';

// Creator tools, folded into Create & Connect (/create#tools). /tools still opens it.
// Nothing launches yet: every tool says so.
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

// Status chips use the theme's own colours, so they read on every mood.
const chip = (status: string) => status === 'Available' ? 'bg-primary/15 text-primary' : status === 'Beta' ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground';

function Column({ title, emoji, tools }: { title: string; emoji: string; tools: typeof softwareTools }) {
  return (
    <div className="space-y-3">
      <h3 className="flex items-center gap-2 text-lg font-semibold"><span aria-hidden><Glyph e={emoji}/></span>{title}</h3>
      <ul className="space-y-3">
        {tools.map(tool => (
          <li key={tool.name} className="rounded-3xl border bg-card p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-3"><span className="text-2xl" aria-hidden><Glyph e={tool.icon}/></span><span className="font-semibold">{tool.name}</span></span>
              <span className={'shrink-0 rounded-full px-2.5 py-1 text-xs ' + chip(tool.status)}>{tool.status}</span>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{tool.description}</p>
            <Button className="mt-3 w-full" variant="outline" disabled title="Tool launches are wired up in a later pass">Coming Soon</Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ToolsSection() {
  return (
    <section id="tools" aria-labelledby="tools-title" className="scroll-mt-24 space-y-4 rounded-[2rem] border bg-card/60 p-5 sm:p-7">
      <div>
        <h2 id="tools-title" className="text-2xl font-semibold">Creator tools</h2>
        <p className="text-sm text-muted-foreground">Software and hardware for your creative work. None of them launch yet.</p>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Column title="Software Tools" emoji="💻" tools={softwareTools}/>
        <Column title="Hardware Tools" emoji="🔧" tools={hardwareTools}/>
      </div>
    </section>
  );
}
