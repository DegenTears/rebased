export type AssetGrade = 'silver' | 'gold' | 'neon' | 'members';

export type FoilPresetId =
  | 'liquid-chrome'
  | 'brushed-sterling'
  | 'prismatic-silver'
  | 'obsidian-etch'
  | 'bullion-gold'
  | 'kinetic-neon'
  | 'members-prism';

export type SoundProfileId = 'sterling-cinema' | 'bullion-vault' | 'neon-kinetic' | 'members-private';

export interface FoilParams {
  preset: FoilPresetId;
  grade: AssetGrade;
  intensity: number;       // 0.2 - 1.5
  glimmerDensity: number;  // 0.0 - 1.5
  brushedGrain: number;    // 0.0 - 1.0
  tiltDepth: number;       // 4 - 24 deg
  seed: number;            // Per-card unique optical variation seed
}

export interface LegacyAsset {
  id: string;
  index: number;           // 1 to 100
  code: string;            // LL-001 .. LL-100
  title: string;
  subtitle: string;
  archetype: string;
  grade: AssetGrade;
  gradeLabel: string;
  editionSize: number;
  defaultSerial: number;
  imageUrl: string;
  finishLabel: string;
  agencyUtility: string;
  description: string;
  provenanceNote: string;
  dropWeight: number;
  defaultFoil: FoilParams;
}

export interface VaultedPull {
  pullId: string;
  assetId: string;
  serial: number;
  unpackedAt: string;
  packNumber: number;
  packGrade: AssetGrade;
}

export interface GradeMeta {
  id: AssetGrade;
  name: string;
  shortName: string;
  packTitle: string;
  packTagline: string;
  count: number;
  shaderGradeIndex: number;
  accentHex: string;
  secondaryHex: string;
  borderGradient: string;
  glowRgba: string;
  particleColors: string[];
  description: string;
}

export const GRADE_META: Record<AssetGrade, GradeMeta> = {
  silver: {
    id: 'silver',
    name: 'Sterling Silver',
    shortName: 'Silver',
    packTitle: 'Sterling Silver Pack',
    packTagline: 'Classic brushed-chrome & prismatic silver editions',
    count: 40,
    shaderGradeIndex: 0,
    accentHex: '#E4E8F0',
    secondaryHex: '#9AA4B5',
    borderGradient:
      'linear-gradient(135deg, rgba(255,255,255,0.82) 0%, rgba(120,128,144,0.28) 35%, rgba(235,240,248,0.68) 65%, rgba(75,82,96,0.32) 100%)',
    glowRgba: 'rgba(226, 232, 240, 0.28)',
    particleColors: ['#FFFFFF', '#E2E8F0', '#B8C4D6'],
    description: 'Anisotropic brushed sterling silver with razor-sharp mercury specular highlights.',
  },
  gold: {
    id: 'gold',
    name: '24K Bullion Gold',
    shortName: 'Gold',
    packTitle: 'Bullion Gold Pack',
    packTagline: 'Elevated pull odds for molten 24K gold & champagne foil',
    count: 30,
    shaderGradeIndex: 1,
    accentHex: '#F3D289',
    secondaryHex: '#C89B45',
    borderGradient:
      'linear-gradient(135deg, rgba(255,243,204,0.92) 0%, rgba(179,131,45,0.38) 35%, rgba(246,214,136,0.82) 65%, rgba(122,86,26,0.4) 100%)',
    glowRgba: 'rgba(243, 210, 137, 0.30)',
    particleColors: ['#FFF7D6', '#F3D289', '#D6A44B'],
    description: 'Warm molten 24K gold alloy refraction with champagne-brass micro-flake glimmer.',
  },
  neon: {
    id: 'neon',
    name: 'Kinetic Neon',
    shortName: 'Neon',
    packTitle: 'Kinetic Neon Pack',
    packTagline: 'High-voltage iridescent cyan & violet chrome refractions',
    count: 20,
    shaderGradeIndex: 2,
    accentHex: '#67E8F9',
    secondaryHex: '#C084FC',
    borderGradient:
      'linear-gradient(135deg, rgba(103,232,249,0.92) 0%, rgba(168,85,247,0.52) 45%, rgba(56,189,248,0.88) 78%, rgba(232,121,249,0.55) 100%)',
    glowRgba: 'rgba(103, 232, 249, 0.28)',
    particleColors: ['#A5F3FC', '#67E8F9', '#D8B4FE', '#FFFFFF'],
    description: 'Anodized dark-chrome foil infused with electric cyan and ultraviolet edge optics.',
  },
  members: {
    id: 'members',
    name: 'Specialised Members',
    shortName: 'Members',
    packTitle: 'Members Vault Pack',
    packTagline: 'Private agency tier · Guaranteed Gold, Neon or Members pull',
    count: 10,
    shaderGradeIndex: 3,
    accentHex: '#F7D6E6',
    secondaryHex: '#E5C69B',
    borderGradient:
      'linear-gradient(135deg, rgba(255,244,249,0.95) 0%, rgba(229,198,155,0.68) 32%, rgba(210,228,255,0.88) 64%, rgba(244,184,214,0.62) 100%)',
    glowRgba: 'rgba(247, 214, 230, 0.32)',
    particleColors: ['#FFFFFF', '#F7D6E6', '#F3DEC0', '#D8E7FF'],
    description: 'Bespoke rose-platinum and pearl-diamond prism foil reserved for founding members.',
  },
};

