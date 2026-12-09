// Review candidates only. No user data, model invocation, mission authority or site findings.
const rows=[
  {
    "id": "soil",
    "title": "Soil regeneration",
    "publisher": "USDA Natural Resources Conservation Service",
    "url": "https://www.nrcs.usda.gov/conservation-basics/soil/soil-health/soil-health-management",
    "kinds": [
      "garden"
    ],
    "fact": "Soil health practices include reducing disturbance, maintaining cover and living roots, and increasing biological diversity.",
    "question": "How could this conceptual garden maintain living roots and soil cover?",
    "unknown": "Actual soil type, contamination, climate, water availability and baseline soil measurements are unknown."
  },
  {
    "id": "water",
    "title": "Water stewardship",
    "publisher": "US EPA WaterSense",
    "url": "https://www.epa.gov/watersense/landscaping-tips",
    "kinds": [
      "water",
      "garden"
    ],
    "fact": "Landscape water efficiency can be improved through region-appropriate plants and irrigation planning.",
    "question": "Which proposed planting zones need irrigation, and how would water demand be assessed?",
    "unknown": "Actual rainfall, water rights, drainage, irrigation requirements and permits are unknown."
  },
  {
    "id": "food-forest",
    "title": "Food forests",
    "publisher": "USDA Forest Service National Agroforestry Center",
    "url": "https://research.fs.usda.gov/centers/nac/forestfarming",
    "kinds": [
      "garden"
    ],
    "fact": "Forest farming uses a managed tree canopy and intentionally combines crop production with its microclimate.",
    "question": "Which conceptual planting layers could share light and space?",
    "unknown": "Species suitability, soils, climate, food safety, yields and maintenance capacity require local assessment."
  },
  {
    "id": "construction",
    "title": "Sustainable construction",
    "publisher": "US Department of Energy Building Science Education",
    "url": "https://bsesc.energy.gov/energy-basics/how-design-performance",
    "kinds": [
      "home",
      "learning",
      "temple"
    ],
    "fact": "A whole-building approach considers energy performance together with design choices such as passive heating, cooling and landscaping.",
    "question": "Which orientation, envelope and shading alternatives should a qualified designer compare?",
    "unknown": "Structural safety, code compliance, fire performance, materials and actual energy use are not established."
  },
  {
    "id": "renewable-energy",
    "title": "Renewable energy",
    "publisher": "US Energy Information Administration",
    "url": "https://www.eia.gov/energyexplained/renewable-sources/index.php",
    "kinds": [
      "home",
      "learning"
    ],
    "fact": "Renewable energy resources include solar, wind, hydropower, geothermal and biomass.",
    "question": "What demand profile, local resource assessment and storage or grid options would an energy study require?",
    "unknown": "Actual loads, output, costs, interconnection, safety and feasibility have not been assessed."
  },
  {
    "id": "biodiversity",
    "title": "Biodiversity",
    "publisher": "US Fish & Wildlife Service",
    "url": "https://www.fws.gov/our-work/pollinators/how-you-can-help-pollinators",
    "kinds": [
      "garden",
      "water"
    ],
    "fact": "A selection of plants native to the region can support a variety of pollinators.",
    "question": "Which locally appropriate native plants and habitat needs should an ecologist evaluate?",
    "unknown": "Existing species, protected habitats, invasive species and restoration permissions are unknown."
  },
  {
    "id": "community",
    "title": "Responsible community development",
    "publisher": "US EPA",
    "url": "https://www.epa.gov/smartgrowth/about-smart-growth",
    "kinds": [
      "home",
      "learning",
      "temple"
    ],
    "fact": "Smart-growth approaches consider resource conservation, protection of sensitive land and community development choices.",
    "question": "Which community stakeholders, access needs and conservation constraints should guide alternatives?",
    "unknown": "Land tenure, zoning, approvals, local needs and community consent are unverified."
  }
];
export const regenerativeSourceCandidates=Object.freeze(rows.map(row=>Object.freeze({...row,kinds:Object.freeze(row.kinds),reviewState:'pending_steward_review',siteSpecific:false,checkedOn:'2026-12-08'})));
export function selectRegenerativeReferences(kind){
 if(!['temple','garden','water','home','learning'].includes(kind))return [];
 return regenerativeSourceCandidates.filter(row=>row.kinds.includes(kind));
}
