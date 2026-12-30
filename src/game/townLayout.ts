export const TOWN_HALF_SIZE = 48; // playable basin spans [-48, 48]
export const TOWN_SIZE = TOWN_HALF_SIZE * 2; // 96m (1.5x diorama basin)
export const ROAD_BOUND_LIMIT = 43.5; // soft natural clamp keeping truck inside village

export interface BoxObstacle {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  label?: string;
}

export interface CircleObstacle {
  x: number;
  z: number;
  radius: number;
}

export interface RoadRect {
  cx: number;
  cz: number;
  w: number;
  d: number;
  dashedAxis?: 'x' | 'z';
}

export interface RoadCircle {
  x: number;
  z: number;
  outerR: number;
  innerR: number;
}

export interface BuildingDef {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  rotY: number;
  kind: 'chalet' | 'bakery' | 'lodge' | 'post' | 'garage' | 'clocktower' | 'lighthouse' | 'windmill';
  wallColor: string;
  roofColor: string;
  awning?: 'red' | 'green';
}

export interface LampDef {
  x: number;
  z: number;
  rotY: number;
}

export interface SnowmanDef {
  x: number;
  z: number;
  rotY: number;
}

export interface BonfireDef {
  x: number;
  z: number;
}

export type BiomeId =
  | 'alpine_village'
  | 'frozen_lake'
  | 'arctic_harbor'
  | 'alpine_canyon'
  | 'glacier_summit';

export const BIOME_LABELS: Record<BiomeId, string> = {
  alpine_village: 'Desa Pinus',
  frozen_lake: 'Danau Beku',
  arctic_harbor: 'Pelabuhan Arktik',
  alpine_canyon: 'Ngarai Alpine',
  glacier_summit: 'Puncak Gletser',
};

export interface LandscapeProp {
  kind:
    | 'ice_sheet'
    | 'glacier_spire'
    | 'harbor_pier'
    | 'cargo_crate'
    | 'harbor_bollard'
    | 'canyon_cliff'
    | 'canyon_boulder'
    | 'firewood_rack'
    | 'log_bench';
  x: number;
  z: number;
  w?: number;
  d?: number;
  h?: number;
  rotY: number;
  scale: number;
  color?: string;
}

export interface TreeDef {
  x: number;
  z: number;
  scale: number;
  tint: number;
  rotY: number;
}

export interface FenceSegment {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
}

export interface BellSpot {
  x: number;
  z: number;
}

export type MapArchetype =
  | 'classic_plaza'
  | 'twin_courts'
  | 'alpine_cross'
  | 'grand_loop'
  | 'switchback_pass';

export interface TownTheme {
  id: 'morning' | 'sunset' | 'twilight' | 'misty';
  name: string;
  skyHex: string;
  fogHex: string;
  fogDensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiInt: number;
  keyHex: string;
  keyInt: number;
  rimHex: string;
  rimInt: number;
  meadowHex: string;
  exposure: number;
}

export const TOWN_THEMES: TownTheme[] = [
  {
    id: 'morning',
    name: 'Pagi Cerah',
    skyHex: '#C8DDF0',
    fogHex: '#C8DDF0',
    fogDensity: 0.0085,
    hemiSky: '#C6E0FA',
    hemiGround: '#6F88A0',
    hemiInt: 1.05,
    keyHex: '#FFF0D4',
    keyInt: 2.25,
    rimHex: '#9AC2EA',
    rimInt: 0.58,
    meadowHex: '#DFEAF4',
    exposure: 1.08,
  },
  {
    id: 'sunset',
    name: 'Senja Emas',
    skyHex: '#E5C4AE',
    fogHex: '#E2C0AA',
    fogDensity: 0.0092,
    hemiSky: '#F5D6BE',
    hemiGround: '#6B606E',
    hemiInt: 0.96,
    keyHex: '#FFD09A',
    keyInt: 2.15,
    rimHex: '#A7A6CF',
    rimInt: 0.65,
    meadowHex: '#E4E2EA',
    exposure: 1.06,
  },
  {
    id: 'twilight',
    name: 'Biru Senja',
    skyHex: '#96B0CE',
    fogHex: '#93ACC9',
    fogDensity: 0.0098,
    hemiSky: '#A6C2E4',
    hemiGround: '#4A5D74',
    hemiInt: 0.92,
    keyHex: '#E8EFFE',
    keyInt: 1.75,
    rimHex: '#FFB97A',
    rimInt: 0.52,
    meadowHex: '#CFDDE9',
    exposure: 1.04,
  },
  {
    id: 'misty',
    name: 'Kabut Pinus',
    skyHex: '#BFD6DA',
    fogHex: '#BCD3D7',
    fogDensity: 0.009,
    hemiSky: '#CFE4E7',
    hemiGround: '#66808A',
    hemiInt: 1.08,
    keyHex: '#F7F8EE',
    keyInt: 2.1,
    rimHex: '#8FBAC4',
    rimInt: 0.55,
    meadowHex: '#DCEAE8',
    exposure: 1.06,
  },
];

export const ARCHETYPE_LABELS: Record<MapArchetype, string> = {
  classic_plaza: 'Plaza Jam',
  twin_courts: 'Alun Kembar',
  alpine_cross: 'Simpang Pinus',
  grand_loop: 'Lingkar Lodge',
  switchback_pass: 'Jalur Kelok Puncak',
};

export interface TownMap {
  seed: number;
  level: number;
  biome: BiomeId;
  biomeLabel: string;
  archetype: MapArchetype;
  archetypeLabel: string;
  theme: TownTheme;
  roads: RoadRect[];
  plazas: RoadCircle[];
  garageApron: RoadRect;
  garagePad: { x: number; z: number; radius: number };
  truckSpawn: { x: number; z: number; heading: number };
  buildings: BuildingDef[];
  boxObstacles: BoxObstacle[];
  circleObstacles: CircleObstacle[];
  lamps: LampDef[];
  snowmen: SnowmanDef[];
  bonfires: BonfireDef[];
  festivalTreePos: { x: number; z: number } | null;
  fences: FenceSegment[];
  trees: TreeDef[];
  bellSpots: BellSpot[];
  landscapeProps: LandscapeProp[];
  getRoadSurfaceAt: (x: number, z: number) => 'asphalt' | 'cobble' | 'garage' | 'snow';
}

function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

const WALL_PALETTES = [
  '#EFE4CE',
  '#E8DAC2',
  '#D8B88C',
  '#9A6B46',
  '#8B5E3C',
  '#875B3A',
  '#D6C6B4',
  '#C89F7A',
];

const ROOF_PALETTES = [
  '#9E3E2E',
  '#8C3B2D',
  '#2D524A',
  '#334857',
  '#6B3429',
  '#414C56',
  '#2F4D44',
  '#4A3832',
];

function computeSurface(
  x: number,
  z: number,
  roads: RoadRect[],
  plazas: RoadCircle[],
  garageApron: RoadRect,
): 'asphalt' | 'cobble' | 'garage' | 'snow' {
  for (let i = 0; i < plazas.length; i++) {
    const p = plazas[i];
    const dx = x - p.x;
    const dz = z - p.z;
    const dSq = dx * dx + dz * dz;
    if (dSq < p.innerR * p.innerR) return 'snow';
    if (dSq <= p.outerR * p.outerR) return 'cobble';
  }

  if (
    Math.abs(x - garageApron.cx) <= garageApron.w * 0.5 &&
    Math.abs(z - garageApron.cz) <= garageApron.d * 0.5
  ) {
    return 'garage';
  }

  for (let i = 0; i < roads.length; i++) {
    const r = roads[i];
    if (Math.abs(x - r.cx) <= r.w * 0.5 && Math.abs(z - r.cz) <= r.d * 0.5) {
      return 'asphalt';
    }
  }

  return 'snow';
}