export interface FoilPresetSpec {
  id: FoilPresetId;
  shaderIndex: number;
  name: string;
  summary: string;
  recommended: Omit<FoilParams, 'preset' | 'grade' | 'seed'>;
}

export const FOIL_PRESETS: FoilPresetSpec[] = [
  {
    id: 'liquid-chrome',
    shaderIndex: 0,
    name: 'Liquid Chrome',
    summary: 'Mirror-polished metallic sweep with razor specular bevels.',
    recommended: { intensity: 1.12, glimmerDensity: 0.9, brushedGrain: 0.22, tiltDepth: 15 },
  },
  {
    id: 'brushed-sterling',
    shaderIndex: 1,
    name: 'Brushed Satin',
    summary: 'Directional satin hairline grain inspired by minted bullion bars.',
    recommended: { intensity: 0.96, glimmerDensity: 0.65, brushedGrain: 0.78, tiltDepth: 14 },
  },
  {
    id: 'prismatic-silver',
    shaderIndex: 2,
    name: 'Diamond Prism',
    summary: 'High-density crystalline micro-flake shimmer across sculpted facets.',
    recommended: { intensity: 1.18, glimmerDensity: 1.32, brushedGrain: 0.32, tiltDepth: 16 },
  },
  {
    id: 'obsidian-etch',
    shaderIndex: 3,
    name: 'Obsidian Etch',
    summary: 'Deep matte volcanic contrast with razor-bright metallic ridges.',
    recommended: { intensity: 0.94, glimmerDensity: 0.78, brushedGrain: 0.54, tiltDepth: 14 },
  },
  {
    id: 'bullion-gold',
    shaderIndex: 4,
    name: '24K Hammered',
    summary: 'Warm molten reflection bands tuned for bullion gold radiance.',
    recommended: { intensity: 1.16, glimmerDensity: 1.05, brushedGrain: 0.44, tiltDepth: 15 },
  },
  {
    id: 'kinetic-neon',
    shaderIndex: 5,
    name: 'Electric Arc',
    summary: 'Iridescent holographic neon sheen pulsing across dark chrome edges.',
    recommended: { intensity: 1.24, glimmerDensity: 1.26, brushedGrain: 0.26, tiltDepth: 17 },
  },
  {
    id: 'members-prism',
    shaderIndex: 6,
    name: 'Founders Pearl',
    summary: 'Multi-harmonic rose-platinum & diamond veil exclusive to Members.',
    recommended: { intensity: 1.28, glimmerDensity: 1.42, brushedGrain: 0.28, tiltDepth: 17 },
  },
];

