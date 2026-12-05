// Static capability directory. No remote calls, membership claims, installs or account data.
export const zomeCatalog = [
  {
    "id": "mindforge",
    "name": "MindForge",
    "description": "Planned business and project-building module. Account-backed project storage is not connected yet.",
    "icon": "🧠",
    "state": "planned",
    "links": []
  },
  {
    "id": "render",
    "name": "Render",
    "description": "Planned spatial design module. Explore the existing Playground world editor and asset brief tools while the Holochain module is not connected.",
    "icon": "🎨",
    "state": "planned",
    "links": [
      {
        "to": "/world-builder",
        "label": "Open World Builder"
      },
      {
        "to": "/asset-studio",
        "label": "Open asset briefs"
      }
    ]
  },
  {
    "id": "oomph",
    "name": "Oomph",
    "description": "Planned content and media module. External publishing and social connections are not connected.",
    "icon": "🚀",
    "state": "planned",
    "links": []
  },
  {
    "id": "academy",
    "name": "Academy",
    "description": "Planned learning module. The existing mission catalog is a separate Playground feature; participation depends on account and mission availability.",
    "icon": "📚",
    "state": "planned",
    "links": [
      {
        "to": "/missions",
        "label": "Explore missions"
      }
    ]
  },
  {
    "id": "marketplace",
    "name": "Marketplace",
    "description": "Planned exchange module. No marketplace purchases, payments or token transfers are offered here.",
    "icon": "🧩",
    "state": "planned",
    "links": []
  },
  {
    "id": "governance",
    "name": "Governance",
    "description": "Planned governance module. Voting and decentralized proposal execution are not connected.",
    "icon": "🏛️",
    "state": "planned",
    "links": []
  }
];
export const softwareCatalog = [
  {
    "id": "world-builder",
    "name": "World Builder",
    "description": "Arrange a world draft and explore existing design tools. Saving and sharing depend on the editor's available storage.",
    "icon": "🏗️",
    "state": "workspace",
    "links": [
      {
        "to": "/world-builder",
        "label": "Open World Builder"
      }
    ]
  },
  {
    "id": "asset-studio",
    "name": "Asset studio",
    "description": "Prepare asset prompts and review checklists. This does not generate or upload assets.",
    "icon": "🎨",
    "state": "workspace",
    "links": [
      {
        "to": "/asset-studio",
        "label": "Open asset studio"
      }
    ]
  },
  {
    "id": "character",
    "name": "Avatar Studio",
    "description": "Explore existing character creation controls. Account and provider availability are shown in the studio.",
    "icon": "👤",
    "state": "workspace",
    "links": [
      {
        "to": "/avatar",
        "label": "Open Avatar Studio"
      }
    ]
  },
  {
    "id": "missions",
    "name": "Missions",
    "description": "Browse the contribution catalog. Preview and account-backed actions depend on the mission service.",
    "icon": "🌱",
    "state": "workspace",
    "links": [
      {
        "to": "/missions",
        "label": "Open missions"
      }
    ]
  },
  {
    "id": "project-maps",
    "name": "Project mind maps",
    "description": "The legacy editor remains preserved; private project persistence must be restored through the canonical project workstream.",
    "icon": "📋",
    "state": "planned",
    "links": []
  },
  {
    "id": "ai-content",
    "name": "AI Content Generator",
    "description": "Planned content authoring integration.",
    "icon": "🤖",
    "state": "planned",
    "links": []
  },
  {
    "id": "analytics",
    "name": "Analytics Dashboard",
    "description": "Planned asset and content analytics.",
    "icon": "📊",
    "state": "planned",
    "links": []
  },
  {
    "id": "nft",
    "name": "NFT Minter",
    "description": "Planned concept; minting and transactions are not available here.",
    "icon": "💎",
    "state": "planned",
    "links": []
  },
  {
    "id": "voice",
    "name": "Voice Synthesizer",
    "description": "Planned voice production integration.",
    "icon": "🎙️",
    "state": "planned",
    "links": []
  },
  {
    "id": "collaboration",
    "name": "Collaboration Suite",
    "description": "Planned shared project collaboration; this catalog does not enable multiplayer.",
    "icon": "👥",
    "state": "planned",
    "links": []
  }
];
export const hardwareCatalog = [
  {
    "id": "smartphone",
    "name": "Smartphone",
    "description": "Device category; no hardware pairing is offered here.",
    "icon": "📱",
    "state": "planned",
    "links": []
  },
  {
    "id": "computer",
    "name": "Computer",
    "description": "Device category; no remote device control is offered here.",
    "icon": "💻",
    "state": "planned",
    "links": []
  },
  {
    "id": "vr",
    "name": "VR headsets",
    "description": "Device category; no XR hardware pairing is offered here.",
    "icon": "🥽",
    "state": "planned",
    "links": []
  },
  {
    "id": "drone",
    "name": "Drones",
    "description": "Future capture workflow concept; no device control.",
    "icon": "🚁",
    "state": "planned",
    "links": []
  },
  {
    "id": "hologram",
    "name": "Hologram Device",
    "description": "Future display concept; no device integration.",
    "icon": "📡",
    "state": "planned",
    "links": []
  },
  {
    "id": "watch",
    "name": "Smart Watch",
    "description": "Future wearable concept; no health or device data is collected.",
    "icon": "⌚",
    "state": "planned",
    "links": []
  },
  {
    "id": "motion",
    "name": "Motion Capture",
    "description": "Future animation workflow; no device pairing.",
    "icon": "🎯",
    "state": "planned",
    "links": []
  },
  {
    "id": "neural",
    "name": "Neural Interface",
    "description": "Future concept; no device integration or neural data collection.",
    "icon": "🧬",
    "state": "planned",
    "links": []
  }
];

export function searchCatalog(entries,query,state="all"){
 const words=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 return entries.filter(entry=>(state==="all"||entry.state===state)&&words.every(word=>`${entry.name} ${entry.description}`.toLowerCase().includes(word)));
}
export function catalogFilter(value){return value==="workspace"||value==="planned"?value:"all";}
export function statusLabel(state){return state==="workspace"?"Open workspace":"Planned";}

export function toolFilterLocation(location,next){
 const params=new URLSearchParams(location.search);
 if(next==="all")params.delete("tools");else params.set("tools",next);
 const search=params.toString();
 return {pathname:location.pathname,search:search?"?"+search:"",hash:location.hash};
}