function overlapsAnyBuilding(
  x: number,
  z: number,
  halfW: number,
  halfD: number,
  buildings: BuildingDef[],
  margin: number,
): boolean {
  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    const isSide = Math.abs(Math.sin(b.rotY)) > 0.7;
    const bw = (isSide ? b.d : b.w) * 0.5;
    const bd = (isSide ? b.w : b.d) * 0.5;
    if (Math.abs(x - b.x) < halfW + bw + margin && Math.abs(z - b.z) < halfD + bd + margin) {
      return true;
    }
  }
  return false;
}

function rectClearOfRoads(
  x: number,
  z: number,
  halfW: number,
  halfD: number,
  margin: number,
  roads: RoadRect[],
  plazas: RoadCircle[],
  garageApron: RoadRect,
): boolean {
  const hw = halfW + margin;
  const hd = halfD + margin;
  // Sample 9 points around & inside footprint for fast exact check
  const sampleXs = [x - hw, x, x + hw];
  const sampleZs = [z - hd, z, z + hd];
  for (const sx of sampleXs) {
    for (const sz of sampleZs) {
      if (computeSurface(sx, sz, roads, plazas, garageApron) !== 'snow') {
        return false;
      }
    }
  }
  // Extra center distance check against plaza inner islands
  for (const p of plazas) {
    const dx = Math.abs(x - p.x);
    const dz = Math.abs(z - p.z);
    if (Math.hypot(dx, dz) < p.outerR + Math.max(halfW, halfD) * 0.65 + margin * 0.4) {
      return false;
    }
  }
  return true;
}

function transformPoint(
  x: number,
  z: number,
  rotQuarter: number,
  flipX: boolean,
  flipZ: boolean,
): { x: number; z: number } {
  let px = flipX ? -x : x;
  let pz = flipZ ? -z : z;
  const q = ((rotQuarter % 4) + 4) % 4;
  if (q === 1) {
    return { x: -pz, z: px };
  }
  if (q === 2) {
    return { x: -px, z: -pz };
  }
  if (q === 3) {
    return { x: pz, z: -px };
  }
  return { x: px, z: pz };
}

function transformRect(
  rect: RoadRect,
  rotQuarter: number,
  flipX: boolean,
  flipZ: boolean,
): RoadRect {
  const c = transformPoint(rect.cx, rect.cz, rotQuarter, flipX, flipZ);
  const swapAxes = (((rotQuarter % 2) + 2) % 2) === 1;
  const w = swapAxes ? rect.d : rect.w;
  const d = swapAxes ? rect.w : rect.d;
  const dashedAxis = rect.dashedAxis
    ? swapAxes
      ? rect.dashedAxis === 'x'
        ? 'z'
        : 'x'
      : rect.dashedAxis
    : undefined;
  return { cx: c.x, cz: c.z, w, d, dashedAxis };
}

export interface TownPreviewMeta {
  biome: BiomeId;
  biomeLabel: string;
  archetype: MapArchetype;
  archetypeLabel: string;
  themeIdx: number;
}

export function previewTownMeta(
  level: number,
  seedOffset = 0,
  preset: 'auto' | BiomeId = 'auto',
): TownPreviewMeta {
  const presetMapping: Record<BiomeId, { archetype: MapArchetype; themeIdx: number }> = {
    alpine_village: { archetype: 'classic_plaza', themeIdx: 0 },
    frozen_lake: { archetype: 'twin_courts', themeIdx: 3 },
    arctic_harbor: { archetype: 'grand_loop', themeIdx: 2 },
    alpine_canyon: { archetype: 'alpine_cross', themeIdx: 1 },
    glacier_summit: { archetype: 'switchback_pass', themeIdx: 0 },
  };

  const archetypes: MapArchetype[] = [
    'classic_plaza',
    'twin_courts',
    'alpine_cross',
    'grand_loop',
    'switchback_pass',
  ];
  const biomes: BiomeId[] = [
    'alpine_village',
    'frozen_lake',
    'arctic_harbor',
    'alpine_canyon',
    'glacier_summit',
  ];

  let archetype: MapArchetype;
  let biome: BiomeId;
  let themeIdx: number;

  if (preset !== 'auto' && presetMapping[preset]) {
    biome = preset;
    // Rotate street archetype across levels even when player locks a favorite biome
    const baseArchIdx = archetypes.indexOf(presetMapping[preset].archetype);
    const archIdx =
      level === 1 && seedOffset === 0
        ? baseArchIdx
        : (baseArchIdx + level - 1 + seedOffset) % archetypes.length;
    archetype = archetypes[archIdx];
    themeIdx =
      level === 1 && seedOffset === 0
        ? presetMapping[preset].themeIdx
        : (presetMapping[preset].themeIdx + level - 1 + seedOffset) % TOWN_THEMES.length;
  } else {
    const archIdx =
      level === 1 && seedOffset === 0
        ? 0
        : (level - 1 + seedOffset) % archetypes.length;
    archetype = archetypes[archIdx];

    // Step by 2 (coprime to 5) so archetype & biome never lock into the same pair each level
    const biomeIdx =
      level === 1 && seedOffset === 0
        ? 0
        : ((level - 1) * 2 + seedOffset) % biomes.length;
    biome = biomes[biomeIdx];

    themeIdx =
      level === 1 && seedOffset === 0
        ? 0
        : ((level - 1) * 3 + seedOffset) % TOWN_THEMES.length;
  }

  return {
    biome,
    biomeLabel: BIOME_LABELS[biome],
    archetype,
    archetypeLabel: ARCHETYPE_LABELS[archetype],
    themeIdx,
  };
}

/**
 * Generates a deterministic, fully playable 96m x 96m alpine village layout
 * with quadrant rotation, axis mirroring, asymmetric streets, and biome variety per level.
 */