interface BaseSculpture {
  key: string;
  noun: string;
  imageUrl: string;
  domain: string;
}

const SCULPTURES: BaseSculpture[] = [
  {
    key: 'crown',
    noun: 'Crown',
    imageUrl: '/src/assets/images/legacy_chrome_crown_1797148321287.jpg',
    domain: 'Founders Roster Leadership',
  },
  {
    key: 'lens',
    noun: 'Lens',
    imageUrl: '/src/assets/images/legacy_sterling_lens_1797148324316.jpg',
    domain: 'Cinema Production & Framing',
  },
  {
    key: 'wave',
    noun: 'Wave',
    imageUrl: '/src/assets/images/legacy_kinetic_wave_1797148322131.jpg',
    domain: 'Sonic Hook Engineering',
  },
  {
    key: 'slate',
    noun: 'Slate',
    imageUrl: '/src/assets/images/legacy_velvet_slate_1797148322619.jpg',
    domain: 'Short-Form Studio Direction',
  },
  {
    key: 'hourglass',
    noun: 'Meridian',
    imageUrl: '/src/assets/images/legacy_meridian_glass_1797148324359.jpg',
    domain: 'Watch-Time & Retention Strategy',
  },
  {
    key: 'key',
    noun: 'Key',
    imageUrl: '/src/assets/images/legacy_monolith_key_1797148326736.jpg',
    domain: 'Private Agency Vault Access',
  },
];

const SILVER_PREFIXES = [
  'Sterling', 'Mercury', 'Brushed', 'Platinum', 'Quicksilver', 'Chrome', 'Glacier', 'Argon',
  'Milled', 'Alloy', 'Titanium', 'Pewter', 'Specular', 'Mirror', 'Lustre', 'Monolith',
  'Vapor', 'Steel', 'Frost', 'Nickel', 'Cobalt', 'Palladium', 'Satin', 'Horizon',
  'Precision', 'Aperture', 'Vector', 'Echo', 'Kinetic', 'Vanguard', 'Vertex', 'Axis',
  'Zenith', 'Prism', 'Crystalline', 'Alabaster', 'Silverline', 'Foundry', 'Apex', 'Nordic',
];

const GOLD_PREFIXES = [
  'Bullion', 'Sovereign', '24K', 'Aurelia', 'Champagne', 'Molten', 'Gilded', 'Imperial',
  'Amber', 'Solstice', 'Carat', 'Ochre', 'Vermeil', 'Crown-Gold', 'Luminous', 'Helios',
  'Trophy', 'Mint', 'Reserve', 'Doré', 'Burnished', 'Auric', 'Sunburst', 'Treasury',
  'Prestige', 'Radiant', 'Dynasty', 'Atelier', 'Opulent', 'Bespoke',
];

const NEON_PREFIXES = [
  'Hyper', 'Pulse', 'Volt', 'Prism', 'Laser', 'Ultraviolet', 'Spectral', 'Arc',
  'Flux', 'Ion', 'Synth', 'Chromatic', 'Velocity', 'Plasma', 'Cyber-Free', 'Signal',
  'Frequency', 'Strobe', 'Aether', 'Afterglow',
];

const MEMBERS_PREFIXES = [
  'Founding Partner', 'Inner Circle', 'Executive Vault', 'Black-Card', 'Syndicate Sovereign',
  'Chairmans Reserve', 'Private Equity', 'Backstage Monarch', 'Legacy One', 'Origin Architect',
];