export function generateTownMap(
  level: number,
  seedOffset = 0,
  preset: 'auto' | BiomeId = 'auto',
): TownMap {
  const seed = Math.max(1, Math.floor(level * 7919 + seedOffset * 13337 + 20261227));
  const rng = mulberry32(seed);
  const { archetype, biome, themeIdx } = previewTownMeta(level, seedOffset, preset);

  const baseTheme = TOWN_THEMES[themeIdx];
  const theme: TownTheme =
    biome === 'glacier_summit'
      ? {
          ...baseTheme,
          skyHex: themeIdx === 2 ? '#8EAED0' : themeIdx === 1 ? '#D6C4CA' : '#B8DAF0',
          fogHex: themeIdx === 2 ? '#8AA9CB' : themeIdx === 1 ? '#D0BFC5' : '#B0D2E8',
          fogDensity: 0.0072,
          meadowHex: '#CBE4F6',
          hemiSky: '#C7EAFF',
          hemiGround: '#5F84A4',
          keyHex: themeIdx === 1 ? '#FFE4C8' : '#F3FAFF',
          keyInt: 2.3,
          rimHex: '#7DD3FC',
          rimInt: 0.68,
          exposure: 1.08,
        }
      : biome === 'frozen_lake'
        ? {
            ...baseTheme,
            skyHex: themeIdx === 1 ? '#D8C7BE' : '#BDDDF2',
            fogHex: themeIdx === 1 ? '#D2C0B8' : '#B6D5EC',
            fogDensity: 0.0072,
            meadowHex: '#CDE4F5',
            hemiSky: '#C7E7FF',
            keyHex: themeIdx === 1 ? '#FFE0B8' : '#EEF7FF',
            exposure: 1.07,
          }
        : biome === 'arctic_harbor'
          ? {
              ...baseTheme,
              skyHex: themeIdx === 0 ? '#AEBFD2' : '#9EB4CA',
              fogHex: themeIdx === 0 ? '#A9BACD' : '#9AB0C6',
              fogDensity: 0.0075,
              meadowHex: '#C7D3DE',
              hemiSky: '#AEC4DC',
              keyHex: '#FFE2C2',
              rimHex: '#8FBCE6',
              exposure: 1.04,
            }
          : biome === 'alpine_canyon'
            ? {
                ...baseTheme,
                skyHex: themeIdx === 2 ? '#B29EA8' : '#E0C0A6',
                fogHex: themeIdx === 2 ? '#AC99A2' : '#D8B79E',
                fogDensity: 0.0074,
                meadowHex: '#E4DCD4',
                hemiSky: '#F0D4BC',
                keyHex: '#FFD29E',
                rimHex: '#9EA8CC',
                exposure: 1.06,
              }
            : {
                ...baseTheme,
                fogDensity: Math.min(baseTheme.fogDensity, 0.0074),
              };

  // Orientation symmetry-breaker so consecutive levels rotate 90/180/270 deg and mirror axes
  const isInitialTitleTown = level === 1 && seedOffset === 0 && preset === 'auto';
  const rotQuarter = isInitialTitleTown ? 0 : (level - 1 + seedOffset) % 4;
  const flipX = isInitialTitleTown ? false : (level + seedOffset) % 2 === 1;
  const flipZ = isInitialTitleTown ? false : (Math.floor(level / 2) + seedOffset) % 2 === 1;

  const rawRoads: RoadRect[] = [];
  const rawPlazas: RoadCircle[] = [];
  let rawGarageApron: RoadRect = { cx: -16.5, cz: 7.5, w: 7.8, d: 8.4 };
  let rawGaragePad = { x: -16.5, z: 8.8, radius: 3.5 };
  let rawGaragePos = { x: -16.5, z: 14.4, w: 7.4, d: 5.0, h: 4.1, wallColor: '#6D4F37', roofColor: '#36454F' };
  let rawTruckSpawn = { x: -16.5, z: 0, heading: Math.PI / 2 };

  if (archetype === 'classic_plaza') {
    const northOff = 30.5 + Math.round((rng() - 0.5) * 4);
    const southOff = 29.5 + Math.round((rng() - 0.5) * 4);
    const westOff = 30.5 + Math.round((rng() - 0.5) * 4);
    const eastOff = 29.5 + Math.round((rng() - 0.5) * 4);
    const hubX = isInitialTitleTown ? 0 : Math.round((rng() - 0.5) * 8);
    const hubZ = isInitialTitleTown ? 0 : Math.round((rng() - 0.5) * 8);
    const plazaOuter = 13.8 + rng() * 1.8;
    const totalW = westOff + eastOff + 7.4;
    const midX = (eastOff - westOff) * 0.5;
    const totalD = northOff + southOff + 7.4;
    const midZ = (southOff - northOff) * 0.5;

    rawPlazas.push({ x: hubX, z: hubZ, outerR: plazaOuter, innerR: 4.9 });
    rawRoads.push(
      { cx: midX, cz: hubZ, w: totalW, d: 8.2, dashedAxis: 'x' },
      { cx: hubX, cz: midZ, w: 8.2, d: totalD, dashedAxis: 'z' },
      { cx: midX, cz: -northOff, w: totalW, d: 7.4, dashedAxis: 'x' },
      { cx: midX, cz: southOff, w: totalW, d: 7.4, dashedAxis: 'x' },
      { cx: -westOff, cz: midZ, w: 7.4, d: totalD, dashedAxis: 'z' },
      { cx: eastOff, cz: midZ, w: 7.4, d: totalD, dashedAxis: 'z' },
    );

    if (!isInitialTitleTown) {
      // Asymmetric district shortcut + cul-de-sac pocket road
      const sideX = hubX <= 0 ? (eastOff + hubX) * 0.52 : -(westOff - hubX) * 0.52;
      const sideZ = hubZ <= 0 ? (southOff + hubZ) * 0.52 : -(northOff - hubZ) * 0.52;
      rawRoads.push(
        { cx: sideX, cz: (hubZ + (hubZ <= 0 ? southOff : -northOff)) * 0.5, w: 7.0, d: Math.abs(southOff - hubZ) + 4, dashedAxis: 'z' },
        { cx: (hubX + (hubX <= 0 ? eastOff : -westOff)) * 0.5, cz: sideZ, w: Math.abs(eastOff - hubX) + 3, d: 6.8, dashedAxis: 'x' },
      );
    }

    const gx = hubX >= 0 ? -Math.max(17, westOff * 0.58) : Math.max(17, eastOff * 0.58);
    const dirToPad = hubZ <= 6 ? 1 : -1;
    rawGarageApron = { cx: gx, cz: hubZ + dirToPad * 7.5, w: 7.8, d: 8.4 };
    rawGaragePad = { x: gx, z: hubZ + dirToPad * 8.8, radius: 3.5 };
    rawGaragePos = { x: gx, z: hubZ + dirToPad * 14.3, w: 7.4, d: 5.0, h: 4.1, wallColor: '#6D4F37', roofColor: '#36454F' };
    rawTruckSpawn = { x: gx, z: hubZ, heading: gx < hubX ? Math.PI / 2 : -Math.PI / 2 };
  } else if (archetype === 'twin_courts') {
    const offAxis = (rng() - 0.5) * 5.0;
    const westX = 31.5;
    const eastX = 30.0;
    const northZ = 31.0;
    const southZ = 29.5;
    const spanW = westX + eastX + 7.4;
    const spanD = northZ + southZ + 7.4;

    rawPlazas.push(
      { x: -16.2, z: offAxis, outerR: 9.8, innerR: 3.4 },
      { x: 15.8, z: -offAxis * 0.7, outerR: 9.8, innerR: 3.4 },
    );
    rawRoads.push(
      { cx: -0.75, cz: offAxis, w: spanW, d: 7.8, dashedAxis: 'x' },
      { cx: -0.75, cz: -northZ, w: spanW, d: 7.4, dashedAxis: 'x' },
      { cx: -0.75, cz: southZ, w: spanW, d: 7.4, dashedAxis: 'x' },
      { cx: -westX, cz: -0.75, w: 7.4, d: spanD, dashedAxis: 'z' },
      { cx: eastX, cz: -0.75, w: 7.4, d: spanD, dashedAxis: 'z' },
      { cx: 0, cz: -0.75, w: 7.6, d: spanD, dashedAxis: 'z' },
      // Asymmetric upper-right loop bypass & lower-left market lane
      { cx: 15.8, cz: (-northZ - offAxis * 0.7) * 0.5, w: 7.0, d: northZ + offAxis * 0.7 + 4, dashedAxis: 'z' },
      { cx: -16.2, cz: (southZ + offAxis) * 0.5, w: 7.0, d: southZ - offAxis + 4, dashedAxis: 'z' },
    );
    rawGarageApron = { cx: -15.8, cz: -northZ + 6.4, w: 7.6, d: 6.6 };
    rawGaragePad = { x: -15.8, z: -northZ + 5.2, radius: 3.5 };
    rawGaragePos = { x: -15.8, z: -northZ + 9.8, w: 7.2, d: 4.4, h: 4.0, wallColor: '#6D4F37', roofColor: '#36454F' };
    rawTruckSpawn = { x: -15.8, z: -northZ, heading: Math.PI / 2 };
  } else if (archetype === 'alpine_cross') {
    const shiftX = (rng() > 0.5 ? 1 : -1) * (8.0 + rng() * 3.0);
    const shiftZ = (rng() > 0.5 ? 1 : -1) * (6.5 + rng() * 3.0);
    const ring = 31.0;

    rawPlazas.push({ x: shiftX, z: shiftZ, outerR: 11.4, innerR: 4.0 });
    rawRoads.push(
      { cx: 0, cz: shiftZ, w: ring * 2 + 7.6, d: 8.4, dashedAxis: 'x' },
      { cx: shiftX, cz: 0, w: 8.4, d: ring * 2 + 7.6, dashedAxis: 'z' },
      { cx: 0, cz: -ring, w: ring * 2 + 7.4, d: 7.4, dashedAxis: 'x' },
      { cx: 0, cz: ring, w: ring * 2 + 7.4, d: 7.4, dashedAxis: 'x' },
      { cx: -ring, cz: 0, w: 7.4, d: ring * 2 + 7.4, dashedAxis: 'z' },
      { cx: ring, cz: 0, w: 7.4, d: ring * 2 + 7.4, dashedAxis: 'z' },
      // Two asymmetric quadrant connector streets & overlook pocket
      { cx: -shiftX * 1.45, cz: -shiftZ * 1.35, w: 28, d: 6.8, dashedAxis: 'x' },
      { cx: -shiftX * 1.45, cz: (-shiftZ * 1.35 + (shiftZ > 0 ? -ring : ring)) * 0.5, w: 6.8, d: Math.abs(ring - Math.abs(shiftZ * 1.35)) + 4, dashedAxis: 'z' },
    );
    const gx = shiftX > 0 ? -18.5 : 18.5;
    const roadZ = shiftZ > 0 ? -ring : ring;
    const inward = shiftZ > 0 ? 1 : -1;
    rawGarageApron = { cx: gx, cz: roadZ + inward * 6.4, w: 7.6, d: 6.6 };
    rawGaragePad = { x: gx, z: roadZ + inward * 5.2, radius: 3.5 };
    rawGaragePos = { x: gx, z: roadZ + inward * 9.8, w: 7.2, d: 4.4, h: 4.0, wallColor: '#6D4F37', roofColor: '#36454F' };
    rawTruckSpawn = { x: gx, z: roadZ, heading: gx < 0 ? Math.PI / 2 : -Math.PI / 2 };
  } else if (archetype === 'switchback_pass') {
    const summitZ = -2.0;
    const ringX = 31.0;
    const ringZ = 31.0;

    rawPlazas.push({ x: 0, z: summitZ, outerR: 10.6, innerR: 3.8 });
    rawRoads.push(
      // Lower hairpin terrace
      { cx: 0, cz: ringZ, w: 69, d: 7.8, dashedAxis: 'x' },
      // Mid-lower asymmetric spur
      { cx: -15.5, cz: 15.0, w: 38, d: 7.0, dashedAxis: 'x' },
      // East hairpin switchback leg
      { cx: ringX, cz: 14.5, w: 7.8, d: 40, dashedAxis: 'z' },
      // Central summit traverse
      { cx: 0, cz: summitZ, w: 69, d: 8.0, dashedAxis: 'x' },
      // Mid-upper asymmetric spur
      { cx: 15.5, cz: -16.5, w: 38, d: 7.0, dashedAxis: 'x' },
      // West upper hairpin rise
      { cx: -ringX, cz: -16.5, w: 7.8, d: 37, dashedAxis: 'z' },
      // Upper summit ridge road
      { cx: 0, cz: -ringZ, w: 69, d: 7.8, dashedAxis: 'x' },
      // Central spine & outer descending slopes
      { cx: 0, cz: 0, w: 7.4, d: 69, dashedAxis: 'z' },
      { cx: ringX, cz: -16.5, w: 7.0, d: 37, dashedAxis: 'z' },
      { cx: -ringX, cz: 14.5, w: 7.0, d: 40, dashedAxis: 'z' },
    );
    rawGarageApron = { cx: 17.5, cz: 24.4, w: 7.6, d: 6.6 };
    rawGaragePad = { x: 17.5, z: 25.4, radius: 3.5 };
    rawGaragePos = { x: 17.5, z: 20.6, w: 7.2, d: 4.4, h: 4.0, wallColor: '#566A7C', roofColor: '#2B3A47' };
    rawTruckSpawn = { x: 17.5, z: ringZ, heading: -Math.PI / 2 };
  } else {
    // grand_loop: Wide 96m outer racetrack boulevard + grand central plaza + asymmetric inner loops
    const ring = 30.5;
    rawPlazas.push({ x: 0, z: 0, outerR: 16.4, innerR: 5.8 });
    rawRoads.push(
      { cx: 0, cz: -ring, w: 69, d: 8.6, dashedAxis: 'x' },
      { cx: 0, cz: ring, w: 69, d: 8.6, dashedAxis: 'x' },
      { cx: -ring, cz: 0, w: 8.6, d: 69, dashedAxis: 'z' },
      { cx: ring, cz: 0, w: 8.6, d: 69, dashedAxis: 'z' },
      { cx: 0, cz: 0, w: 69, d: 7.4, dashedAxis: 'x' },
      { cx: 0, cz: 0, w: 7.4, d: 69, dashedAxis: 'z' },
      // Two asymmetric quadrant inner avenues so districts vary noticeably
      { cx: -15.2, cz: -17.0, w: 32, d: 6.8, dashedAxis: 'x' },
      { cx: 17.0, cz: 15.2, w: 6.8, d: 32, dashedAxis: 'z' },
    );
    rawGarageApron = { cx: 16.5, cz: -ring + 6.8, w: 7.6, d: 6.4 };
    rawGaragePad = { x: 16.5, z: -ring + 5.8, radius: 3.5 };
    rawGaragePos = { x: 16.5, z: -ring + 10.4, w: 7.0, d: 4.2, h: 3.9, wallColor: '#6D4F37', roofColor: '#36454F' };
    rawTruckSpawn = { x: 16.5, z: -ring, heading: -Math.PI / 2 };
  }

  // Apply quadrant rotation & axis mirroring uniformly across roads, plazas, garage, and spawn
  const roads: RoadRect[] = rawRoads.map((r) => transformRect(r, rotQuarter, flipX, flipZ));
  const plazas: RoadCircle[] = rawPlazas.map((p) => {
    const pt = transformPoint(p.x, p.z, rotQuarter, flipX, flipZ);
    return { x: pt.x, z: pt.z, outerR: p.outerR, innerR: p.innerR };
  });
  const garageApron: RoadRect = transformRect(rawGarageApron, rotQuarter, flipX, flipZ);
  const gpPt = transformPoint(rawGaragePad.x, rawGaragePad.z, rotQuarter, flipX, flipZ);
  const garagePad = { x: gpPt.x, z: gpPt.z, radius: rawGaragePad.radius };

  const gbPt = transformPoint(rawGaragePos.x, rawGaragePos.z, rotQuarter, flipX, flipZ);
  const swapGarageAxes = (((rotQuarter % 2) + 2) % 2) === 1;
  // Garage local opening faces -Z; orient it cleanly toward garagePad
  const garageRotY = Math.atan2(-(garagePad.x - gbPt.x), -(garagePad.z - gbPt.z));
  const garageBuilding: BuildingDef = {
    x: gbPt.x,
    z: gbPt.z,
    w: rawGaragePos.w,
    d: rawGaragePos.d,
    h: rawGaragePos.h,
    rotY: garageRotY,
    kind: 'garage',
    wallColor: rawGaragePos.wallColor,
    roofColor: rawGaragePos.roofColor,
  };
  void swapGarageAxes;

  const spPt = transformPoint(rawTruckSpawn.x, rawTruckSpawn.z, rotQuarter, flipX, flipZ);
  const spDir = transformPoint(
    Math.sin(rawTruckSpawn.heading),
    Math.cos(rawTruckSpawn.heading),
    rotQuarter,
    flipX,
    flipZ,
  );
  const truckSpawn = {
    x: spPt.x,
    z: spPt.z,
    heading: Math.atan2(spDir.x, spDir.z),
  };

  // Place biome landmark (Clocktower / Lighthouse / Windmill) on primary plaza island + Garage
  const buildings: BuildingDef[] = [];
  if (plazas.length > 0) {
    const p0 = plazas[0];
    const landmarkKind: BuildingDef['kind'] =
      biome === 'frozen_lake'
        ? 'lighthouse'
        : biome === 'arctic_harbor'
          ? 'windmill'
          : 'clocktower';
    buildings.push({
      x: p0.x,
      z: p0.z,
      w: p0.innerR >= 3.8 ? 3.5 : 2.9,
      d: p0.innerR >= 3.8 ? 3.5 : 2.9,
      h: landmarkKind === 'lighthouse' ? 12.6 : landmarkKind === 'windmill' ? 11.0 : 11.6,
      rotY: 0,
      kind: landmarkKind,
      wallColor:
        landmarkKind === 'lighthouse'
          ? '#F0ECE2'
          : landmarkKind === 'windmill'
            ? '#9A6D47'
            : '#7D6A57',
      roofColor:
        landmarkKind === 'lighthouse'
          ? '#C0392B'
          : landmarkKind === 'windmill'
            ? '#334857'
            : '#2D5A52',
    });
  }
  buildings.push(garageBuilding);

  // Place signature buildings (bakery, lodge, post) + chalets in valid snow slots across 96m basin
  const candidateSpots: { x: number; z: number; rotY: number; w: number; d: number }[] = [];

  // Inner & mid block candidates
  const innerCoords = [-22.5, -15.5, 15.5, 22.5];
  for (const ix of innerCoords) {
    for (const iz of innerCoords) {
      candidateSpots.push({
        x: ix + (rng() - 0.5) * 2.2,
        z: iz + (rng() - 0.5) * 2.2,
        rotY: iz < 0 ? 0 : Math.PI,
        w: 5.5 + rng() * 1.3,
        d: 4.5 + rng() * 0.7,
      });
    }
  }

  // Mid-crossings & boulevard pockets
  for (const mid of [-21, -9, 9, 21]) {
    candidateSpots.push(
      { x: mid, z: -22.5, rotY: 0, w: 5.4, d: 4.4 },
      { x: mid, z: 22.5, rotY: Math.PI, w: 5.4, d: 4.4 },
      { x: -22.5, z: mid, rotY: Math.PI / 2, w: 5.4, d: 4.4 },
      { x: 22.5, z: mid, rotY: -Math.PI / 2, w: 5.4, d: 4.4 },
    );
  }

  // Outer perimeter chalet ring cleanly outside outer avenues (±31..35) inside [-48, 48]
  for (const ox of [-23, -12, 12, 23]) {
    candidateSpots.push(
      { x: ox + (rng() - 0.5) * 1.8, z: -40.5, rotY: 0, w: 5.6 + rng() * 0.7, d: 4.6 },
      { x: ox + (rng() - 0.5) * 1.8, z: 40.5, rotY: Math.PI, w: 5.6 + rng() * 0.7, d: 4.6 },
    );
  }
  for (const oz of [-22, -11, 11, 22]) {
    candidateSpots.push(
      { x: -40.5, z: oz + (rng() - 0.5) * 1.8, rotY: Math.PI / 2, w: 5.5 + rng() * 0.6, d: 4.5 },
      { x: 40.5, z: oz + (rng() - 0.5) * 1.8, rotY: -Math.PI / 2, w: 5.5 + rng() * 0.6, d: 4.5 },
    );
  }

  // Corner scenic spots
  for (const [cx, cz] of [[-40, -39.5], [40, -39.5], [-40, 39.5], [40, 39.5]]) {
    candidateSpots.push({
      x: cx,
      z: cz,
      rotY: cz < 0 ? 0 : Math.PI,
      w: 5.4,
      d: 4.5,
    });
  }

  // Shuffle candidate spots deterministically
  for (let i = candidateSpots.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = candidateSpots[i];
    candidateSpots[i] = candidateSpots[j];
    candidateSpots[j] = tmp;
  }

  const specialKinds: BuildingDef['kind'][] = ['bakery', 'lodge', 'post'];
  let specialIdx = 0;

  for (const spot of candidateSpots) {
    if (buildings.length >= 20) break;
    const isSide = Math.abs(Math.sin(spot.rotY)) > 0.7;
    const hw = (isSide ? spot.d : spot.w) * 0.5;
    const hd = (isSide ? spot.w : spot.d) * 0.5;
    if (overlapsAnyBuilding(spot.x, spot.z, hw, hd, buildings, 1.8)) continue;
    if (!rectClearOfRoads(spot.x, spot.z, hw, hd, 1.1, roads, plazas, garageApron)) continue;

    const kind: BuildingDef['kind'] =
      specialIdx < specialKinds.length ? specialKinds[specialIdx++] : 'chalet';

    buildings.push({
      x: spot.x,
      z: spot.z,
      w: spot.w,
      d: spot.d,
      h: kind === 'lodge' ? 4.9 + rng() * 0.5 : 3.9 + rng() * 0.6,
      rotY: spot.rotY,
      kind,
      wallColor: pick(WALL_PALETTES, rng),
      roofColor: pick(ROOF_PALETTES, rng),
      awning: kind === 'chalet' ? undefined : rng() > 0.5 ? 'red' : 'green',
    });
  }

  // Collision obstacles derived strictly from generated geometry
  const boxObstacles: BoxObstacle[] = buildings
    .filter((b) => b.kind !== 'clocktower' && b.kind !== 'lighthouse' && b.kind !== 'windmill')
    .map((b) => {
      const isSide = Math.abs(Math.sin(b.rotY)) > 0.7;
      return {
        x: b.x,
        z: b.z,
        halfW: (isSide ? b.d : b.w) * 0.5 + 0.35,
        halfD: (isSide ? b.w : b.d) * 0.5 + 0.35,
        label: b.kind,
      };
    });

  const circleObstacles: CircleObstacle[] = plazas.map((p) => ({
    x: p.x,
    z: p.z,
    radius: p.innerR + 0.08,
  }));

  // Street lamps along plaza islands and sampled safe road borders across rotated/asymmetric streets
  const lamps: LampDef[] = [];
  for (const p of plazas) {
    const r = Math.max(2.1, p.innerR - 0.65);
    const n = p.innerR >= 3.8 ? 4 : 2;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.PI * 0.25;
      lamps.push({
        x: p.x + Math.cos(a) * r,
        z: p.z + Math.sin(a) * r,
        rotY: -a + Math.PI * 0.5,
      });
    }
  }
  let lampTries = 0;
  while (lamps.length < 22 && lampTries < 360) {
    lampTries++;
    const lx = (rng() - 0.5) * 76;
    const lz = (rng() - 0.5) * 76;
    if (computeSurface(lx, lz, roads, plazas, garageApron) !== 'snow') continue;
    if (overlapsAnyBuilding(lx, lz, 0.8, 0.8, buildings, 1.0)) continue;
    if (lamps.some((ex) => Math.hypot(ex.x - lx, ex.z - lz) < 8.5)) continue;
    let rotY = 0;
    let nearRoad = false;
    if (computeSurface(lx, lz + 2.0, roads, plazas, garageApron) !== 'snow') {
      rotY = 0;
      nearRoad = true;
    } else if (computeSurface(lx, lz - 2.0, roads, plazas, garageApron) !== 'snow') {
      rotY = Math.PI;
      nearRoad = true;
    } else if (computeSurface(lx + 2.0, lz, roads, plazas, garageApron) !== 'snow') {
      rotY = Math.PI * 0.5;
      nearRoad = true;
    } else if (computeSurface(lx - 2.0, lz, roads, plazas, garageApron) !== 'snow') {
      rotY = -Math.PI * 0.5;
      nearRoad = true;
    }
    if (!nearRoad) continue;
    lamps.push({ x: lx, z: lz, rotY });
  }

  // Playful snowmen on safe snow pockets near roads across 96m town
  const snowmen: SnowmanDef[] = [];
  if (plazas.length > 0 && plazas[0].innerR >= 3.6) {
    snowmen.push({ x: plazas[0].x, z: plazas[0].z + plazas[0].innerR - 1.15, rotY: 0.1 });
  }
  let smAttempts = 0;
  while (snowmen.length < 12 && smAttempts < 380) {
    smAttempts++;
    const sx = (rng() - 0.5) * 76;
    const sz = (rng() - 0.5) * 76;
    if (computeSurface(sx, sz, roads, plazas, garageApron) !== 'snow') continue;
    if (overlapsAnyBuilding(sx, sz, 1.0, 1.0, buildings, 1.0)) continue;
    if (snowmen.some((s) => Math.hypot(s.x - sx, s.z - sz) < 8.0)) continue;
    if (plazas.some((p) => Math.hypot(p.x - sx, p.z - sz) < p.innerR + 0.2)) continue;
    const nearRoad =
      computeSurface(sx + 2.3, sz, roads, plazas, garageApron) !== 'snow' ||
      computeSurface(sx - 2.3, sz, roads, plazas, garageApron) !== 'snow' ||
      computeSurface(sx, sz + 2.3, roads, plazas, garageApron) !== 'snow' ||
      computeSurface(sx, sz - 2.3, roads, plazas, garageApron) !== 'snow';
    if (!nearRoad) continue;
    snowmen.push({ x: sx, z: sz, rotY: rng() * Math.PI * 2 });
  }

  // Festive village bonfires near road shoulders for cozy warmth boosts
  const bonfires: BonfireDef[] = [];
  if (plazas.length > 0 && plazas[0].innerR >= 3.6) {
    bonfires.push({ x: plazas[0].x + plazas[0].innerR - 1.25, z: plazas[0].z });
  }
  let bfTries = 0;
  while (bonfires.length < 5 && bfTries < 320) {
    bfTries++;
    const bx = (rng() - 0.5) * 72;
    const bz = (rng() - 0.5) * 72;
    if (computeSurface(bx, bz, roads, plazas, garageApron) !== 'snow') continue;
    if (overlapsAnyBuilding(bx, bz, 1.4, 1.4, buildings, 1.3)) continue;
    if (snowmen.some((s) => Math.hypot(s.x - bx, s.z - bz) < 4.5)) continue;
    if (bonfires.some((b) => Math.hypot(b.x - bx, b.z - bz) < 16.0)) continue;
    if (plazas.some((p) => Math.hypot(p.x - bx, p.z - bz) < p.innerR + 0.6)) continue;
    const nearRoad =
      computeSurface(bx + 2.8, bz, roads, plazas, garageApron) !== 'snow' ||
      computeSurface(bx - 2.8, bz, roads, plazas, garageApron) !== 'snow' ||
      computeSurface(bx, bz + 2.8, roads, plazas, garageApron) !== 'snow' ||
      computeSurface(bx, bz - 2.8, roads, plazas, garageApron) !== 'snow';
    if (!nearRoad) continue;
    bonfires.push({ x: bx, z: bz });
  }

  const festivalTreePos =
    plazas.length > 0 && plazas[0].innerR >= 3.5
      ? { x: plazas[0].x - plazas[0].innerR + 1.25, z: plazas[0].z }
      : null;

  // Split-rail fences on outer snow border stretches
  const fences: FenceSegment[] = [];
  const fenceTry: FenceSegment[] = [
    { x1: -24, z1: -37.5, x2: -11, z2: -37.5 },
    { x1: 11, z1: -37.5, x2: 24, z2: -37.5 },
    { x1: -24, z1: 37.5, x2: -11, z2: 37.5 },
    { x1: 11, z1: 37.5, x2: 24, z2: 37.5 },
    { x1: -37.5, z1: -24, x2: -37.5, z2: -11 },
    { x1: 37.5, z1: 11, x2: 37.5, z2: 24 },
  ];
  for (const rawF of fenceTry) {
    const p1 = transformPoint(rawF.x1, rawF.z1, rotQuarter, flipX, flipZ);
    const p2 = transformPoint(rawF.x2, rawF.z2, rotQuarter, flipX, flipZ);
    const f: FenceSegment = { x1: p1.x, z1: p1.z, x2: p2.x, z2: p2.z };
    const mx = (f.x1 + f.x2) * 0.5;
    const mz = (f.z1 + f.z2) * 0.5;
    if (
      computeSurface(f.x1, f.z1, roads, plazas, garageApron) === 'snow' &&
      computeSurface(mx, mz, roads, plazas, garageApron) === 'snow' &&
      computeSurface(f.x2, f.z2, roads, plazas, garageApron) === 'snow' &&
      !overlapsAnyBuilding(mx, mz, Math.abs(f.x2 - f.x1) * 0.5 + 0.6, Math.abs(f.z2 - f.z1) * 0.5 + 0.6, buildings, 0.5)
    ) {
      fences.push(f);
    }
  }

  // Trees: decorative village pines + expanded biome-tuned alpine forest ring framing 96m basin
  const trees: TreeDef[] = [];
  const innerTreeTarget =
    biome === 'alpine_village'
      ? 34
      : biome === 'glacier_summit'
        ? 14
        : biome === 'alpine_canyon'
          ? 15
          : biome === 'frozen_lake'
            ? 16
            : 14;
  let vAttempts = 0;
  while (trees.length < innerTreeTarget && vAttempts < 380) {
    vAttempts++;
    const tx = (rng() - 0.5) * 76;
    const tz = (rng() - 0.5) * 76;
    if (plazas.some((p) => Math.hypot(p.x - tx, p.z - tz) < p.outerR + 1.5)) continue;
    if (!rectClearOfRoads(tx, tz, 1.0, 1.0, 1.1, roads, plazas, garageApron)) continue;
    if (overlapsAnyBuilding(tx, tz, 1.2, 1.2, buildings, 1.5)) continue;
    if (trees.some((t) => Math.hypot(t.x - tx, t.z - tz) < 4.2)) continue;
    trees.push({
      x: tx,
      z: tz,
      scale: 0.74 + rng() * 0.38,
      tint: (rng() - 0.5) * 0.16,
      rotY: rng() * Math.PI * 2,
    });
  }

  // Center island accent pines
  if (plazas.length > 0 && plazas[0].innerR >= 4.0) {
    trees.push(
      { x: plazas[0].x, z: plazas[0].z - 3.1, scale: 0.6, tint: 0.04, rotY: rng() * Math.PI * 2 },
      { x: plazas[0].x - 2.6, z: plazas[0].z + 2.2, scale: 0.5, tint: -0.04, rotY: rng() * Math.PI * 2 },
      { x: plazas[0].x + 2.6, z: plazas[0].z + 2.1, scale: 0.54, tint: 0.02, rotY: rng() * Math.PI * 2 },
    );
  }
  if (plazas.length > 1) {
    trees.push({
      x: plazas[1].x,
      z: plazas[1].z,
      scale: 0.92,
      tint: 0.06,
      rotY: rng() * Math.PI * 2,
    });
  }

  // Dense outer pine forest framing the 96m x 96m basin
  const totalTreeTarget =
    biome === 'alpine_village'
      ? 245
      : biome === 'alpine_canyon'
        ? 148
        : biome === 'frozen_lake'
          ? 138
          : biome === 'glacier_summit'
            ? 132
            : 122;
  let fAttempts = 0;
  while (trees.length < totalTreeTarget && fAttempts < 2000) {
    fAttempts++;
    const angle = rng() * Math.PI * 2;
    const dist = TOWN_HALF_SIZE + 2.0 + Math.pow(rng(), 0.72) * 42;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    if (biome === 'frozen_lake' && z > 30 && Math.abs(x) < 48) continue;
    if (biome === 'arctic_harbor' && z > 32) continue;
    if (buildings.some((b) => Math.hypot(x - b.x, z - b.z) < 6.8)) continue;
    if (trees.some((t) => Math.hypot(x - t.x, z - t.z) < 4.0)) continue;
    trees.push({
      x,
      z,
      scale: 0.8 + rng() * 0.7,
      tint: (rng() - 0.5) * 0.16,
      rotY: rng() * Math.PI * 2,
    });
  }

  // Sample Golden Bell spots strictly on plowable roads/plazas across 96m town
  const bellSpots: BellSpot[] = [];
  for (const p of plazas) {
    const r = (p.innerR + p.outerR) * 0.52;
    const count = plazas.length > 1 ? 5 : 8;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + 0.25;
      const bx = p.x + Math.cos(a) * r;
      const bz = p.z + Math.sin(a) * r;
      if (Math.hypot(bx - truckSpawn.x, bz - truckSpawn.z) > 4.5) {
        bellSpots.push({ x: bx, z: bz });
      }
    }
  }
  let bellTries = 0;
  while (bellSpots.length < 24 && bellTries < 560) {
    bellTries++;
    const bx = (rng() - 0.5) * 74;
    const bz = (rng() - 0.5) * 74;
    const surf = computeSurface(bx, bz, roads, plazas, garageApron);
    if (surf !== 'asphalt' && surf !== 'cobble') continue;
    if (Math.hypot(bx - truckSpawn.x, bz - truckSpawn.z) < 5.5) continue;
    if (bellSpots.some((s) => Math.hypot(s.x - bx, s.z - bz) < 9.5)) continue;
    bellSpots.push({ x: bx, z: bz });
  }

  // Biome-specific 3D landscape props placed cleanly outside roads/buildings for 96m basin
  const landscapeProps: LandscapeProp[] = [];
  if (biome === 'frozen_lake') {
    landscapeProps.push(
      { kind: 'ice_sheet', x: 0, z: 62, w: 96, d: 34, rotY: 0.03, scale: 1 },
      { kind: 'ice_sheet', x: -63, z: 16, w: 28, d: 64, rotY: -0.05, scale: 1 },
      { kind: 'ice_sheet', x: 64, z: -10, w: 28, d: 66, rotY: 0.04, scale: 1 },
    );
    const spireAngles = [-2.7, -2.2, -0.7, -0.25, 0.35, 0.85, 1.35, 1.8, 2.25, 2.75];
    spireAngles.forEach((a, i) => {
      const dist = TOWN_HALF_SIZE + 4.5 + (i % 3) * 9.0;
      landscapeProps.push({
        kind: 'glacier_spire',
        x: Math.cos(a) * dist,
        z: Math.sin(a) * dist,
        h: 5.5 + rng() * 7.5,
        rotY: rng() * Math.PI * 2,
        scale: 0.95 + rng() * 0.9,
      });
    });
  } else if (biome === 'arctic_harbor') {
    landscapeProps.push(
      { kind: 'ice_sheet', x: 0, z: 64, w: 132, d: 42, rotY: 0, scale: 1, color: '#3F6E8F' },
      { kind: 'harbor_pier', x: -22, z: 50, w: 6.0, d: 20, rotY: 0, scale: 1 },
      { kind: 'harbor_pier', x: 0, z: 51, w: 7.6, d: 22, rotY: 0, scale: 1 },
      { kind: 'harbor_pier', x: 22, z: 50, w: 6.0, d: 20, rotY: 0, scale: 1 },
    );
    const crateColors = ['#C04A32', '#2E6A8F', '#D98A2B', '#2B6E4E'];
    const crateSpots = [
      [-21.2, 46], [-22.6, 47.4], [-21.8, 54],
      [-1.4, 47], [1.2, 48.5], [0.4, 56],
      [21.4, 46.5], [22.9, 48.2], [22.0, 54.5],
      [-40, 41], [40, 41], [-40, -41], [40, -41],
    ];
    crateSpots.forEach(([cx, cz], i) => {
      landscapeProps.push({
        kind: 'cargo_crate',
        x: cx,
        z: cz,
        rotY: (rng() - 0.5) * 0.4,
        scale: 0.95 + (i % 3) * 0.14,
        color: crateColors[i % crateColors.length],
      });
    });
    for (const bx of [-24.4, -19.6, -3.2, 3.2, 19.6, 24.4]) {
      landscapeProps.push({ kind: 'harbor_bollard', x: bx, z: 44.5, rotY: 0, scale: 1 });
      landscapeProps.push({ kind: 'harbor_bollard', x: bx, z: 58.5, rotY: 0, scale: 1 });
    }
  } else if (biome === 'alpine_canyon') {
    const cliffAngles = [0.22, 0.72, 1.22, 1.72, 2.22, 2.72, -0.28, -0.78, -1.28, -1.78, -2.28, -2.78];
    cliffAngles.forEach((a, i) => {
      const dist = TOWN_HALF_SIZE + 5.0 + (i % 2) * 7.0;
      landscapeProps.push({
        kind: 'canyon_cliff',
        x: Math.cos(a) * dist,
        z: Math.sin(a) * dist,
        h: 9.0 + rng() * 11.0,
        rotY: a + Math.PI * 0.5 + (rng() - 0.5) * 0.35,
        scale: 1.15 + rng() * 0.75,
      });
    });
    let bTries = 0;
    let bCount = 0;
    while (bCount < 16 && bTries < 260) {
      bTries++;
      const bx = (rng() - 0.5) * 78;
      const bz = (rng() - 0.5) * 78;
      if (Math.hypot(bx, bz) < 20) continue;
      if (computeSurface(bx, bz, roads, plazas, garageApron) !== 'snow') continue;
      if (overlapsAnyBuilding(bx, bz, 1.4, 1.4, buildings, 1.4)) continue;
      landscapeProps.push({
        kind: 'canyon_boulder',
        x: bx,
        z: bz,
        rotY: rng() * Math.PI * 2,
        scale: 0.75 + rng() * 0.7,
      });
      bCount++;
    }
  } else if (biome === 'glacier_summit') {
    landscapeProps.push(
      { kind: 'ice_sheet', x: 0, z: -62, w: 102, d: 30, rotY: 0.02, scale: 1 },
      { kind: 'ice_sheet', x: -64, z: -16, w: 28, d: 62, rotY: -0.04, scale: 1 },
      { kind: 'ice_sheet', x: 64, z: 14, w: 28, d: 62, rotY: 0.04, scale: 1 },
    );
    const summitAngles = [0.15, 0.58, 1.05, 1.5, 1.98, 2.45, 2.9, -0.3, -0.78, -1.25, -1.72, -2.18, -2.65];
    summitAngles.forEach((a, i) => {
      const dist = TOWN_HALF_SIZE + 5.0 + (i % 3) * 7.2;
      landscapeProps.push({
        kind: i % 3 === 0 ? 'canyon_cliff' : 'glacier_spire',
        x: Math.cos(a) * dist,
        z: Math.sin(a) * dist,
        h: 8.5 + rng() * 10.5,
        rotY: a + Math.PI * 0.5 + (rng() - 0.5) * 0.3,
        scale: 1.05 + rng() * 0.85,
      });
    });
    let gTries = 0;
    let gCount = 0;
    while (gCount < 14 && gTries < 260) {
      gTries++;
      const gx = (rng() - 0.5) * 76;
      const gz = (rng() - 0.5) * 76;
      if (computeSurface(gx, gz, roads, plazas, garageApron) !== 'snow') continue;
      if (overlapsAnyBuilding(gx, gz, 1.4, 1.4, buildings, 1.4)) continue;
      if (plazas.some((p) => Math.hypot(p.x - gx, p.z - gz) < p.innerR + 0.5)) continue;
      landscapeProps.push({
        kind: gCount % 2 === 0 ? 'canyon_boulder' : 'glacier_spire',
        x: gx,
        z: gz,
        h: gCount % 2 === 0 ? undefined : 3.0 + rng() * 2.2,
        rotY: rng() * Math.PI * 2,
        scale: 0.7 + rng() * 0.38,
      });
      gCount++;
    }
  } else {
    let pTries = 0;
    let pCount = 0;
    while (pCount < 14 && pTries < 260) {
      pTries++;
      const px = (rng() - 0.5) * 72;
      const pz = (rng() - 0.5) * 72;
      if (computeSurface(px, pz, roads, plazas, garageApron) !== 'snow') continue;
      if (overlapsAnyBuilding(px, pz, 1.1, 1.1, buildings, 1.1)) continue;
      if (plazas.some((p) => Math.hypot(p.x - px, p.z - pz) < p.innerR + 0.5)) continue;
      landscapeProps.push({
        kind: pCount % 2 === 0 ? 'firewood_rack' : 'log_bench',
        x: px,
        z: pz,
        rotY: rng() * Math.PI * 2,
        scale: 0.94 + rng() * 0.22,
      });
      pCount++;
    }
  }

  const getRoadSurfaceAt = (x: number, z: number) =>
    computeSurface(x, z, roads, plazas, garageApron);

  return {
    seed,
    level,
    biome,
    biomeLabel: BIOME_LABELS[biome],
    archetype,
    archetypeLabel: ARCHETYPE_LABELS[archetype],
    theme,
    roads,
    plazas,
    garageApron,
    garagePad,
    truckSpawn,
    buildings,
    boxObstacles,
    circleObstacles,
    lamps,
    snowmen,
    bonfires,
    festivalTreePos,
    fences,
    trees,
    bellSpots,
    landscapeProps,
    getRoadSurfaceAt,
  };
}

/**
 * Generates deep snow drift obstacles strictly on plowable road surfaces of the given TownMap.
 */
export function generateDriftSpots(
  count: number,
  seed: number,
  map?: TownMap,
): { x: number; z: number; radius: number }[] {
  const rng = mulberry32(seed * 997 + 131);
  if (!map) return [];

  const result: { x: number; z: number; radius: number }[] = [];
  let tries = 0;
  while (result.length < count && tries < 800) {
    tries++;
    const x = (rng() - 0.5) * 74;
    const z = (rng() - 0.5) * 74;
    const surf = map.getRoadSurfaceAt(x, z);
    if (surf !== 'asphalt' && surf !== 'cobble') continue;
    if (Math.hypot(x - map.truckSpawn.x, z - map.truckSpawn.z) < 6.0) continue;
    if (Math.hypot(x - map.garagePad.x, z - map.garagePad.z) < 5.0) continue;
    if (result.some((d) => Math.hypot(d.x - x, d.z - z) < 6.5)) continue;
    result.push({
      x,
      z,
      radius: 1.55 + rng() * 0.45,
    });
  }
  return result;
}

export interface RoadObstacleSpot {
  x: number;
  z: number;
  rotY: number;
  kind: 'fallen_tree' | 'stalled_car';
  color?: string;
}