const UTILITIES_BY_GRADE: Record<AssetGrade, string[]> = {
  silver: [
    'Monthly Short-Form Retention Audit & Hook Breakdown',
    'Priority Creator Onboarding & Script Framework Access',
    'Quarterly Lighting & Mobile Cinema Lut Pack',
    'Original Sound Hook Mastering & Tempo Sync',
    'Weekly Trend Signal Briefing & Format Playbook',
    'Studio Production Calendar Early Booking Window',
  ],
  gold: [
    'Dedicated Brand Partnership Pitch Desk & Rate Card Optimization',
    'Quarterly Flagship Studio Production Day with Senior Director',
    'Custom Sonic Identity & Exclusive Audio Licensing Rights',
    'Bi-Weekly Executive Retention Forensics & Growth Sprint',
    'Priority Commercial Campaign Casting & Agency Placement',
    'VIP Creator Dinner & Private Strategy Roundtable Invite',
  ],
  neon: [
    'High-Velocity Viral Format Lab & Rapid 48h Edit Turnaround',
    'Bespoke Motion Graphics & Visual Hook Package',
    'Algorithmic Launch War-Room Support for Drop Weeks',
    'Live Stream & Short-Form Multi-Camera Visual Polish',
    'Cross-Creator Collab Matching Across Legacy Roster',
    'Custom Kinetic Soundscape Pack by Agency Audio Lab',
  ],
  members: [
    'Founding Partner Council Seat · Direct Co-Founder Strategy Line',
    'Zero-Fee Flagship Brand Deal Sourcing & Bespoke Legal Concierge',
    'Unlimited Quarterly Production Days & Private Studio Keycard',
    'Revenue-Share Co-Creation Rights on Agency Original Formats',
    'Annual All-Access Global Creator Summit & Executive Retreat',
  ],
};