const STALLED_CAR_COLORS = ['#B94E3E', '#4F6D85', '#C28A38', '#4F7A65', '#765D8A'];

/**
 * Generates fallen trees and stalled cars along plowable asphalt streets away from spawn, garage, and plazas.
 */
export function generateRoadObstacleSpots(
  count: number,
  seed: number,
  map?: TownMap,
): RoadObstacleSpot[] {
  const rng = mulberry32(seed * 1741 + 523);
  if (!map || count <= 0) return [];

  const result: RoadObstacleSpot[] = [];
  let tries = 0;
  while (result.length < count && tries < 950) {
    tries++;
    const x = (rng() - 0.5) * 74;
    const z = (rng() - 0.5) * 74;
    if (map.getRoadSurfaceAt(x, z) !== 'asphalt') continue;
    if (Math.hypot(x - map.truckSpawn.x, z - map.truckSpawn.z) < 9.5) continue;
    if (Math.hypot(x - map.garagePad.x, z - map.garagePad.z) < 8.0) continue;
    if (map.plazas.some((p) => Math.hypot(x - p.x, z - p.z) < p.outerR + 3.4)) continue;
    if (result.some((o) => Math.hypot(o.x - x, o.z - z) < 12.0)) continue;

    // Align obstacle across/along the matching asphalt road axis
    const road = map.roads.find(
      (r) => Math.abs(x - r.cx) <= r.w * 0.45 && Math.abs(z - r.cz) <= r.d * 0.45,
    );
    const kind: RoadObstacleSpot['kind'] = result.length % 2 === 0 ? 'fallen_tree' : 'stalled_car';
    const alongX = road?.dashedAxis === 'x';
    const rotY =
      kind === 'fallen_tree'
        ? (alongX ? 0 : Math.PI * 0.5) + (rng() - 0.5) * 0.45
        : (alongX ? Math.PI * 0.5 : 0) + (rng() - 0.5) * 0.55;

    result.push({
      x,
      z,
      rotY,
      kind,
      color: kind === 'stalled_car' ? pick(STALLED_CAR_COLORS, rng) : undefined,
    });
  }
  return result;
}