function build100LegacyAssets(): LegacyAsset[] {
  const assets: LegacyAsset[] = [];

  // 1..40: Sterling Silver Grade
  for (let i = 0; i < 40; i++) {
    const idx = i + 1;
    const sc = SCULPTURES[i % SCULPTURES.length];
    const prefix = SILVER_PREFIXES[i % SILVER_PREFIXES.length];
    const presetCycle: FoilPresetId[] = ['liquid-chrome', 'brushed-sterling', 'prismatic-silver', 'obsidian-etch'];
    const preset = presetCycle[i % presetCycle.length];
    const presetSpec = FOIL_PRESETS.find((p) => p.id === preset)!;
    assets.push({
      id: `ll-${String(idx).padStart(3, '0')}`,
      index: idx,
      code: `LL-${String(idx).padStart(3, '0')}`,
      title: `${prefix} ${sc.noun}`,
      subtitle: `${sc.domain}`,
      archetype: sc.noun,
      grade: 'silver',
      gradeLabel: 'Sterling Silver',
      editionSize: 150,
      defaultSerial: ((idx * 7) % 150) + 1,
      imageUrl: sc.imageUrl,
      finishLabel: `${presetSpec.name} · Silver`,
      agencyUtility: UTILITIES_BY_GRADE.silver[i % UTILITIES_BY_GRADE.silver.length],
      description: `Edition ${idx} of 100 in the Legacy Limited Sterling Silver collection. Sculpted in brushed alloy for ${sc.domain.toLowerCase()}.`,
      provenanceNote: '100% original sculptural studio asset. Verified free of third-party trademarks or IP.',
      dropWeight: 18,
      defaultFoil: {
        preset,
        grade: 'silver',
        intensity: presetSpec.recommended.intensity,
        glimmerDensity: presetSpec.recommended.glimmerDensity,
        brushedGrain: presetSpec.recommended.brushedGrain,
        tiltDepth: presetSpec.recommended.tiltDepth,
        seed: (idx * 0.6180339) % 1,
      },
    });
  }

  // 41..70: 24K Bullion Gold Grade
  for (let i = 0; i < 30; i++) {
    const idx = 41 + i;
    const sc = SCULPTURES[(i + 1) % SCULPTURES.length];
    const prefix = GOLD_PREFIXES[i % GOLD_PREFIXES.length];
    const preset: FoilPresetId = i % 3 === 0 ? 'prismatic-silver' : i % 3 === 1 ? 'bullion-gold' : 'liquid-chrome';
    const presetSpec = FOIL_PRESETS.find((p) => p.id === preset)!;
    assets.push({
      id: `ll-${String(idx).padStart(3, '0')}`,
      index: idx,
      code: `LL-${String(idx).padStart(3, '0')}`,
      title: `${prefix} ${sc.noun}`,
      subtitle: `${sc.domain}`,
      archetype: sc.noun,
      grade: 'gold',
      gradeLabel: '24K Bullion Gold',
      editionSize: 75,
      defaultSerial: ((idx * 5) % 75) + 1,
      imageUrl: sc.imageUrl,
      finishLabel: '24K Bullion Gold Foil',
      agencyUtility: UTILITIES_BY_GRADE.gold[i % UTILITIES_BY_GRADE.gold.length],
      description: `Edition ${idx} of 100 cast in warm molten 24K bullion foil. Created for high-performing creators scaling commercial velocity in ${sc.domain.toLowerCase()}.`,
      provenanceNote: '100% original gold-graded studio asset. Completely free of licensed marks.',
      dropWeight: 11,
      defaultFoil: {
        preset,
        grade: 'gold',
        intensity: 1.14,
        glimmerDensity: 1.05,
        brushedGrain: i % 2 === 0 ? 0.36 : 0.62,
        tiltDepth: 15,
        seed: (idx * 0.6180339) % 1,
      },
    });
  }

  // 71..90: Kinetic Neon Grade
  for (let i = 0; i < 20; i++) {
    const idx = 71 + i;
    const sc = SCULPTURES[(i + 2) % SCULPTURES.length];
    const prefix = NEON_PREFIXES[i % NEON_PREFIXES.length];
    const preset: FoilPresetId = i % 2 === 0 ? 'kinetic-neon' : 'prismatic-silver';
    assets.push({
      id: `ll-${String(idx).padStart(3, '0')}`,
      index: idx,
      code: `LL-${String(idx).padStart(3, '0')}`,
      title: `${prefix} ${sc.noun}`,
      subtitle: `${sc.domain}`,
      archetype: sc.noun,
      grade: 'neon',
      gradeLabel: 'Kinetic Neon',
      editionSize: 50,
      defaultSerial: ((idx * 3) % 50) + 1,
      imageUrl: sc.imageUrl,
      finishLabel: 'Kinetic Neon Chrome Foil',
      agencyUtility: UTILITIES_BY_GRADE.neon[i % UTILITIES_BY_GRADE.neon.length],
      description: `Edition ${idx} of 100 finished in electric dark-chrome iridescence. Built for breakout viral formats and high-energy ${sc.domain.toLowerCase()}.`,
      provenanceNote: '100% original anodized neon-foil render. Zero external IP or brand symbols.',
      dropWeight: 7,
      defaultFoil: {
        preset,
        grade: 'neon',
        intensity: 1.22,
        glimmerDensity: 1.24,
        brushedGrain: 0.28,
        tiltDepth: 16,
        seed: (idx * 0.6180339) % 1,
      },
    });
  }

  // 91..100: Specialised Members Grade (10 ultra-exclusive vault pieces)
  for (let i = 0; i < 10; i++) {
    const idx = 91 + i;
    const sc = SCULPTURES[i % SCULPTURES.length];
    const prefix = MEMBERS_PREFIXES[i % MEMBERS_PREFIXES.length];
    assets.push({
      id: `ll-${String(idx).padStart(3, '0')}`,
      index: idx,
      code: `LL-${String(idx).padStart(3, '0')}`,
      title: `${prefix} ${sc.noun}`,
      subtitle: `Private Members Vault · ${sc.domain}`,
      archetype: sc.noun,
      grade: 'members',
      gradeLabel: 'Specialised Members',
      editionSize: 10,
      defaultSerial: (i % 10) + 1,
      imageUrl: sc.imageUrl,
      finishLabel: 'Founders Pearl-Platinum Prism',
      agencyUtility: UTILITIES_BY_GRADE.members[i % UTILITIES_BY_GRADE.members.length],
      description: `Edition ${idx} of 100 — Specialised Members Private Vault Reserve. Finished in bespoke rose-platinum pearl diamond foil with full founding partner agency privileges.`,
      provenanceNote: 'Private Members Original Reserve. Strictly trademark-free and IP-clear.',
      dropWeight: 3,
      defaultFoil: {
        preset: 'members-prism',
        grade: 'members',
        intensity: 1.28,
        glimmerDensity: 1.42,
        brushedGrain: 0.26,
        tiltDepth: 17,
        seed: (idx * 0.6180339) % 1,
      },
    });
  }

  return assets;
}

export const LEGACY_ASSETS: LegacyAsset[] = build100LegacyAssets();

export function rollPackAssets(packNumber: number, packGrade: AssetGrade): VaultedPull[] {
  // Grade-weighted 3-card pack roll from the 100-asset roster with guaranteed high-grade hit slot 3
  const byGrade: Record<AssetGrade, LegacyAsset[]> = {
    silver: LEGACY_ASSETS.filter((a) => a.grade === 'silver'),
    gold: LEGACY_ASSETS.filter((a) => a.grade === 'gold'),
    neon: LEGACY_ASSETS.filter((a) => a.grade === 'neon'),
    members: LEGACY_ASSETS.filter((a) => a.grade === 'members'),
  };

  const chosenIds = new Set<string>();
  const pickFromGrade = (grade: AssetGrade): LegacyAsset => {
    const candidates = byGrade[grade].filter((a) => !chosenIds.has(a.id));
    const pool = candidates.length > 0 ? candidates : LEGACY_ASSETS.filter((a) => !chosenIds.has(a.id));
    const pick = pool[Math.floor(Math.random() * pool.length)];
    chosenIds.add(pick.id);
    return pick;
  };

  const pickByOdds = (odds: Record<AssetGrade, number>): LegacyAsset => {
    const r = Math.random();
    let acc = 0;
    const order: AssetGrade[] = ['members', 'neon', 'gold', 'silver'];
    for (const g of order) {
      acc += odds[g];
      if (r <= acc) return pickFromGrade(g);
    }
    return pickFromGrade('silver');
  };

  let pulls: LegacyAsset[] = [];

  if (packGrade === 'silver') {
    pulls = [
      pickFromGrade('silver'),
      pickByOdds({ silver: 0.68, gold: 0.22, neon: 0.08, members: 0.02 }),
      pickByOdds({ silver: 0.25, gold: 0.42, neon: 0.23, members: 0.10 }),
    ];
  } else if (packGrade === 'gold') {
    pulls = [
      pickByOdds({ silver: 0.45, gold: 0.45, neon: 0.08, members: 0.02 }),
      pickFromGrade('gold'),
      pickByOdds({ silver: 0.0, gold: 0.58, neon: 0.24, members: 0.18 }),
    ];
  } else if (packGrade === 'neon') {
    pulls = [
      pickByOdds({ silver: 0.35, gold: 0.25, neon: 0.36, members: 0.04 }),
      pickFromGrade('neon'),
      pickByOdds({ silver: 0.0, gold: 0.22, neon: 0.56, members: 0.22 }),
    ];
  } else {
    // Specialised Members Vault Pack: Guaranteed high-tier lineup with high Members hit rate!
    pulls = [
      pickByOdds({ silver: 0.0, gold: 0.55, neon: 0.35, members: 0.10 }),
      pickByOdds({ silver: 0.0, gold: 0.25, neon: 0.45, members: 0.30 }),
      pickByOdds({ silver: 0.0, gold: 0.10, neon: 0.15, members: 0.75 }),
    ];
  }

  const now = new Date().toISOString();
  return pulls.map((asset, i) => ({
    pullId: `${packNumber}-${asset.id}-${Date.now()}-${i}`,
    assetId: asset.id,
    serial: Math.max(1, Math.floor(Math.random() * asset.editionSize) + 1),
    unpackedAt: now,
    packNumber,
    packGrade,
  }));
}

export function formatSerial(serial: number, editionSize: number): string {
  const pad = Math.max(3, String(editionSize).length);
  return `#${String(serial).padStart(pad, '0')}/${String(editionSize).padStart(pad, '0')}`;
}
