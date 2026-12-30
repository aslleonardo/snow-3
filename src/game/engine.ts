import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PlowAudio } from './audio';
import {
  AuroraRig,
  BonfireActor,
  createAlpineBackdrop,
  createAuroraBorealis,
  createBiomeLandscapeMesh,
  createBonfireMesh,
  createBuildingMesh,
  createDeerMesh,
  createDeliveryCrateMesh,
  createDeliveryZoneMesh,
  createFallenTreeMesh,
  createFestivalTreeMesh,
  createFuelCanMesh,
  createGoldenBellMesh,
  createHotCocoaStandMesh,
  createIcePatchMesh,
  createNpcCarMesh,
  createObjectiveBeaconPillar,
  createPineInstancedMeshes,
  createPlayerCharacter,
  createPlayerHomeCorner,
  createRescueBeaconMesh,
  createSnowDriftMesh,
  createSnowmen,
  createSnowplowTruck,
  createSplitRailFences,
  createStalledObstacleCarMesh,
  createStreetLamps,
  createTowTargetMesh,
  createVillagerActor,
  createCabinInteriorRig,
  CabinInteriorRig,
  DeerRig,
  NpcCarVariant,
  PlayerHomeCornerRig,
  PlayerRig,
  SnowmanActor,
  TruckRig,
  VillagerActor,
} from './models';
import { t } from './i18n';
import {
  getEveningHomeDialogue,
  getMorningCoffeeDialogue,
  getMorningHearthDialogue,
  getMorningMailDialogue,
  getPerkLabel,
  StoryDialogueCard,
  StoryHomeSpotInfo,
  StoryPhase,
  StorySpotKind,
} from './storyLife';
import {
  ACHIEVEMENT_DEFS,
  AchievementMetric,
  AchievementState,
  loadAchievementState,
  writeAchievementState,
} from './achievements';
import {
  countUnclaimedRewards,
  createEmptyDailyState,
  DAILY_BONUS_REWARD,
  DailyQuestDef,
  DailyQuestState,
  getDailyQuestsForDate,
  getTodayDateKey,
  loadDailyQuestState,
  QuestMetric,
  writeDailyQuestState,
} from './dailyQuests';
import { CozyAlpineRadio, RADIO_STATIONS } from './radio';
import { CELL_AREA_SQM, SnowSystem } from './snowSystem';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import {
  generateDriftSpots,
  generateRoadObstacleSpots,
  generateTownMap,
  previewTownMeta,
  ROAD_BOUND_LIMIT,
  TOWN_HALF_SIZE,
  TOWN_SIZE,
  TownMap,
} from './townLayout';
import {
  ACCESSORY_DEFS,
  AccessoryId,
  ActiveJobInfo,
  CameraViewMode,
  CameraZoomMode,
  DEFAULT_FLEET,
  DEFAULT_SAVE,
  DIFFICULTY_CONFIGS,
  DifficultyMode,
  FleetState,
  FloatingPopup,
  GameMode,
  GameSettings,
  GarageCameraAngle,
  getNextUpgradeCost,
  getStormConfig,
  GuideArrow,
  HudSnapshot,
  loadFleetState,
  loadMapSeedOffset,
  loadPlayerAppearance,
  loadSaveData,
  loadSettings,
  LoadingStageKey,
  LoadingState,
  MapPresetId,
  NextStormPreview,
  PAINT_JOBS,
  PlayerAppearance,
  PlayMode,
  SaveData,
  ShiftSummary,
  TimeAttackMedal,
  TruckStallReason,
  UpgradeKey,
  VEHICLE_DEFS,
  VehicleId,
  WeatherEventState,
  WeatherType,
  writeFleetState,
  writeMapSeedOffset,
  writeSaveData,
  writeSettings,
} from './types';
import type { CoopClient, CoopRemotePlayer, CoopSnowDelta } from './coopClient';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  vrx: number;
  vry: number;
  life: number;
  maxLife: number;
  scale: number;
  kind: 'snow' | 'gold' | 'smoke' | 'salt' | 'fwRed' | 'fwGold' | 'fwCyan' | 'fwGreen' | 'fwPink';
}

interface BellActor {
  mesh: THREE.Group;
  x: number;
  z: number;
  collected: boolean;
  phase: number;
}

interface DriftActor {
  mesh: THREE.Group;
  x: number;
  z: number;
  radius: number;
  cleared: boolean;
}

interface RoadObstacleActor {
  mesh: THREE.Group;
  x: number;
  z: number;
  rotY: number;
  kind: 'fallen_tree' | 'stalled_car';
  progress: number;
  cleared: boolean;
  bumpCooldown: number;
}

interface NpcCarActor {
  mesh: THREE.Group;
  axis: 'x' | 'z';
  centerX: number;
  centerZ: number;
  minCoord: number;
  maxCoord: number;
  laneOffset: number;
  pos: number; // along axis
  dir: 1 | -1;
  speed: number;
  maxSpeed: number;
  x: number;
  z: number;
  bumpCooldown: number;
}

interface DeerActorState {
  rig: DeerRig;
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
  heading: number;
  speed: number;
  phase: number;
  state: 'graze' | 'wander' | 'flee';
  timer: number;
  spotted: boolean;
}

interface SidewalkJobActor {
  group: THREE.Group;
  ringMat: THREE.MeshBasicMaterial;
  snowPiles: THREE.Mesh[];
  x: number;
  z: number;
  radius: number;
  progress: number;
  completed: boolean;
}

interface RemoteCoopActor {
  id: string;
  name: string;
  appearance: PlayerAppearance;
  truck: TruckRig;
  player: PlayerRig;
  x: number;
  z: number;
  heading: number;
  targetX: number;
  targetZ: number;
  targetHeading: number;
  speed: number;
  onFoot: boolean;
  vehicleId: string;
  paintId: string;
  shovelSwing: number;
  walkPhase: number;
}

interface RescueActor {
  mesh: THREE.Group;
  x: number;
  z: number;
  completed: boolean;
  phase: number;
}

interface IcePatchActor {
  mesh: THREE.Group;
  x: number;
  z: number;
  rx: number;
  rz: number;
  rotY: number;
}

interface TowJobActor {
  mesh: THREE.Group;
  x: number;
  z: number;
  heading: number;
  hitched: boolean;
  active: boolean;
  phase: number;
}

interface DeliveryJobActor {
  crateMesh: THREE.Group;
  zoneMesh: THREE.Group;
  pickupX: number;
  pickupZ: number;
  dropX: number;
  dropZ: number;
  carrying: boolean;
  active: boolean;
  timeLeft: number;
  phase: number;
}

interface WorldPopup {
  id: number;
  text: string;
  wx: number;
  wy: number;
  wz: number;
  color: string;
  size: 'sm' | 'md' | 'lg';
  age: number;
  maxAge: number;
}

// Pre-allocated scratch math helpers (zero GC in loop)
const _dummy = new THREE.Object3D();
const _tmpVec = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _camPosTarget = new THREE.Vector3();
const _colorSnow = new THREE.Color('#FFFFFF');
const _colorGold = new THREE.Color('#FFD04A');
const _colorSmoke = new THREE.Color('#ECEEF2');
const _colorSalt = new THREE.Color('#C8E6FF');
const _colorFwRed = new THREE.Color('#FF5E57');
const _colorFwGold = new THREE.Color('#FFD452');
const _colorFwCyan = new THREE.Color('#4FE3FF');
const _colorFwGreen = new THREE.Color('#5CFF9D');
const _colorFwPink = new THREE.Color('#FF7AE5');
const FIREWORK_KINDS: Particle['kind'][] = ['fwRed', 'fwGold', 'fwCyan', 'fwGreen', 'fwPink'];

// Scratch colors for zero-GC dynamic time-of-day interpolation
const _todSkyA = new THREE.Color();
const _todSkyB = new THREE.Color();
const _todFogA = new THREE.Color();
const _todFogB = new THREE.Color();
const _todHemiSkyA = new THREE.Color();
const _todHemiSkyB = new THREE.Color();
const _todHemiGndA = new THREE.Color();
const _todHemiGndB = new THREE.Color();
const _todKeyA = new THREE.Color();
const _todKeyB = new THREE.Color();
const _todRimA = new THREE.Color();
const _todRimB = new THREE.Color();
const _todBgOut = new THREE.Color();
const _todFogOut = new THREE.Color();

const MAX_PARTICLES = 360;
const MAX_SNOWFALL = 1500;
const SNOW_SWAY_LUT = new Float32Array(16);

export class PinecrestGameEngine {
  private readonly container: HTMLElement;
  private readonly onSnapshot: (snap: HudSnapshot) => void;
  private readonly onSaveChange?: (save: SaveData, immediate: boolean) => void;
  private readonly onDailyChange?: (state: DailyQuestState, immediate: boolean) => void;
  private readonly onLeaderboardSubmit?: (entry: {
    bestCombo: number;
    bestComboCash: number;
    timeAttackSec: number | null;
    medal: TimeAttackMedal | null;
    stormLevel: number;
    vehicleId: VehicleId;
  }) => void;
  private readonly onLoadingChange?: (state: LoadingState) => void;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly isSoftwareGl: boolean;
  private readonly isMobileDevice: boolean;
  private readonly textures: ProceduralTextureSet;
  private readonly snowSystem: SnowSystem;
  private readonly truck: TruckRig;
  private readonly playerRig: PlayerRig;
  private readonly parkedTruckMarker: THREE.Group;
  private readonly towDropMarker: THREE.Group;
  private readonly snowObjectiveMarker: THREE.Group;
  private readonly audio = new PlowAudio();
  private readonly radio = new CozyAlpineRadio();
  private lastRenderedView: 'title' | 'iso' | 'fpv' | 'onfoot-iso' | 'onfoot-fpv' | 'garage' | 'flyover' = 'title';
  private flyoverAngle = 0;
  private fireworkTimer = 0.2;
  private readonly townGroup = new THREE.Group();
  private snowmen: SnowmanActor[] = [];
  private bonfires: BonfireActor[] = [];
  private aurora: AuroraRig | null = null;
  private windmillSails: THREE.Object3D | null = null;
  private lighthouseBeacon: THREE.Object3D | null = null;
  private bonfireEmberTimer = 0;
  private snowmenBumpedShift = 0;
  private bonfiresVisitedShift = 0;
  private snowmanTrioAwarded = false;
  private timeOfDayLabel = 'Pagi';
  private readonly particles: Particle[] = [];
  private readonly particleMesh: THREE.InstancedMesh;
  private readonly snowfallGeo: THREE.BufferGeometry;
  private readonly snowfallPos: Float32Array;
  private readonly snowfallVel: Float32Array;
  private readonly snowfallPoints: THREE.Points;
  private readonly bellsGroup = new THREE.Group();
  private readonly driftsGroup = new THREE.Group();
  private readonly carsGroup = new THREE.Group();
  private readonly villagersGroup = new THREE.Group();
  private readonly deerGroup = new THREE.Group();
  private readonly sidewalksGroup = new THREE.Group();
  private readonly extrasGroup = new THREE.Group();
  private readonly rescuesGroup = new THREE.Group();
  private readonly iceGroup = new THREE.Group();
  private readonly jobsGroup = new THREE.Group();
  private readonly obstaclesGroup = new THREE.Group();
  private readonly towCableGeo = new THREE.BufferGeometry();
  private readonly towCableLine: THREE.Line;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly plazaWarm: THREE.PointLight;
  private readonly garageWarm: THREE.PointLight;

  private currentMap: TownMap;
  private mapSeedOffset: number;
  private settings: GameSettings;
  private fleet: FleetState;
  private minimapCanvas: HTMLCanvasElement | null = null;
  private minimapAccum = 0;

  private bells: BellActor[] = [];
  private drifts: DriftActor[] = [];
  private roadObstacles: RoadObstacleActor[] = [];
  private nearObstacleKind: 'fallen_tree' | 'stalled_car' | null = null;
  private npcCars: NpcCarActor[] = [];
  private villagers: VillagerActor[] = [];
  private rescues: RescueActor[] = [];
  private icePatches: IcePatchActor[] = [];
  private towJob: TowJobActor | null = null;
  private deliveryJob: DeliveryJobActor | null = null;
  private jobsCompleted = 0;
  private nextJobRespawnTimer = 0;
  private rescuesCompleted = 0;
  private wiperPhase = 0;
  private charmSway = 0;
  private chimneySpots: { x: number; y: number; z: number }[] = [];
  private popups: WorldPopup[] = [];
  private popupSeq = 1;

  // Dynamic weather events
  private onIce = false;
  private icePopupCooldown = 0;
  private weatherType: WeatherType = 'clear';
  private weatherAlertActive = false;
  private weatherAlertTitle = '';
  private weatherAlertDesc = '';
  private weatherDurationLeft = 0;
  private weatherIntensity = 0;
  private weatherCycleTimer = 16;
  private pendingWeatherType: WeatherType | null = null;
  private pendingWeatherTimer = 0;
  private windActive = false;
  private windCycleTimer = 18;
  private windDirX = 1;
  private windDirZ = 0;
  private windDirLabel = 'Timur';
  private squallActive = false;
  private squallCycleTimer = 30;
  private squallDustTimer = 0;

  // Game & save state
  private save: SaveData;
  private achievements: AchievementState = loadAchievementState();
  private achAreaAccum = 0;
  private dailyDefs: [DailyQuestDef, DailyQuestDef, DailyQuestDef];
  private dailyState: DailyQuestState;
  private dailyAreaAccum = 0;
  private dailyTurboAccum = 0;
  private mode: GameMode = 'title';
  private playMode: PlayMode = 'shift';
  private timeRemainingSec = 92;
  private modeBeforeQuests: GameMode = 'playing';
  private modeBeforeAchievements: GameMode = 'playing';
  private modeBeforeLeaderboard: GameMode = 'playing';
  private modeBeforeSettings: GameMode = 'playing';
  private garageSpinAngle = 0.65;
  private garageUserSpinVel = 0;
  private garageAutoOrbit = true;
  private garageFocusAngle: GarageCameraAngle = 'auto';
  private garageZoom = 1.0;
  private previewVehicleId: VehicleId | null = null;
  private previewPaintId: string | null = null;
  private previewAccessoryId: AccessoryId | null = null;
  private shiftTime = 0;
  private pendingShiftCoins = 0;
  private shiftCoinsEarned = 0;
  private shiftBestCombo = 1;
  private shiftRescuesDone = 0;
  private shiftSidewalksDone = 0;
  private shiftObstaclesDone = 0;
  private shiftTownJobsDone = 0;
  private shiftTriggered = false;
  private spotlessBonusAwarded = false;
  private shiftSummary: ShiftSummary | null = null;

  // Story Life daily cycle state (integrated into 'shift' mode)
  private homeRig: PlayerHomeCornerRig | null = null;
  private cabinRig: CabinInteriorRig | null = null;
  private homeBeacon: THREE.Group | null = null;
  private homeAnchor = { x: -16, z: -6, rotY: 0 };
  private storyPhase: StoryPhase = 'work';
  private cabinActive = false;
  private storyCoffeeDone = false;
  private storyMailDone = false;
  private storyHearthDone = false;
  private storyEveningDone = false;
  private storyPorchAwarded = false;
  private storyHomeSpot: StoryHomeSpotInfo | null = null;
  private storyDialogue: StoryDialogueCard | null = null;
  private storyLastNote = '';
  private storyReadyToReturn = false;
  private storyMorningStartX = 0;
  private storyMorningStartZ = 0;

  // Vehicle physics state
  private truckX = -12;
  private truckZ = 0;
  private heading = Math.PI / 2;
  private velX = 0;
  private velZ = 0;
  private steerAngle = 0;
  private wheelSpin = 0;
  private bodyPitch = 0;
  private bodyRoll = 0;
  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private nearGarage = false;

  // Walkable on-foot player state
  private onFoot = false;
  private playerX = -14;
  private playerZ = 0;
  private playerHeading = Math.PI / 2;
  private playerVelX = 0;
  private playerVelZ = 0;
  private playerWalkPhase = 0;
  private nearTruck = false;
  private onFootStepAccum = 0;
  private onFootCoinAccum = 0;
  private onFootShovelSwing = 0;
  private shovelCooldown = 0;
  private shovelHeld = false;
  private repairCooldown = 0;
  private playerAppearance: PlayerAppearance = loadPlayerAppearance();
  private coopClient: CoopClient | null = null;
  private readonly remoteActors = new Map<string, RemoteCoopActor>();
  private coopSeedOverride: number | null = null;
  private onFootCamYaw = Math.PI / 2;
  private onFootCamPitch = 0.42;
  private onFootCamDistScale = 1.0;
  private onFootFpvPitch = -0.06;
  private onFootCamPointerId: number | null = null;
  private onFootCamLastX = 0;
  private onFootCamLastY = 0;
  private truckCondition = 100;
  private truckFuel = 100;
  private carryingFuelCan = false;
  private nearFuelPump = false;
  private fuelCanMesh: THREE.Group | null = null;
  private carriedFuelCanMesh: THREE.Group | null = null;
  private fuelCanX = 0;
  private fuelCanZ = 0;
  private cocoaStandMesh: THREE.Group | null = null;
  private cocoaX = 0;
  private cocoaZ = 0;
  private cocoaCooldown = 0;
  private cocoaVisited = false;
  private cocoaSteamAccum = 0;
  private lowFuelWarned = false;
  private lowDamageWarned = false;
  private stalledWarned = false;
  private emergencyFuelCan = false;
  private refuelPopupCooldown = 0;
  private timeCycleElapsed = 0;
  private truckSteamAccum = 0;
  private deerActors: DeerActorState[] = [];
  private sidewalkJobs: SidewalkJobActor[] = [];

  // Drift & combo state
  private turbo = 55;
  private isTurboActive = false;
  private isDrifting = false;
  private driftCharge = 0; // builds combo multiplier
  private driftCombo = 1;
  private driftTimer = 0;
  private readonly driftMaxTimer = 2.6;
  private driftPendingCoins = 0;
  private plowCoinAccum = 0;
  private saltTimer = 0;
  private smokeTimer = 0;
  private titleAngle = 0.65;
  private beaconAngle = 0;
  private lastSnowTickCoin = 0;

  // Input state
  private readonly held = new Set<string>();
  private touchThrottle = 0; // -1..1
  private touchSteer = 0; // -1..1 (1 = left, -1 = right)
  private touchDrift = false;
  private touchTurbo = false;
  private pointerAngleDeg: number | null = null;
  private guideArrows: GuideArrow[] = [];
  private nearestScanTimer = 0;

  // Loop management & adaptive performance
  private frameId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private hudAccum = 0;
  private disposed = false;
  private pausedByVisibility = false;
  private adaptiveScale = 1.0;
  private avgFrameMs = 16.6;
  private slowFrameTimeAccum = 0;
  private fastFrameTimeAccum = 0;
  private modalRenderAccum = 0;
  private lastTickMode: GameMode = 'title';
  private forceRenderNext = true;
  private particleCursor = 0;
  private currentShadowRes = 0;
  private contextLost = false;
  private isLoadingWorld = true;
  private buildOpId = 0;

  constructor(
    container: HTMLElement,
    onSnapshot: (snap: HudSnapshot) => void,
    onSaveChange?: (save: SaveData, immediate: boolean) => void,
    onDailyChange?: (state: DailyQuestState, immediate: boolean) => void,
    onLeaderboardSubmit?: (entry: {
      bestCombo: number;
      bestComboCash: number;
      timeAttackSec: number | null;
      medal: TimeAttackMedal | null;
      stormLevel: number;
      vehicleId: VehicleId;
    }) => void,
    onLoadingChange?: (state: LoadingState) => void,
  ) {
    this.container = container;
    this.onSnapshot = onSnapshot;
    this.onSaveChange = onSaveChange;
    this.onDailyChange = onDailyChange;
    this.onLeaderboardSubmit = onLeaderboardSubmit;
    this.onLoadingChange = onLoadingChange;
    this.save = loadSaveData();
    this.settings = loadSettings();
    this.fleet = loadFleetState();
    this.mapSeedOffset = loadMapSeedOffset();
    this.currentMap = generateTownMap(this.save.stormLevel, this.mapSeedOffset, this.settings.mapPreset);
    this.truckX = this.currentMap.truckSpawn.x;
    this.truckZ = this.currentMap.truckSpawn.z;
    this.heading = this.currentMap.truckSpawn.heading;
    this.dailyState = loadDailyQuestState();
    this.dailyDefs = getDailyQuestsForDate(this.dailyState.dateKey);
    this.audio.setMuted(this.save.muted);
    this.audio.setVolumes(this.settings.masterVolume, this.settings.sfxVolume);
    this.radio.setState(
      this.settings.radioEnabled,
      this.settings.radioStationId,
      this.settings.radioVolume,
    );
    this.audio.setOnUnlock((ctx, dest) => {
      this.radio.attach(ctx, dest);
    });

    // Software WebGL probe (used strictly for render cost & frame pacing)
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.isMobileDevice =
      Boolean(window.matchMedia?.('(pointer: coarse)').matches) ||
      Math.min(window.innerWidth, window.innerHeight) < 768;

    // Renderer setup (tuned high fidelity DPR and shadow mapping)
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    const initDpr = this.isSoftwareGl
      ? 1
      : this.isMobileDevice
        ? Math.min(window.devicePixelRatio, 1.75)
        : Math.min(window.devicePixelRatio, 2.5);
    this.renderer.setPixelRatio(initDpr);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    // Handle WebGL context loss & restoration cleanly (important on Android WebView app switching)
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);
    this.renderer.domElement.addEventListener('pointerdown', this.handleCanvasPointerDown);
    window.addEventListener('pointermove', this.handleCanvasPointerMove);
    window.addEventListener('pointerup', this.handleCanvasPointerUp);
    window.addEventListener('pointercancel', this.handleCanvasPointerUp);
    this.renderer.domElement.addEventListener('wheel', this.handleCanvasWheel, { passive: false });
    this.renderer.domElement.addEventListener('contextmenu', this.handleCanvasContextMenu);

    // Scene & crisp alpine sky-blue atmosphere
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#C8DDF0');
    this.scene.fog = new THREE.FogExp2('#C8DDF0', 0.0085);

    // Isometric-feel narrow-FOV telephoto camera
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(32, w / Math.max(1, h), 1, 360);
    this.camera.position.set(16, 26, 26);
    this.camera.lookAt(0, 0, 0);

    // Balanced warm/cool alpine lighting rig (dynamically themed per level)
    this.hemiLight = new THREE.HemisphereLight('#C6E0FA', '#6F88A0', 1.05);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#FFF0D4', 2.25);
    this.keyLight.position.set(42, 60, 28);
    this.keyLight.castShadow = !this.isSoftwareGl;
    const shadowRes = this.isMobileDevice ? 1024 : 2048;
    this.currentShadowRes = shadowRes;
    this.keyLight.shadow.mapSize.set(shadowRes, shadowRes);
    this.keyLight.shadow.camera.left = -54;
    this.keyLight.shadow.camera.right = 54;
    this.keyLight.shadow.camera.top = 54;
    this.keyLight.shadow.camera.bottom = -54;
    this.keyLight.shadow.camera.near = 10;
    this.keyLight.shadow.camera.far = 160;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight('#9AC2EA', 0.58);
    this.rimLight.position.set(-28, 22, -28);
    this.scene.add(this.rimLight);

    // Warm cozy point lights near Plaza & Garage (repositioned per generated map)
    this.plazaWarm = new THREE.PointLight('#FFBE66', 14, 18, 1.5);
    this.plazaWarm.position.set(0, 5.2, 0);
    this.scene.add(this.plazaWarm);

    this.garageWarm = new THREE.PointLight('#FFB352', 16, 14, 1.5);
    this.garageWarm.position.set(-12, 2.8, 10.6);
    this.scene.add(this.garageWarm);

    // Procedural textures
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);

    // Alpine backdrop, distant peaks & Aurora Borealis ribbons
    const backdrop = createAlpineBackdrop();
    this.freezeStaticGroup(backdrop);
    this.scene.add(backdrop);
    this.aurora = createAuroraBorealis();
    this.scene.add(this.aurora.group);

    // Real-time deformable snow & roads
    this.snowSystem = new SnowSystem(maxAniso, this.textures.snowNoise, this.currentMap);
    this.scene.add(this.snowSystem.group);

    // Dynamic village group (populated asynchronously on boot & map rebuild)
    this.scene.add(this.townGroup);

    // Groups for dynamic bells, snow drifts, AI traffic, villagers, rescues, ice & village jobs
    this.scene.add(this.bellsGroup);
    this.scene.add(this.driftsGroup);
    this.scene.add(this.carsGroup);
    this.scene.add(this.villagersGroup);
    this.scene.add(this.deerGroup);
    this.scene.add(this.sidewalksGroup);
    this.scene.add(this.extrasGroup);
    this.scene.add(this.rescuesGroup);
    this.scene.add(this.iceGroup);
    this.scene.add(this.jobsGroup);
    this.scene.add(this.obstaclesGroup);

    // Reusable 3D tow cable line connecting rear bumper to stalled vehicle
    this.towCableGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(6), 3),
    );
    const cableMat = new THREE.LineBasicMaterial({ color: '#FF8A38', linewidth: 2 });
    this.towCableLine = new THREE.Line(this.towCableGeo, cableMat);
    this.towCableLine.visible = false;
    this.towCableLine.frustumCulled = false;
    this.scene.add(this.towCableLine);

    // Hero composite snowplow truck
    this.truck = createSnowplowTruck(this.textures);
    this.truck.applyUpgrades(this.save.upgrades, this.save.paintId);
    this.truck.applyFleet(this.fleet.vehicleId, this.fleet.accessoryId);
    this.truck.root.position.set(this.truckX, 0, this.truckZ);
    this.truck.root.rotation.y = this.heading;
    this.scene.add(this.truck.root);

    // Walkable 3D winter driver character with full custom appearance
    this.playerRig = createPlayerCharacter(this.playerAppearance);
    this.playerRig.root.visible = false;
    this.scene.add(this.playerRig.root);

    // Persistent 3D beacon pillars (parked truck, tow drop-off at Garage, nearest snow patch)
    this.parkedTruckMarker = createObjectiveBeaconPillar('#E6A93B', 11.0);
    this.parkedTruckMarker.visible = false;
    this.scene.add(this.parkedTruckMarker);

    this.towDropMarker = createObjectiveBeaconPillar('#FF8A38', 14.5);
    this.towDropMarker.visible = false;
    this.scene.add(this.towDropMarker);

    this.snowObjectiveMarker = createObjectiveBeaconPillar('#FFD452', 11.5);
    this.snowObjectiveMarker.visible = false;
    this.scene.add(this.snowObjectiveMarker);

    // Pooled 3D particle InstancedMesh (snow spray, gold coins, chimney smoke, salt)
    const pGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
    const pMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.72,
      metalness: 0.05,
    });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, MAX_PARTICLES);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        vrx: 0,
        vry: 0,
        life: 0,
        maxLife: 1,
        scale: 0,
        kind: 'snow',
      });
      _dummy.position.set(0, -50, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, _colorSnow);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    this.particleMesh.count = 0;
    this.scene.add(this.particleMesh);

    // Falling atmospheric snowflakes
    this.snowfallGeo = new THREE.BufferGeometry();
    this.snowfallPos = new Float32Array(MAX_SNOWFALL * 3);
    this.snowfallVel = new Float32Array(MAX_SNOWFALL * 3);
    for (let i = 0; i < MAX_SNOWFALL; i++) {
      this.snowfallPos[i * 3] = (Math.random() - 0.5) * 124;
      this.snowfallPos[i * 3 + 1] = Math.random() * 28;
      this.snowfallPos[i * 3 + 2] = (Math.random() - 0.5) * 124;
      this.snowfallVel[i * 3] = 0.65 + Math.random() * 0.9; // gentle breeze X
      this.snowfallVel[i * 3 + 1] = 2.0 + Math.random() * 1.6; // fall speed
      this.snowfallVel[i * 3 + 2] = 0.35 + Math.random() * 0.65;
    }
    this.snowfallGeo.setAttribute('position', new THREE.BufferAttribute(this.snowfallPos, 3));
    const flakeMat = new THREE.PointsMaterial({
      map: this.textures.snowflake,
      color: 0xffffff,
      size: 0.48,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    this.snowfallPoints = new THREE.Points(this.snowfallGeo, flakeMat);
    this.scene.add(this.snowfallPoints);

    // Apply saved graphics quality
    this.applyQualitySetting();

    // Bind listeners
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('pagehide', this.handlePageHide);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    this.lastTime = performance.now();
    this.emitSnapshot();
    this.scheduleNextFrame();
    void this.runBootSequence();
  }

  private emitLoading(
    active: boolean,
    progress: number,
    stage: LoadingStageKey,
    kind: 'boot' | 'map',
    stormLevel: number,
    targetLabel: string,
  ): void {
    this.onLoadingChange?.({
      active,
      progress: Math.max(0, Math.min(100, Math.round(progress))),
      stage,
      kind,
      stormLevel,
      targetLabel,
    });
  }

  private yieldFrame(): Promise<void> {
    return new Promise((resolve) => {
      if (document.hidden) {
        window.setTimeout(resolve, 16);
        return;
      }
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        resolve();
      };
      requestAnimationFrame(() => done());
      window.setTimeout(done, 48);
    });
  }

  private async waitMinimumDuration(startedAt: number, minMs: number): Promise<void> {
    const remaining = minMs - (performance.now() - startedAt);
    if (remaining > 0) {
      await new Promise<void>((resolve) => window.setTimeout(resolve, remaining));
    }
  }

  private async runBootSequence(): Promise<void> {
    const opId = ++this.buildOpId;
    const startedAt = performance.now();
    this.isLoadingWorld = true;
    const stormLevel = this.save.stormLevel;
    this.emitLoading(true, 14, 'initEngine', 'boot', stormLevel, this.currentMap.archetypeLabel);
    await this.yieldFrame();
    if (opId !== this.buildOpId || this.disposed) return;

    // Studio RoomEnvironment reflection map
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.emitLoading(true, 38, 'buildLayout', 'boot', stormLevel, this.currentMap.archetypeLabel);
    await this.yieldFrame();
    if (opId !== this.buildOpId || this.disposed) return;

    this.rebuildTownVisuals(this.currentMap);
    this.emitLoading(true, 66, 'buildVillage', 'boot', stormLevel, this.currentMap.archetypeLabel);
    await this.yieldFrame();
    if (opId !== this.buildOpId || this.disposed) return;

    this.setupStorm(stormLevel, true, false);
    this.emitLoading(true, 88, 'spawnObstacles', 'boot', stormLevel, this.currentMap.archetypeLabel);
    await this.yieldFrame();
    if (opId !== this.buildOpId || this.disposed) return;

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.updateCamera(0.016);
    if (!this.contextLost) {
      this.renderer.render(this.scene, this.camera);
    }

    await this.waitMinimumDuration(startedAt, 760);
    if (opId !== this.buildOpId || this.disposed) return;

    this.emitLoading(true, 100, 'ready', 'boot', stormLevel, this.currentMap.archetypeLabel);
    await new Promise<void>((resolve) => window.setTimeout(resolve, 160));
    if (opId !== this.buildOpId || this.disposed) return;

    this.isLoadingWorld = false;
    this.forceRenderNext = true;
    this.emitLoading(false, 100, 'ready', 'boot', stormLevel, this.currentMap.archetypeLabel);
    this.emitSnapshot();
  }

  private async rebuildMapWithLoading(opts: {
    level: number;
    resetTruck: boolean;
    nextMode?: GameMode;
    popupText?: string;
    popupColor?: string;
    popupSize?: 'sm' | 'md' | 'lg';
  }): Promise<void> {
    const opId = ++this.buildOpId;
    const startedAt = performance.now();
    this.isLoadingWorld = true;
    this.held.clear();
    this.clearTouchInput();
    this.audio.updateContinuous(false, 0, 0, 0, false);

    const cfg = getStormConfig(opts.level, this.settings.difficulty);
    const activeSeedOffset = this.coopSeedOverride !== null ? this.coopSeedOverride : this.mapSeedOffset;
    const nextMap = generateTownMap(opts.level, activeSeedOffset, this.settings.mapPreset);
    this.emitLoading(true, 18, 'buildLayout', 'map', opts.level, nextMap.archetypeLabel);
    await this.yieldFrame();
    if (opId !== this.buildOpId || this.disposed) return;

    this.currentMap = nextMap;
    this.rebuildTownVisuals(nextMap);
    this.emitLoading(true, 48, 'buildVillage', 'map', opts.level, nextMap.archetypeLabel);
    await this.yieldFrame();
    if (opId !== this.buildOpId || this.disposed) return;

    this.snowSystem.applyMap(nextMap, cfg.snowBaseDepth);
    this.emitLoading(true, 72, 'spreadSnow', 'map', opts.level, nextMap.archetypeLabel);
    await this.yieldFrame();
    if (opId !== this.buildOpId || this.disposed) return;

    this.setupStorm(opts.level, opts.resetTruck, false, true);
    this.emitLoading(true, 90, 'spawnObstacles', 'map', opts.level, nextMap.archetypeLabel);
    await this.yieldFrame();
    if (opId !== this.buildOpId || this.disposed) return;

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    if (opts.nextMode) {
      this.mode = opts.nextMode;
    }
    this.updateCamera(0.016);
    if (!this.contextLost) {
      this.renderer.render(this.scene, this.camera);
    }

    await this.waitMinimumDuration(startedAt, 760);
    if (opId !== this.buildOpId || this.disposed) return;

    this.emitLoading(true, 100, 'ready', 'map', opts.level, nextMap.archetypeLabel);
    await new Promise<void>((resolve) => window.setTimeout(resolve, 160));
    if (opId !== this.buildOpId || this.disposed) return;

    this.isLoadingWorld = false;
    this.forceRenderNext = true;
    if (opts.popupText) {
      this.spawnPopup(
        opts.popupText,
        this.truckX,
        3.0,
        this.truckZ,
        opts.popupColor ?? '#FFE184',
        opts.popupSize ?? 'lg',
      );
    }
    this.emitLoading(false, 100, 'ready', 'map', opts.level, nextMap.archetypeLabel);
    this.emitSnapshot();
  }

  private freezeStaticGroup(root: THREE.Object3D): void {
    root.updateMatrixWorld(true);
    root.traverse((obj) => {
      obj.matrixAutoUpdate = false;
    });
  }

  private disposeObjectTree(obj: THREE.Object3D): void {
    obj.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.geometry) {
        mesh.geometry.dispose();
      }
      if (mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => m.dispose());
      }
    });
  }

  private rebuildTownVisuals(map: TownMap): void {
    while (this.townGroup.children.length > 0) {
      const child = this.townGroup.children[0];
      this.disposeObjectTree(child);
      this.townGroup.remove(child);
    }

    // Apply alpine theme atmosphere & lighting
    const t = map.theme;
    this.scene.background = new THREE.Color(t.skyHex);
    this.scene.fog = new THREE.FogExp2(t.fogHex, t.fogDensity);
    this.hemiLight.color.set(t.hemiSky);
    this.hemiLight.groundColor.set(t.hemiGround);
    this.hemiLight.intensity = t.hemiInt;
    this.keyLight.color.set(t.keyHex);
    this.keyLight.intensity = t.keyInt;
    this.rimLight.color.set(t.rimHex);
    this.rimLight.intensity = t.rimInt;
    this.renderer.toneMappingExposure = t.exposure;

    if (map.plazas.length > 0) {
      this.plazaWarm.position.set(map.plazas[0].x, 5.2, map.plazas[0].z);
    }
    this.garageWarm.position.set(map.garagePad.x, 2.8, map.garagePad.z);

    // Rebuild buildings, landmarks & chimney smoke anchors
    this.chimneySpots = [];
    this.windmillSails = null;
    this.lighthouseBeacon = null;
    map.buildings.forEach((b) => {
      const mesh = createBuildingMesh(b, this.textures);
      this.townGroup.add(mesh);
      if (b.kind === 'windmill') {
        this.windmillSails = mesh.getObjectByName('windmillSails') ?? null;
      } else if (b.kind === 'lighthouse') {
        this.lighthouseBeacon = mesh.getObjectByName('lighthouseBeacon') ?? null;
      } else {
        this.freezeStaticGroup(mesh);
      }
      if (b.kind === 'chalet' || b.kind === 'bakery' || b.kind === 'lodge' || b.kind === 'post') {
        const cos = Math.cos(b.rotY);
        const sin = Math.sin(b.rotY);
        const lx = b.w * 0.28;
        const lz = -b.d * 0.18;
        this.chimneySpots.push({
          x: b.x + lx * cos + lz * sin,
          y: b.h + 1.85,
          z: b.z - lx * sin + lz * cos,
        });
      }
    });

    // Player's cozy Alpine Home Porch Corner (integrated Story Life hub)
    this.buildPlayerHomeCorner(map);

    // Trees, lamps, fences, cheeky snowmen, bonfires & festival pine tree
    const pines = createPineInstancedMeshes(map.trees);
    this.freezeStaticGroup(pines);
    this.townGroup.add(pines);

    const lamps = createStreetLamps(map.lamps);
    this.freezeStaticGroup(lamps);
    this.townGroup.add(lamps);

    const fences = createSplitRailFences(map.fences);
    this.freezeStaticGroup(fences);
    this.townGroup.add(fences);

    this.snowmen = createSnowmen(map.snowmen);
    this.snowmen.forEach((s) => this.townGroup.add(s.group));
    this.bonfires = map.bonfires.map((bf) => {
      const actor = createBonfireMesh(bf.x, bf.z);
      this.townGroup.add(actor.group);
      return actor;
    });
    if (map.festivalTreePos) {
      const fest = createFestivalTreeMesh(map.festivalTreePos.x, map.festivalTreePos.z);
      this.freezeStaticGroup(fest);
      this.townGroup.add(fest);
    }
    const biomeProps = createBiomeLandscapeMesh(map.biome, map.landscapeProps);
    this.freezeStaticGroup(biomeProps);
    this.townGroup.add(biomeProps);
  }

  private getEffectiveSnowfallCount(level: number): number {
    const base = getStormConfig(level, this.settings.difficulty).snowfallCount;
    const mult =
      this.settings.snowIntensity === 'light'
        ? 0.45
        : this.settings.snowIntensity === 'heavy'
          ? 1.5
          : 1.0;
    const squallBoost = this.weatherType === 'blizzard' ? 2.4 : this.squallActive ? 1.55 : 1.0;
    const mobileScale = this.isMobileDevice && this.settings.quality !== 'high' ? 0.68 : 1.0;
    const adaptiveSnow = this.settings.quality === 'auto' ? this.adaptiveScale : 1.0;
    return Math.min(MAX_SNOWFALL, Math.round(base * mult * squallBoost * mobileScale * adaptiveSnow));
  }

  private applyQualitySetting(): void {
    const useLow = this.isSoftwareGl || this.settings.quality === 'low';
    const baseRatio = useLow
      ? 1
      : this.settings.quality === 'high'
        ? Math.min(window.devicePixelRatio, this.isMobileDevice ? 1.5 : 2)
        : Math.min(window.devicePixelRatio, this.isMobileDevice ? 1.25 : 1.5);
    const pixelRatio = useLow
      ? 1
      : this.settings.quality === 'auto'
        ? Math.max(0.85, Math.min(baseRatio, baseRatio * this.adaptiveScale))
        : baseRatio;
    this.renderer.setPixelRatio(pixelRatio);
    const shadowsOn = !useLow;
    this.renderer.shadowMap.enabled = shadowsOn;
    this.keyLight.castShadow = shadowsOn;
    if (shadowsOn) {
      const targetShadowRes = this.isMobileDevice
        ? this.adaptiveScale < 0.85
          ? 512
          : 1024
        : this.adaptiveScale < 0.85
          ? 1024
          : 2048;
      if (targetShadowRes !== this.currentShadowRes) {
        this.currentShadowRes = targetShadowRes;
        this.keyLight.shadow.mapSize.set(targetShadowRes, targetShadowRes);
        if (this.keyLight.shadow.map) {
          this.keyLight.shadow.map.dispose();
          this.keyLight.shadow.map = null;
        }
      }
    }
    this.forceRenderNext = true;
  }

  private setupStorm(
    level: number,
    resetTruck: boolean,
    regenerateMap = true,
    forceRebuildActors = false,
  ): void {
    const cfg = getStormConfig(level, this.settings.difficulty);
    if (regenerateMap) {
      const activeSeedOffset = this.coopSeedOverride !== null ? this.coopSeedOverride : this.mapSeedOffset;
      this.currentMap = generateTownMap(level, activeSeedOffset, this.settings.mapPreset);
      this.rebuildTownVisuals(this.currentMap);
      this.snowSystem.applyMap(this.currentMap, cfg.snowBaseDepth);
    } else if (!forceRebuildActors) {
      this.snowSystem.resetStorm(cfg.snowBaseDepth);
    }
    this.shiftTime = 0;
    this.timeRemainingSec =
      this.settings.difficulty === 'easy'
        ? 115
        : this.settings.difficulty === 'hard'
          ? 78
          : 92;
    this.pendingShiftCoins = 0;
    this.shiftCoinsEarned = 0;
    this.shiftBestCombo = 1;
    this.shiftRescuesDone = 0;
    this.shiftSidewalksDone = 0;
    this.shiftObstaclesDone = 0;
    this.shiftTownJobsDone = 0;
    this.shiftTriggered = false;
    this.spotlessBonusAwarded = false;
    this.shiftSummary = null;
    this.snowmenBumpedShift = 0;
    this.bonfiresVisitedShift = 0;
    this.snowmanTrioAwarded = false;
    this.bonfires.forEach((b) => {
      b.visited = false;
      b.cooldown = 0;
    });
    this.resetStoryDayState();
    this.snowfallGeo.setDrawRange(0, this.getEffectiveSnowfallCount(level));

    // Rebuild bells on generated roads
    while (this.bellsGroup.children.length > 0) {
      const child = this.bellsGroup.children[0];
      this.disposeObjectTree(child);
      this.bellsGroup.remove(child);
    }
    this.bells = this.currentMap.bellSpots.map((s, i) => {
      const mesh = createGoldenBellMesh();
      mesh.position.set(s.x, 1.15, s.z);
      this.bellsGroup.add(mesh);
      return { mesh, x: s.x, z: s.z, collected: false, phase: i * 0.65 };
    });

    // Rebuild deep snow drifts on generated roads
    while (this.driftsGroup.children.length > 0) {
      const child = this.driftsGroup.children[0];
      this.disposeObjectTree(child);
      this.driftsGroup.remove(child);
    }
    this.drifts = generateDriftSpots(cfg.driftCount, this.currentMap.seed, this.currentMap).map((d) => {
      const mesh = createSnowDriftMesh(d.radius);
      mesh.position.set(d.x, 0.04, d.z);
      this.driftsGroup.add(mesh);
      return { mesh, x: d.x, z: d.z, radius: d.radius, cleared: false };
    });

    // Rebuild dynamic road obstacles (fallen trees & stalled cars)
    while (this.obstaclesGroup.children.length > 0) {
      const child = this.obstaclesGroup.children[0];
      this.disposeObjectTree(child);
      this.obstaclesGroup.remove(child);
    }
    const obstacleCount = Math.min(7, 3 + Math.floor(level / 2));
    this.roadObstacles = generateRoadObstacleSpots(obstacleCount, this.currentMap.seed, this.currentMap).map((o) => {
      const mesh =
        o.kind === 'fallen_tree'
          ? createFallenTreeMesh()
          : createStalledObstacleCarMesh(o.color);
      mesh.position.set(o.x, 0, o.z);
      mesh.rotation.y = o.rotY;
      this.obstaclesGroup.add(mesh);
      return {
        mesh,
        x: o.x,
        z: o.z,
        rotY: o.rotY,
        kind: o.kind,
        progress: 0,
        cleared: false,
        bumpCooldown: 0,
      };
    });
    this.nearObstacleKind = null;

    if (regenerateMap || forceRebuildActors || this.npcCars.length === 0) {
      this.rebuildLivingVillage(this.currentMap);
    }

    if (resetTruck) {
      this.truckCondition = 100;
      this.truckFuel = 100;
      this.carryingFuelCan = false;
      this.emergencyFuelCan = false;
      this.nearFuelPump = false;
      if (this.carriedFuelCanMesh) this.carriedFuelCanMesh.visible = false;
      this.cocoaVisited = false;
      this.cocoaCooldown = 0;
      this.lowFuelWarned = false;
      this.lowDamageWarned = false;
      this.stalledWarned = false;
      this.timeCycleElapsed = 0;
      this.truckSteamAccum = 0;
      this.respawnTruck();
    }
    this.driftCombo = 1;
    this.driftCharge = 0;
    this.driftTimer = 0;
    this.driftPendingCoins = 0;
    this.turbo = Math.max(this.turbo, 65);
    this.popups = [];
  }

  private vibrate(pattern: number | number[]): void {
    if (!this.settings.hapticsEnabled) return;
    const nav = navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } };
    if (nav.userActivation && !nav.userActivation.hasBeenActive) return;
    try {
      navigator.vibrate?.(pattern);
    } catch {
      // ignore unsupported devices
    }
  }

  private rebuildLivingVillage(map: TownMap): void {
    // Clear existing actors
    [this.carsGroup, this.villagersGroup, this.deerGroup, this.sidewalksGroup, this.extrasGroup, this.rescuesGroup, this.iceGroup, this.jobsGroup].forEach((grp) => {
      while (grp.children.length > 0) {
        const child = grp.children[0];
        this.disposeObjectTree(child);
        grp.remove(child);
      }
    });
    this.npcCars = [];
    this.villagers = [];
    this.deerActors = [];
    this.sidewalkJobs = [];
    this.fuelCanMesh = null;
    this.cocoaStandMesh = null;
    this.rescues = [];
    this.icePatches = [];
    this.towJob = null;
    this.deliveryJob = null;
    this.towCableLine.visible = false;
    this.rescuesCompleted = 0;
    this.jobsCompleted = 0;
    this.nextJobRespawnTimer = 0;
    this.onIce = false;
    this.weatherType = 'clear';
    this.weatherAlertActive = false;
    this.weatherAlertTitle = '';
    this.weatherAlertDesc = '';
    this.weatherDurationLeft = 0;
    this.weatherIntensity = 0;
    this.weatherCycleTimer = 18 + Math.random() * 8;
    this.pendingWeatherType = null;
    this.pendingWeatherTimer = 0;
    this.windActive = false;
    this.windCycleTimer = 18;
    this.squallActive = false;
    this.squallCycleTimer = 30;

    // 1. Spawn cozy AI traffic cars along major straight roads (varied sedan/van/suv silhouettes)
    const carPalette = ['#3B82C4', '#C0392B', '#E5B23A', '#3C8D67', '#8E64A8'];
    const carVariants: NpcCarVariant[] = ['sedan', 'van', 'suv'];
    const longRoads = map.roads
      .filter((r) => Math.max(r.w, r.d) >= 24)
      .slice(0, 4);

    longRoads.forEach((road, idx) => {
      const axis: 'x' | 'z' = road.w >= road.d ? 'x' : 'z';
      const span = axis === 'x' ? road.w : road.d;
      const half = Math.max(8, span / 2 - 3.6);
      const center = axis === 'x' ? road.cx : road.cz;
      const dir: 1 | -1 = idx % 2 === 0 ? 1 : -1;
      const laneOffset = dir * 1.45;
      const startPos = center + (idx % 2 === 0 ? -half * 0.55 : half * 0.55);
      const mesh = createNpcCarMesh(
        carPalette[idx % carPalette.length],
        carVariants[idx % carVariants.length],
      );
      const x = axis === 'x' ? startPos : road.cx + laneOffset;
      const z = axis === 'x' ? road.cz - laneOffset : startPos;
      mesh.position.set(x, 0, z);
      mesh.rotation.y = axis === 'x' ? (dir === 1 ? Math.PI / 2 : -Math.PI / 2) : dir === 1 ? 0 : Math.PI;
      this.carsGroup.add(mesh);

      this.npcCars.push({
        mesh,
        axis,
        centerX: road.cx,
        centerZ: road.cz,
        minCoord: center - half,
        maxCoord: center + half,
        laneOffset,
        pos: startPos,
        dir,
        speed: 3.4,
        maxSpeed: 3.6 + (idx % 3) * 0.55,
        x,
        z,
        bumpCooldown: 0,
      });
    });

    // 1b. Spawn a cozy herd of wild alpine deer grazing along the snowy town outskirts
    const desiredDeer = 8;
    const isSpotClear = (px: number, pz: number): boolean => {
      if (Math.abs(px) > ROAD_BOUND_LIMIT - 2 || Math.abs(pz) > ROAD_BOUND_LIMIT - 2) return false;
      for (const b of map.buildings) {
        if (Math.abs(px - b.x) < b.w * 0.5 + 3.2 && Math.abs(pz - b.z) < b.d * 0.5 + 3.2) return false;
      }
      for (const r of map.roads) {
        if (Math.abs(px - r.cx) < r.w * 0.5 + 1.8 && Math.abs(pz - r.cz) < r.d * 0.5 + 1.8) return false;
      }
      for (const d of this.deerActors) {
        if (Math.hypot(px - d.x, pz - d.z) < 5.5) return false;
      }
      return true;
    };
    const angleSeeds = [0.35, 0.8, 2.25, 2.75, 4.05, 5.15, 1.35, 3.45, 5.65, 0.15, 1.9, 4.55];
    for (let s = 0; s < angleSeeds.length && this.deerActors.length < desiredDeer; s++) {
      const baseAngle = angleSeeds[s] + ((map.seed % 7) * 0.17);
      for (let rad = TOWN_HALF_SIZE - 12; rad <= TOWN_HALF_SIZE - 2; rad += 3.5) {
        const dx = Math.cos(baseAngle) * rad;
        const dz = Math.sin(baseAngle) * rad;
        if (isSpotClear(dx, dz)) {
          const isStag = this.deerActors.length % 3 === 0;
          const rig = createDeerMesh(isStag);
          const heading = Math.random() * Math.PI * 2;
          rig.root.position.set(dx, 0, dz);
          rig.root.rotation.y = heading;
          this.deerGroup.add(rig.root);
          this.deerActors.push({
            rig,
            x: dx,
            z: dz,
            homeX: dx,
            homeZ: dz,
            heading,
            speed: 0,
            phase: Math.random() * Math.PI * 2,
            state: s % 2 === 0 ? 'graze' : 'wander',
            timer: 2.5 + Math.random() * 3.5,
            spotted: false,
          });
          break;
        }
      }
    }

    // 2. Spawn waving winter villagers outside cottages/shops facing the road
    const coats = ['#C0392B', '#2B6CB0', '#2B6E4E', '#D97706', '#7C3AED', '#B83280'];
    const beanies = ['#FFD452', '#F5EFE4', '#63B3ED', '#FC8181', '#68D391', '#FBD38D'];
    const eligible = map.buildings.filter(
      (b) =>
        b.kind !== 'clocktower' &&
        b.kind !== 'lighthouse' &&
        b.kind !== 'windmill' &&
        b.kind !== 'garage',
    );

    const candidateSpots: { x: number; z: number; rotY: number }[] = [];
    eligible.forEach((b) => {
      const fwdX = Math.sin(b.rotY);
      const fwdZ = Math.cos(b.rotY);
      const dist = b.d * 0.5 + 1.85;
      const px = b.x + fwdX * dist;
      const pz = b.z + fwdZ * dist;
      if (Math.abs(px) < ROAD_BOUND_LIMIT - 1 && Math.abs(pz) < ROAD_BOUND_LIMIT - 1) {
        candidateSpots.push({ x: px, z: pz, rotY: b.rotY });
      }
    });

    candidateSpots.slice(0, 9).forEach((spot, idx) => {
      const actor = createVillagerActor(
        spot.x,
        spot.z,
        spot.rotY,
        coats[idx % coats.length],
        beanies[idx % beanies.length],
      );
      this.villagersGroup.add(actor.group);
      this.villagers.push(actor);
    });

    // 3. Spawn 3 driveway rescue beacons on road edges directly in front of buildings
    const rescueSpots = candidateSpots.slice(0, 3);
    rescueSpots.forEach((spot, idx) => {
      const rx = spot.x + Math.sin(spot.rotY) * 1.15;
      const rz = spot.z + Math.cos(spot.rotY) * 1.15;
      const mesh = createRescueBeaconMesh();
      mesh.position.set(rx, 0, rz);
      this.rescuesGroup.add(mesh);
      this.rescues.push({
        mesh,
        x: rx,
        z: rz,
        completed: false,
        phase: idx * 1.2,
      });
    });

    // 3b. Spawn 2 dedicated on-foot cottage sidewalk shoveling missions
    const sidewalkSpots = candidateSpots.length >= 5
      ? candidateSpots.slice(3, 5)
      : candidateSpots.slice(0, Math.min(2, candidateSpots.length));
    sidewalkSpots.forEach((spot, idx) => {
      const sx = spot.x + Math.sin(spot.rotY) * (idx === 0 && candidateSpots.length < 5 ? -0.3 : 0.45);
      const sz = spot.z + Math.cos(spot.rotY) * (idx === 0 && candidateSpots.length < 5 ? -0.3 : 0.45);
      const group = new THREE.Group();
      group.position.set(sx, 0, sz);

      const ringMat = new THREE.MeshBasicMaterial({
        color: '#A6E1FA',
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.75, 2.08, 28), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.08;
      group.add(ring);

      const pileMat = new THREE.MeshStandardMaterial({ color: '#EEF6FC', roughness: 0.92 });
      const snowPiles: THREE.Mesh[] = [];
      for (let p = 0; p < 5; p++) {
        const ang = (p / 5) * Math.PI * 2 + idx * 0.6;
        const rad = p === 0 ? 0.15 : 0.92;
        const pile = new THREE.Mesh(new THREE.DodecahedronGeometry(p === 0 ? 0.52 : 0.42, 0), pileMat);
        pile.position.set(Math.cos(ang) * rad, 0.12, Math.sin(ang) * rad);
        pile.scale.set(1.2, 0.46, 1.0);
        pile.castShadow = true;
        group.add(pile);
        snowPiles.push(pile);
      }

      this.sidewalksGroup.add(group);
      this.sidewalkJobs.push({
        group,
        ringMat,
        snowPiles,
        x: sx,
        z: sz,
        radius: 2.15,
        progress: 0,
        completed: false,
      });
    });

    // 3c. Portable fuel jerrycan beside the Garage apron (pick up on foot & carry to truck!)
    this.fuelCanX = map.garagePad.x + 2.35;
    this.fuelCanZ = map.garagePad.z + 1.15;
    const can = createFuelCanMesh();
    can.position.set(this.fuelCanX, 0.06, this.fuelCanZ);
    can.scale.setScalar(1.35);
    can.visible = !this.carryingFuelCan;
    this.extrasGroup.add(can);
    this.fuelCanMesh = can;

    // Create carried jerrycan attached once to player left hand
    if (!this.carriedFuelCanMesh) {
      const carried = createFuelCanMesh();
      carried.scale.setScalar(0.85);
      carried.position.set(0, -0.58, 0.2);
      carried.rotation.y = Math.PI / 2;
      carried.visible = this.carryingFuelCan;
      this.playerRig.armLeft.add(carried);
      this.carriedFuelCanMesh = carried;
    }

    // 3d. Cozy Hot Cocoa Stand near the village center plaza (refills stamina/turbo + bonus coins!)
    const p0 = map.plazas[0] ?? { x: 0, z: 0, outerR: 12 };
    const offC = Math.max(7.2, p0.outerR * 0.56);
    let cx = p0.x + offC;
    let cz = p0.z - offC;
    const cocoaCandidates: [number, number][] = [
      [p0.x + offC, p0.z - offC],
      [p0.x - offC, p0.z + offC],
      [p0.x + offC, p0.z + offC],
      [p0.x - offC, p0.z - offC],
      [p0.x, p0.z - offC * 1.35],
      [p0.x + offC * 1.35, p0.z],
    ];
    for (const [tx, tz] of cocoaCandidates) {
      if (Math.abs(tx) > ROAD_BOUND_LIMIT - 2.5 || Math.abs(tz) > ROAD_BOUND_LIMIT - 2.5) continue;
      let ok = true;
      for (const b of map.buildings) {
        if (Math.abs(tx - b.x) < b.w * 0.5 + 2.6 && Math.abs(tz - b.z) < b.d * 0.5 + 2.6) {
          ok = false;
          break;
        }
      }
      if (Math.hypot(tx - map.garagePad.x, tz - map.garagePad.z) < 6) ok = false;
      if (ok) {
        cx = tx;
        cz = tz;
        break;
      }
    }
    this.cocoaX = cx;
    this.cocoaZ = cz;
    const cocoa = createHotCocoaStandMesh();
    cocoa.position.set(cx, 0, cz);
    cocoa.rotation.y = Math.atan2(p0.x - cx, p0.z - cz);
    this.extrasGroup.add(cocoa);
    this.cocoaStandMesh = cocoa;
    this.cocoaVisited = false;
    this.cocoaCooldown = 0;

    // 4. Spawn 4–8 glossy black-ice patches along village roads for playful drifting hazards
    const iceCount = Math.min(8, Math.max(4, 3 + Math.floor(this.save.stormLevel / 2)));
    for (let i = 0; i < iceCount && map.roads.length > 0; i++) {
      const road = map.roads[(i * 2 + 1) % map.roads.length];
      const axisX = road.w >= road.d;
      const offset = ((i % 3) - 1) * (axisX ? Math.min(6, road.w * 0.28) : Math.min(6, road.d * 0.28));
      const ix = axisX ? road.cx + offset : road.cx;
      const iz = axisX ? road.cz : road.cz + offset;
      // Skip directly on top of the garage apron or spawn
      if (
        Math.hypot(ix - map.garagePad.x, iz - map.garagePad.z) < 6 ||
        Math.hypot(ix - map.truckSpawn.x, iz - map.truckSpawn.z) < 5
      ) {
        continue;
      }
      const rx = axisX ? 3.2 : 2.2;
      const rz = axisX ? 2.2 : 3.2;
      const mesh = createIcePatchMesh(rx, rz);
      mesh.position.set(ix, 0, iz);
      this.iceGroup.add(mesh);
      this.icePatches.push({ mesh, x: ix, z: iz, rx, rz, rotY: 0 });
    }

    // 5. Spawn initial Towing Job (stalled car) & Express Delivery Job (parcel crate)
    this.spawnVillageJobs(map);
  }

  private spawnVillageJobs(map: TownMap): void {
    // Clear previous job meshes cleanly
    while (this.jobsGroup.children.length > 0) {
      const child = this.jobsGroup.children[0];
      this.disposeObjectTree(child);
      this.jobsGroup.remove(child);
    }
    this.towJob = null;
    this.deliveryJob = null;
    this.towCableLine.visible = false;

    const eligible = map.buildings.filter(
      (b) =>
        b.kind !== 'clocktower' &&
        b.kind !== 'lighthouse' &&
        b.kind !== 'windmill' &&
        b.kind !== 'garage',
    );

    // Tow Job: pick a road spot reasonably far from Garage apron
    let bestRoad = map.roads[0];
    let bestDist = -1;
    for (const r of map.roads) {
      const d = Math.hypot(r.cx - map.garagePad.x, r.cz - map.garagePad.z);
      if (d > bestDist) {
        bestDist = d;
        bestRoad = r;
      }
    }
    if (bestRoad) {
      const axisX = bestRoad.w >= bestRoad.d;
      const tx = bestRoad.cx + (axisX ? 3.2 : 0);
      const tz = bestRoad.cz + (axisX ? 0 : 3.2);
      const tMesh = createTowTargetMesh('#8E64A8');
      tMesh.position.set(tx, 0, tz);
      const heading = axisX ? Math.PI / 2 : 0;
      tMesh.rotation.y = heading;
      this.jobsGroup.add(tMesh);
      this.towJob = {
        mesh: tMesh,
        x: tx,
        z: tz,
        heading,
        hitched: false,
        active: true,
        phase: Math.random() * Math.PI * 2,
      };
    }

    // Express Delivery Job: pick two separated village buildings
    if (eligible.length >= 2) {
      const offset = (this.jobsCompleted * 2) % eligible.length;
      const pickB = eligible[offset];
      const dropB = eligible[(offset + Math.floor(eligible.length / 2)) % eligible.length];
      const px = pickB.x + Math.sin(pickB.rotY) * (pickB.d * 0.5 + 2.8);
      const pz = pickB.z + Math.cos(pickB.rotY) * (pickB.d * 0.5 + 2.8);
      const dx = dropB.x + Math.sin(dropB.rotY) * (dropB.d * 0.5 + 2.8);
      const dz = dropB.z + Math.cos(dropB.rotY) * (dropB.d * 0.5 + 2.8);
      const crateMesh = createDeliveryCrateMesh();
      crateMesh.position.set(px, 0, pz);
      const zoneMesh = createDeliveryZoneMesh();
      zoneMesh.position.set(dx, 0, dz);
      zoneMesh.visible = false;
      this.jobsGroup.add(crateMesh, zoneMesh);
      this.deliveryJob = {
        crateMesh,
        zoneMesh,
        pickupX: px,
        pickupZ: pz,
        dropX: dx,
        dropZ: dz,
        carrying: false,
        active: true,
        timeLeft: 35,
        phase: 0,
      };
    }
  }

  public startGame(): void {
    this.audio.unlock();
    if (this.mode === 'title') {
      this.mode = 'playing';
      if (this.playMode === 'shift') {
        this.beginMorningHomePhase();
      }
      this.emitSnapshot();
    } else if (
      this.mode === 'paused' ||
      this.mode === 'shop' ||
      this.mode === 'quests' ||
      this.mode === 'settings' ||
      this.mode === 'shiftComplete'
    ) {
      this.mode = 'playing';
      this.emitSnapshot();
    }
  }

  public setMode(next: GameMode): void {
    this.audio.unlock();
    if (next === 'playing' || next === 'paused' || next === 'shop' || next === 'quests') {
      this.mode = next;
      this.held.clear();
      this.emitSnapshot();
    }
  }

  public toggleShop(): void {
    this.audio.unlock();
    if (this.mode === 'playing' || this.mode === 'paused' || this.mode === 'quests' || this.mode === 'shiftComplete') {
      if (this.mode === 'playing') this.bankCombo();
      this.mode = 'shop';
      this.held.clear();
      this.garageFocusAngle = 'auto';
      this.garageAutoOrbit = true;
      this.garageZoom = 1.0;
      this.garageSpinAngle = Math.PI * 0.5 - this.heading - 0.55;
      this.garageUserSpinVel = 0;
      this.clearGaragePreview();
    } else if (this.mode === 'shop') {
      this.clearGaragePreview();
      this.mode = 'playing';
    }
    this.emitSnapshot();
  }

  public toggleQuests(): void {
    this.audio.unlock();
    this.ensureTodayQuests();
    if (this.mode === 'quests') {
      this.mode = this.modeBeforeQuests;
    } else {
      if (this.mode === 'playing') this.bankCombo();
      this.modeBeforeQuests = this.mode === 'shop' ? 'playing' : this.mode;
      this.mode = 'quests';
      this.held.clear();
    }
    this.emitSnapshot();
  }

  public toggleSettings(): void {
    this.audio.unlock();
    if (this.mode === 'settings') {
      this.mode = this.modeBeforeSettings;
    } else {
      if (this.mode === 'playing') this.bankCombo();
      this.modeBeforeSettings = this.mode === 'shop' ? 'playing' : this.mode;
      this.mode = 'settings';
      this.held.clear();
    }
    this.emitSnapshot();
  }

  public toggleAchievements(): void {
    this.audio.unlock();
    if (this.mode === 'achievements') {
      this.mode = this.modeBeforeAchievements;
    } else {
      if (this.mode === 'playing') this.bankCombo();
      this.modeBeforeAchievements = this.mode === 'shop' ? 'playing' : this.mode;
      this.mode = 'achievements';
      this.held.clear();
    }
    this.emitSnapshot();
  }

  public toggleLeaderboard(): void {
    this.audio.unlock();
    if (this.mode === 'leaderboard') {
      this.mode = this.modeBeforeLeaderboard;
    } else {
      if (this.mode === 'playing') this.bankCombo();
      this.modeBeforeLeaderboard = this.mode === 'shop' ? 'playing' : this.mode;
      this.mode = 'leaderboard';
      this.held.clear();
    }
    this.emitSnapshot();
  }

  public getAchievementSnapshot(): AchievementState {
    return {
      metrics: { ...this.achievements.metrics },
      unlockedIds: [...this.achievements.unlockedIds],
    };
  }

  public setPlayMode(next: PlayMode): void {
    this.audio.unlock();
    if (this.playMode === next) return;
    this.playMode = next;
    if (next === 'zen') {
      this.windActive = false;
      this.squallActive = false;
    }
    if (this.mode !== 'title') {
      this.setupStorm(this.save.stormLevel, true, false);
      this.mode = 'playing';
    } else {
      this.timeRemainingSec =
        this.settings.difficulty === 'easy'
          ? 115
          : this.settings.difficulty === 'hard'
            ? 78
            : 92;
    }
    const label =
      next === 'zen' ? 'Mode Zen Santai' : next === 'timeAttack' ? 'Mode Time Attack' : 'Mode Shift Badai';
    this.spawnPopup(label, this.truckX, 2.9, this.truckZ, '#FFD452', 'md');
    this.emitSnapshot();
  }

  public restartCurrentMode(): void {
    this.audio.unlock();
    this.setupStorm(this.save.stormLevel, true, false);
    this.mode = 'playing';
    if (this.playMode === 'shift') {
      this.beginMorningHomePhase();
    }
    this.held.clear();
    this.emitSnapshot();
  }

  public spinGaragePreview(deltaRad: number): void {
    this.garageFocusAngle = 'auto';
    this.garageSpinAngle += deltaRad;
    this.garageUserSpinVel = deltaRad * 2.5;
  }

  public setGarageCamera(opts: {
    angle?: GarageCameraAngle;
    zoomDelta?: number;
    zoomReset?: boolean;
    toggleSpin?: boolean;
  }): void {
    if (opts.angle) {
      this.garageFocusAngle = opts.angle;
      if (opts.angle === 'wheels') {
        this.garageZoom = 0.84;
      } else if (opts.angle === 'auto') {
        this.garageZoom = 1.0;
      }
    }
    if (opts.zoomDelta !== undefined) {
      this.garageZoom = THREE.MathUtils.clamp(this.garageZoom + opts.zoomDelta, 0.68, 1.45);
    }
    if (opts.zoomReset) {
      this.garageZoom = 1.0;
      this.garageFocusAngle = 'auto';
      this.garageAutoOrbit = true;
    }
    if (opts.toggleSpin) {
      this.garageAutoOrbit = !this.garageAutoOrbit;
      if (this.garageAutoOrbit) this.garageFocusAngle = 'auto';
    }
    this.forceRenderNext = true;
  }

  public getGarageCameraState(): { autoOrbit: boolean; focusAngle: GarageCameraAngle; zoom: number } {
    return {
      autoOrbit: this.garageAutoOrbit,
      focusAngle: this.garageFocusAngle,
      zoom: this.garageZoom,
    };
  }

  private applyActiveGarageVisuals(): void {
    const activePaint = this.previewPaintId ?? this.save.paintId;
    const activeVehicle = this.previewVehicleId ?? this.fleet.vehicleId;
    const activeAcc = this.previewAccessoryId ?? this.fleet.accessoryId;
    this.truck.applyUpgrades(this.save.upgrades, activePaint);
    this.truck.applyFleet(activeVehicle, activeAcc);
    this.forceRenderNext = true;
  }

  public clearGaragePreview(): void {
    this.previewVehicleId = null;
    this.previewPaintId = null;
    this.previewAccessoryId = null;
    this.applyActiveGarageVisuals();
  }

  public previewGarageItem(opts: {
    vehicleId?: VehicleId | null;
    paintId?: string | null;
    accessoryId?: AccessoryId | null;
  }): void {
    if (opts.vehicleId !== undefined) this.previewVehicleId = opts.vehicleId;
    if (opts.paintId !== undefined) this.previewPaintId = opts.paintId;
    if (opts.accessoryId !== undefined) this.previewAccessoryId = opts.accessoryId;
    this.applyActiveGarageVisuals();
  }

  public triggerGarageHornTest(): void {
    this.playHorn();
    this.forceRenderNext = true;
  }

  private recordAchievement(metric: AchievementMetric, value: number, isAbsoluteMax = false): void {
    if (value <= 0) return;
    const prev = this.achievements.metrics[metric] ?? 0;
    const next = isAbsoluteMax ? Math.max(prev, Math.floor(value)) : prev + Math.floor(value);
    if (next <= prev) return;
    this.achievements.metrics[metric] = next;

    let unlockedAny = false;
    for (let i = 0; i < ACHIEVEMENT_DEFS.length; i++) {
      const def = ACHIEVEMENT_DEFS[i];
      if (def.metric !== metric) continue;
      if (this.achievements.unlockedIds.includes(def.id)) continue;
      if (next >= def.target) {
        this.achievements.unlockedIds.push(def.id);
        this.grantCoins(def.reward, false);
        unlockedAny = true;
        this.spawnPopup(`LENCANA: ${def.title} +$${def.reward}!`, this.truckX, 3.35, this.truckZ, def.color, 'lg');
      }
    }

    writeAchievementState(this.achievements);
    if (unlockedAny) {
      this.persistSave(true);
      this.audio.playShiftComplete();
      this.vibrate([16, 30, 22]);
      this.burstParticles(this.truckX, 2.0, this.truckZ, 24, 'gold', 5.8);
      this.emitSnapshot();
    }
  }

  public getSettingsSnapshot(): GameSettings {
    return { ...this.settings };
  }

  public updateSettings(partial: Partial<GameSettings>): void {
    const prevDifficulty = this.settings.difficulty;
    const prevMapPreset = this.settings.mapPreset;
    const nextSettings = { ...this.settings, ...partial };
    if (partial.minimapMode !== undefined) {
      nextSettings.showMinimap = partial.minimapMode !== 'hidden';
    } else if (partial.showMinimap !== undefined) {
      nextSettings.minimapMode = partial.showMinimap ? 'always' : 'hidden';
    }
    this.settings = nextSettings;
    writeSettings(this.settings);
    this.audio.setVolumes(this.settings.masterVolume, this.settings.sfxVolume);
    this.radio.setState(
      this.settings.radioEnabled,
      this.settings.radioStationId,
      this.settings.radioVolume,
    );
    if (partial.quality !== undefined) {
      this.adaptiveScale = 1.0;
      this.avgFrameMs = 16.6;
      this.slowFrameTimeAccum = 0;
      this.fastFrameTimeAccum = 0;
    }
    this.applyQualitySetting();
    this.snowfallGeo.setDrawRange(0, this.getEffectiveSnowfallCount(this.save.stormLevel));

    if (partial.mapPreset && partial.mapPreset !== prevMapPreset) {
      void this.rebuildMapWithLoading({
        level: this.save.stormLevel,
        resetTruck: true,
        popupText: undefined,
      }).then(() => {
        if (!this.disposed) {
          this.spawnPopup(this.currentMap.biomeLabel, this.truckX, 3.0, this.truckZ, '#FFE184', 'lg');
        }
      });
    } else if (partial.difficulty && partial.difficulty !== prevDifficulty) {
      // Re-apply snow depth, drifts & target cleanly on the same village layout
      this.setupStorm(this.save.stormLevel, false, false);
      const label = DIFFICULTY_CONFIGS[this.settings.difficulty].label;
      this.spawnPopup(`Kesulitan: ${label}`, this.truckX, 2.9, this.truckZ, '#FFD452', 'md');
    }

    this.emitSnapshot();
  }

  public setDifficulty(difficulty: DifficultyMode): void {
    this.audio.unlock();
    if (this.settings.difficulty === difficulty) return;
    this.updateSettings({ difficulty });
  }

  public toggleCameraView(): void {
    const next: CameraViewMode = this.settings.cameraView === 'fpv' ? 'iso' : 'fpv';
    this.updateSettings({ cameraView: next });
    const label = next === 'fpv' ? 'Mode Kabin (FPV)' : 'Mode Isometrik';
    this.spawnPopup(label, this.truckX, 2.8, this.truckZ, '#C8E6FF', 'sm');
  }

  public toggleRadio(): void {
    this.audio.unlock();
    this.updateSettings({ radioEnabled: !this.settings.radioEnabled });
  }

  public selectRadioStation(stationId: string): void {
    this.audio.unlock();
    this.updateSettings({ radioStationId: stationId, radioEnabled: true });
  }

  public nextRadioStation(): void {
    this.audio.unlock();
    const idx = RADIO_STATIONS.findIndex((s) => s.id === this.settings.radioStationId);
    const next = RADIO_STATIONS[(idx + 1) % RADIO_STATIONS.length];
    this.updateSettings({ radioStationId: next.id, radioEnabled: true });
  }

  public prevRadioStation(): void {
    this.audio.unlock();
    const idx = RADIO_STATIONS.findIndex((s) => s.id === this.settings.radioStationId);
    const prev = RADIO_STATIONS[(idx - 1 + RADIO_STATIONS.length) % RADIO_STATIONS.length];
    this.updateSettings({ radioStationId: prev.id, radioEnabled: true });
  }

  public setRadioVolume(volume: number): void {
    this.audio.unlock();
    this.updateSettings({ radioVolume: Math.max(0, Math.min(1, volume)) });
  }

  public cycleCameraZoom(): void {
    if (this.settings.cameraView === 'fpv') {
      this.toggleCameraView();
      return;
    }
    const order: CameraZoomMode[] = ['close', 'normal', 'far'];
    const idx = order.indexOf(this.settings.cameraZoom);
    const next = order[(idx + 1) % order.length];
    this.updateSettings({ cameraZoom: next });
    const label = next === 'close' ? 'Kamera Dekat' : next === 'far' ? 'Kamera Jauh' : 'Kamera Normal';
    this.spawnPopup(label, this.truckX, 2.8, this.truckZ, '#C8E6FF', 'sm');
  }

  public playAudioPreview(): void {
    this.audio.playAudioPreview();
  }

  public playHorn(): void {
    this.audio.unlock();
    const lang = this.settings.language;
    const ax = this.onFoot ? this.playerX : this.truckX;
    const az = this.onFoot ? this.playerZ : this.truckZ;
    if (this.onFoot) {
      this.audio.playComboTick(3);
      this.vibrate(10);
      this.spawnPopup(t(lang, 'greetPopup'), this.playerX, 2.35, this.playerZ, '#FFE4A8', 'sm');
    } else {
      this.audio.playHorn();
      this.vibrate(12);
      this.spawnPopup('HONK!', this.truckX, 2.6, this.truckZ, '#FFE4A8', 'sm');
    }
    // Playfully wobble nearby snowmen with a cozy snow puff!
    for (let i = 0; i < this.snowmen.length; i++) {
      const sm = this.snowmen[i];
      if (Math.hypot(ax - sm.x, az - sm.z) < 10) {
        sm.wobbleVel = (Math.random() > 0.5 ? 1 : -1) * 5.2;
        this.burstParticles(sm.x, 1.4, sm.z, 5, 'snow', 2.2);
      }
    }
    // Make nearby villagers wave & cheer enthusiastically!
    for (let i = 0; i < this.villagers.length; i++) {
      const v = this.villagers[i];
      if (Math.hypot(ax - v.x, az - v.z) < 14) {
        v.cheerTimer = 3.2;
      }
    }
  }

  public toggleOnFoot(): void {
    if (this.mode !== 'playing') return;
    this.audio.unlock();
    const lang = this.settings.language;
    if (!this.onFoot) {
      // Exit truck safely on driver's left side
      const rightX = Math.cos(this.heading);
      const rightZ = -Math.sin(this.heading);
      let sx = this.truckX - rightX * 2.45;
      let sz = this.truckZ - rightZ * 2.45;
      const safe = this.clampToWorldObstacles(sx, sz, 0.55);
      // If left side is squeezed right against a wall, try the right side
      if (Math.hypot(safe.x - this.truckX, safe.z - this.truckZ) < 1.35) {
        const alt = this.clampToWorldObstacles(this.truckX + rightX * 2.45, this.truckZ + rightZ * 2.45, 0.55);
        sx = alt.x;
        sz = alt.z;
      } else {
        sx = safe.x;
        sz = safe.z;
      }
      this.onFoot = true;
      this.playerX = sx;
      this.playerZ = sz;
      this.playerHeading = this.heading;
      this.resetOnFootCamera(this.playerHeading);
      this.playerVelX = 0;
      this.playerVelZ = 0;
      this.playerWalkPhase = 0;
      this.velX = 0;
      this.velZ = 0;
      this.isDrifting = false;
      this.isTurboActive = false;
      this.nearTruck = true;
      this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
      this.playerRig.root.rotation.y = this.playerHeading;
      this.playerRig.root.visible = true;
      this.parkedTruckMarker.position.set(this.truckX, 0, this.truckZ);
      this.parkedTruckMarker.visible = true;
      this.audio.playComboTick(2);
      this.vibrate(14);
      this.spawnPopup(t(lang, 'onFootLabel'), this.playerX, 2.4, this.playerZ, '#A6E1FA', 'sm');
    } else {
      this.onFoot = false;
      this.onFootCamPointerId = null;
      this.playerVelX = 0;
      this.playerVelZ = 0;
      this.nearTruck = false;
      this.playerRig.root.visible = false;
      this.parkedTruckMarker.visible = false;
      this.audio.playComboTick(4);
      this.vibrate(14);
      this.spawnPopup(t(lang, 'parkedTruck'), this.truckX, 2.8, this.truckZ, '#FFD452', 'sm');
      if (this.playMode === 'shift' && this.storyPhase === 'morning_home') {
        this.storyPhase = 'commute';
        this.storyHomeSpot = null;
        this.storyMorningStartX = this.truckX;
        this.storyMorningStartZ = this.truckZ;
        this.spawnPopup(
          lang === 'en' ? 'Heading out to work!' : 'Berangkat kerja!',
          this.truckX,
          3.3,
          this.truckZ,
          '#FFD452',
          'md',
        );
      }
    }
    this.nearestScanTimer = 0;
    this.emitSnapshot();
  }

  public setShovelHeld(held: boolean): void {
    this.shovelHeld = held;
    if (held && this.mode === 'playing' && this.onFoot && !this.storyDialogue && !this.storyHomeSpot) {
      this.shovelSnowManual();
    }
  }

  public setPlayerAppearance(appearance: PlayerAppearance): void {
    this.playerAppearance = { ...appearance };
    this.playerRig.applyAppearance(this.playerAppearance);
    this.forceRenderNext = true;
  }

  public setCoopClient(client: CoopClient | null): void {
    this.coopClient = client;
  }

  public clearCoopSession(): void {
    this.coopSeedOverride = null;
    for (const actor of this.remoteActors.values()) {
      this.scene.remove(actor.truck.root);
      this.scene.remove(actor.player.root);
      this.disposeObjectTree(actor.truck.root);
      this.disposeObjectTree(actor.player.root);
    }
    this.remoteActors.clear();
  }

  public syncRemotePlayers(players: CoopRemotePlayer[], localId: string | null): void {
    const keepIds = new Set<string>();
    for (const p of players) {
      if (localId && p.id === localId) continue;
      keepIds.add(p.id);
      let actor = this.remoteActors.get(p.id);
      if (!actor) {
        const truck = createSnowplowTruck(this.textures);
        const vehId = (p.vehicleId === 'atv' ||
          p.vehicleId === 'titan' ||
          p.vehicleId === 'blower' ||
          p.vehicleId === 'bulldozer'
          ? p.vehicleId
          : 'utility') as VehicleId;
        truck.applyUpgrades(DEFAULT_SAVE.upgrades, p.paintId || 'amber');
        truck.applyFleet(vehId, 'none');
        truck.root.position.set(p.x, 0, p.z);
        truck.root.rotation.y = p.heading;
        truck.root.visible = !p.onFoot;
        this.scene.add(truck.root);

        const player = createPlayerCharacter(p.appearance);
        player.root.position.set(p.x, 0, p.z);
        player.root.rotation.y = p.heading;
        player.root.visible = p.onFoot;
        this.scene.add(player.root);

        actor = {
          id: p.id,
          name: p.name,
          appearance: { ...p.appearance },
          truck,
          player,
          x: p.x,
          z: p.z,
          heading: p.heading,
          targetX: p.x,
          targetZ: p.z,
          targetHeading: p.heading,
          speed: p.speed,
          onFoot: p.onFoot,
          vehicleId: vehId,
          paintId: p.paintId || 'amber',
          shovelSwing: p.shovelSwing || 0,
          walkPhase: p.walkPhase || 0,
        };
        this.remoteActors.set(p.id, actor);
      } else {
        actor.name = p.name;
        actor.appearance = { ...p.appearance };
        actor.player.applyAppearance(p.appearance);
        if (actor.paintId !== p.paintId || actor.vehicleId !== p.vehicleId) {
          actor.paintId = p.paintId || 'amber';
          actor.vehicleId = (p.vehicleId === 'atv' ||
            p.vehicleId === 'titan' ||
            p.vehicleId === 'blower' ||
            p.vehicleId === 'bulldozer'
            ? p.vehicleId
            : 'utility') as VehicleId;
          actor.truck.applyUpgrades(DEFAULT_SAVE.upgrades, actor.paintId);
          actor.truck.applyFleet(actor.vehicleId as VehicleId, 'none');
        }
      }
    }

    for (const [id, actor] of this.remoteActors.entries()) {
      if (!keepIds.has(id)) {
        this.scene.remove(actor.truck.root);
        this.scene.remove(actor.player.root);
        this.disposeObjectTree(actor.truck.root);
        this.disposeObjectTree(actor.player.root);
        this.remoteActors.delete(id);
      }
    }
    this.forceRenderNext = true;
  }

  public updateRemotePlayerTarget(p: CoopRemotePlayer): void {
    const actor = this.remoteActors.get(p.id);
    if (!actor) {
      this.syncRemotePlayers([p], this.coopClient?.playerId ?? null);
      return;
    }
    actor.targetX = p.x;
    actor.targetZ = p.z;
    actor.targetHeading = p.heading;
    actor.speed = p.speed;
    actor.onFoot = p.onFoot;
    actor.shovelSwing = p.shovelSwing;
    actor.walkPhase = p.walkPhase;
    if (actor.paintId !== p.paintId || actor.vehicleId !== p.vehicleId) {
      actor.paintId = p.paintId || 'amber';
      actor.vehicleId = (p.vehicleId === 'atv' ||
        p.vehicleId === 'titan' ||
        p.vehicleId === 'blower' ||
        p.vehicleId === 'bulldozer'
        ? p.vehicleId
        : 'utility') as VehicleId;
      actor.truck.applyUpgrades(DEFAULT_SAVE.upgrades, actor.paintId);
      actor.truck.applyFleet(actor.vehicleId as VehicleId, 'none');
    }
  }

  public applyRemoteSnowClear(delta: CoopSnowDelta): void {
    // Never re-emit remote updates back to server
    this.snowSystem.clearCircle(delta.x, delta.z, delta.r, delta.dx, delta.dz, delta.s);
  }

  public replayCoopSnowLog(log: CoopSnowDelta[]): void {
    for (let i = 0; i < log.length; i++) {
      const d = log[i];
      this.snowSystem.clearCircle(d.x, d.z, d.r, d.dx, d.dz, d.s);
    }
    this.snowSystem.flushUpdates(true, 0.016, false);
  }

  public async startCoopMatch(opts: {
    playMode: PlayMode;
    mapPreset: MapPresetId;
    difficulty: DifficultyMode;
    stormLevel: number;
    players: CoopRemotePlayer[];
    localId: string | null;
    snowLog?: CoopSnowDelta[];
  }): Promise<void> {
    this.audio.unlock();
    this.coopSeedOverride = 0; // Deterministic shared town seed across all co-op peers
    this.storyDialogue = null;
    this.storyHomeSpot = null;
    this.playMode = opts.playMode;
    this.settings = {
      ...this.settings,
      mapPreset: opts.mapPreset,
      difficulty: opts.difficulty,
    };
    writeSettings(this.settings);
    this.save.stormLevel = Math.max(1, opts.stormLevel);
    await this.rebuildMapWithLoading({
      level: this.save.stormLevel,
      resetTruck: true,
      nextMode: 'playing',
      popupText: `${t(this.settings.language, 'coopRoomActive')}!`,
      popupColor: '#38BDF8',
      popupSize: 'lg',
    });
    if (opts.snowLog && opts.snowLog.length > 0) {
      this.replayCoopSnowLog(opts.snowLog);
    }
    this.syncRemotePlayers(opts.players, opts.localId);
    this.emitSnapshot();
  }

  public async applyCoopStormReset(opts: {
    stormLevel: number;
    mapPreset: MapPresetId;
    players: CoopRemotePlayer[];
    localId: string | null;
  }): Promise<void> {
    this.coopSeedOverride = 0;
    this.storyDialogue = null;
    this.storyHomeSpot = null;
    this.settings = {
      ...this.settings,
      mapPreset: opts.mapPreset,
    };
    writeSettings(this.settings);
    this.save.stormLevel = Math.max(1, opts.stormLevel);
    await this.rebuildMapWithLoading({
      level: this.save.stormLevel,
      resetTruck: true,
      nextMode: 'playing',
      popupText: `Storm ${this.save.stormLevel}!`,
      popupColor: '#FFE184',
      popupSize: 'lg',
    });
    this.syncRemotePlayers(opts.players, opts.localId);
    this.emitSnapshot();
  }

  private clearSnowSync(
    x: number,
    z: number,
    radius: number,
    dirX: number,
    dirZ: number,
    spray: boolean,
  ) {
    const res = this.snowSystem.clearCircle(x, z, radius, dirX, dirZ, spray);
    if (this.coopClient?.room && (res.clearedAmount > 0.015 || res.clearedCells > 0)) {
      this.coopClient.sendSnowClear({ x, z, r: radius, dx: dirX, dz: dirZ, s: spray });
    }
    return res;
  }

  public shovelSnowManual(): void {
    if (this.mode !== 'playing' || !this.onFoot || this.shovelCooldown > 0) return;
    this.audio.unlock();
    this.shovelCooldown = 0.36;
    this.onFootShovelSwing = 1.65;
    const pFwdX = Math.sin(this.playerHeading);
    const pFwdZ = Math.cos(this.playerHeading);
    const shovelX = this.playerX + pFwdX * 1.25;
    const shovelZ = this.playerZ + pFwdZ * 1.25;
    const cleared = this.clearSnowSync(shovelX, shovelZ, 1.95, pFwdZ, -pFwdX, true);
    const storm = getStormConfig(this.save.stormLevel);

    this.audio.playComboTick(1);
    this.vibrate(12);

    const burstCount = cleared.clearedAmount > 0.04 ? 10 : 5;
    for (let i = 0; i < burstCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.1 + Math.random() * 2.0;
      this.spawnParticle(
        shovelX + (Math.random() - 0.5) * 0.7,
        0.3,
        shovelZ + (Math.random() - 0.5) * 0.7,
        Math.cos(ang) * spd + pFwdX * 1.2,
        1.9 + Math.random() * 1.3,
        Math.sin(ang) * spd + pFwdZ * 1.2,
        0.42 + Math.random() * 0.18,
        0.5 + Math.random() * 0.25,
        'snow',
      );
    }

    if (cleared.clearedAmount > 0.06) {
      const reward = Math.max(1, Math.round(cleared.clearedAmount * 0.55 * storm.coinMultiplier));
      this.awardShiftCoins(reward, false);
      this.spawnPopup(`+$${reward}`, shovelX, 1.9, shovelZ, '#A6E1FA', 'sm');
    }
    if (cleared.clearedCells > 0) {
      const sqmDelta = cleared.clearedCells * CELL_AREA_SQM;
      this.dailyAreaAccum += sqmDelta;
      if (this.dailyAreaAccum >= 1) {
        const sqM = Math.floor(this.dailyAreaAccum);
        this.dailyAreaAccum -= sqM;
        this.recordQuestProgress('areaSqM', sqM);
      }
      this.achAreaAccum += sqmDelta;
      if (this.achAreaAccum >= 5) {
        const step = Math.floor(this.achAreaAccum / 5) * 5;
        this.achAreaAccum -= step;
        this.recordAchievement('areaSqM', step);
      }
    }

    // Extra progress on dedicated on-foot sidewalk shoveling missions!
    this.advanceSidewalkMissions(0.42, shovelX, shovelZ);

    // Clear nearby fallen tree / stalled car manually on foot!
    for (let i = 0; i < this.roadObstacles.length; i++) {
      const ob = this.roadObstacles[i];
      if (ob.cleared) continue;
      if (Math.hypot(this.playerX - ob.x, this.playerZ - ob.z) <= 3.3) {
        ob.progress = Math.min(1, ob.progress + 0.55);
        this.burstParticles(ob.x, 0.7, ob.z, 10, 'snow', 3.6);
        if (ob.progress >= 1) {
          this.completeRoadObstacleClear(ob, true);
        } else {
          this.spawnPopup(`${Math.round(ob.progress * 100)}%`, ob.x, 2.0, ob.z, '#FFD452', 'sm');
        }
        break;
      }
    }
  }

  private getStallReason(): TruckStallReason {
    if (this.truckCondition <= 0) return 'broken_down';
    if (this.truckFuel <= 0) return 'out_of_fuel';
    return 'none';
  }

  private getRawRefuelCost(): number {
    if (this.truckFuel >= 99.5) return 0;
    return Math.max(2, Math.ceil((100 - this.truckFuel) * 0.12));
  }

  private getRawRepairCost(): number {
    if (this.truckCondition >= 99.5) return 0;
    const rate = this.nearGarage ? 0.14 : 0.18;
    const minFee = this.nearGarage ? 3 : 4;
    return Math.max(minFee, Math.ceil((100 - this.truckCondition) * rate));
  }

  private isEmergencyServiceAvailable(): boolean {
    const rawRefuel = this.getRawRefuelCost();
    const rawRepair = this.getRawRepairCost();
    const fuelEmergency =
      this.truckFuel <= 0 &&
      (this.nearGarage ? this.save.coins < rawRefuel : this.save.coins < 5);
    const damageEmergency = this.truckCondition <= 0 && this.save.coins < rawRepair;
    return fuelEmergency || damageEmergency;
  }

  public refuelTruckManual(): void {
    if (this.mode !== 'playing' || !this.nearGarage) return;
    this.audio.unlock();
    const lang = this.settings.language;
    if (this.truckFuel >= 99.5) {
      this.spawnPopup(t(lang, 'refuelComplete'), this.truckX, 2.9, this.truckZ, '#68D391', 'sm');
      return;
    }

    const cost = this.getRawRefuelCost();
    if (this.save.coins >= cost) {
      this.save.coins -= cost;
      this.truckFuel = 100;
      this.lowFuelWarned = false;
      this.stalledWarned = false;
      this.persistSave(true);
      this.audio.playComboTick(4);
      this.vibrate(14);
      this.burstParticles(this.truckX, 1.2, this.truckZ, 10, 'gold', 3.4);
      this.spawnPopup(`${t(lang, 'refuelComplete')} (-$${cost})`, this.truckX, 2.9, this.truckZ, '#68D391', 'md');
      this.emitSnapshot();
      return;
    }

    if (this.truckFuel <= 0) {
      this.truckFuel = 30;
      this.lowFuelWarned = false;
      this.stalledWarned = false;
      this.audio.playComboTick(3);
      this.vibrate(14);
      this.burstParticles(this.truckX, 1.1, this.truckZ, 8, 'gold', 3.0);
      this.spawnPopup(t(lang, 'emergencyFuelApplied'), this.truckX, 2.9, this.truckZ, '#FFD452', 'md');
      this.emitSnapshot();
      return;
    }

    this.audio.playBump();
    this.vibrate(18);
    this.spawnPopup(`${t(lang, 'notEnoughCoins')} ($${cost})`, this.truckX, 2.9, this.truckZ, '#FF8A38', 'md');
  }

  public fuelCanAction(): void {
    if (this.mode !== 'playing' || !this.onFoot) return;
    this.audio.unlock();
    const lang = this.settings.language;
    if (!this.carryingFuelCan && this.nearFuelPump) {
      const canCost = 5;
      if (this.save.coins >= canCost) {
        this.save.coins -= canCost;
        this.emergencyFuelCan = false;
        this.persistSave(true);
        this.spawnPopup(`${t(lang, 'fuelCanLabel')} -$${canCost}`, this.playerX, 2.35, this.playerZ, '#FFD452', 'sm');
      } else if (this.truckFuel <= 0) {
        this.emergencyFuelCan = true;
        this.spawnPopup(t(lang, 'emergencyFree'), this.playerX, 2.35, this.playerZ, '#FFD452', 'sm');
      } else {
        this.audio.playBump();
        this.vibrate(18);
        this.spawnPopup(`${t(lang, 'notEnoughCoins')} ($${canCost})`, this.playerX, 2.35, this.playerZ, '#FF8A38', 'sm');
        return;
      }

      this.carryingFuelCan = true;
      if (this.fuelCanMesh) this.fuelCanMesh.visible = false;
      if (this.carriedFuelCanMesh) this.carriedFuelCanMesh.visible = true;
      this.audio.playComboTick(2);
      this.vibrate(14);
      this.emitSnapshot();
      return;
    }
    if (this.carryingFuelCan && this.nearTruck) {
      const addFuel = this.emergencyFuelCan ? 30 : 50;
      const wasEmergency = this.emergencyFuelCan;
      this.carryingFuelCan = false;
      this.emergencyFuelCan = false;
      if (this.fuelCanMesh) this.fuelCanMesh.visible = true;
      if (this.carriedFuelCanMesh) this.carriedFuelCanMesh.visible = false;
      this.truckFuel = Math.min(100, this.truckFuel + addFuel);
      this.lowFuelWarned = false;
      this.stalledWarned = false;
      this.onFootShovelSwing = 1.1;
      this.audio.playComboTick(4);
      this.vibrate(18);
      this.burstParticles(this.truckX, 1.15, this.truckZ, 10, 'gold', 3.5);
      this.spawnPopup(
        wasEmergency ? t(lang, 'emergencyFuelApplied') : t(lang, 'fuelPoured'),
        this.truckX,
        2.9,
        this.truckZ,
        wasEmergency ? '#FFD452' : '#68D391',
        'md',
      );
      this.emitSnapshot();
    }
  }

  private advanceSidewalkMissions(deltaProgress: number, px: number, pz: number): void {
    const lang = this.settings.language;
    for (let i = 0; i < this.sidewalkJobs.length; i++) {
      const sj = this.sidewalkJobs[i];
      if (sj.completed) continue;
      if (Math.hypot(px - sj.x, pz - sj.z) <= sj.radius + 0.75) {
        sj.progress = Math.min(1, sj.progress + deltaProgress);
        const rem = Math.max(0.05, 1 - sj.progress);
        for (let p = 0; p < sj.snowPiles.length; p++) {
          sj.snowPiles[p].scale.set(1.2 * rem, 0.46 * rem, 1.0 * rem);
        }
        if (sj.progress >= 1) {
          sj.completed = true;
          sj.group.visible = false;
          const storm = getStormConfig(this.save.stormLevel, this.settings.difficulty);
          const reward = Math.round(26 * storm.coinMultiplier);
          this.awardShiftCoins(reward, true);
          this.jobsCompleted += 1;
          this.shiftSidewalksDone += 1;
          this.audio.playBellPickup();
          this.vibrate([20, 35, 20]);
          this.burstParticles(sj.x, 0.7, sj.z, 16, 'gold', 4.4);
          this.spawnPopup(
            reward === 26 ? t(lang, 'sidewalkCleared') : `${t(lang, 'sidewalkLabel')} +$${reward}!`,
            sj.x,
            2.4,
            sj.z,
            '#A6E1FA',
            'lg',
          );
          this.emitSnapshot();
        }
      }
    }
  }

  public repairTruckManual(): void {
    if (
      this.mode !== 'playing' ||
      (!(this.onFoot && this.nearTruck) && !this.nearGarage) ||
      this.repairCooldown > 0
    ) {
      return;
    }
    this.audio.unlock();
    const lang = this.settings.language;
    this.repairCooldown = 0.55;
    if (this.onFoot) this.onFootShovelSwing = 1.25;

    const prev = this.truckCondition;
    if (prev >= 99.5) {
      this.audio.playComboTick(3);
      this.spawnPopup(t(lang, 'truckFixed'), this.truckX, 2.8, this.truckZ, '#68D391', 'sm');
      return;
    }

    const cost = this.getRawRepairCost();
    let isEmergency = false;
    if (this.save.coins >= cost) {
      this.save.coins -= cost;
      this.truckCondition = 100;
      this.lowDamageWarned = false;
      this.stalledWarned = false;
      this.persistSave(true);
    } else if (this.truckCondition <= 0) {
      isEmergency = true;
      this.truckCondition = 30;
      this.stalledWarned = false;
    } else {
      this.audio.playBump();
      this.vibrate(18);
      this.spawnPopup(`${t(lang, 'notEnoughCoins')} ($${cost})`, this.truckX, 2.8, this.truckZ, '#FF8A38', 'md');
      return;
    }

    this.truckSteamAccum = 0;
    this.audio.playComboTick(4);
    this.vibrate(18);

    const hoodX = this.truckX + Math.sin(this.heading) * 1.3;
    const hoodZ = this.truckZ + Math.cos(this.heading) * 1.3;
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      this.spawnParticle(
        hoodX + (Math.random() - 0.5) * 0.6,
        1.15,
        hoodZ + (Math.random() - 0.5) * 0.6,
        Math.cos(ang) * (1.2 + Math.random() * 1.0),
        1.5 + Math.random() * 1.2,
        Math.sin(ang) * (1.2 + Math.random() * 1.0),
        0.55,
        0.52,
        'gold',
      );
    }

    this.spawnPopup(
      isEmergency ? t(lang, 'emergencyRepairApplied') : `${t(lang, 'truckFixed')} (-$${cost})`,
      this.truckX,
      2.85,
      this.truckZ,
      isEmergency ? '#FFD452' : '#68D391',
      'md',
    );
    this.emitSnapshot();
  }

  public buyOrSelectVehicle(id: VehicleId): boolean {
    this.audio.unlock();
    const def = VEHICLE_DEFS.find((v) => v.id === id);
    if (!def) return false;
    if (!this.fleet.unlockedVehicles.includes(id)) {
      if (this.save.coins < def.cost) return false;
      this.save.coins -= def.cost;
      this.fleet.unlockedVehicles.push(id);
    }
    this.fleet.vehicleId = id;
    this.previewVehicleId = null;
    writeFleetState(this.fleet);
    this.persistSave(true);
    this.applyActiveGarageVisuals();
    this.recordAchievement('vehiclesOwned', this.fleet.unlockedVehicles.length, true);
    this.audio.playUpgradeBuy();
    this.vibrate([14, 24, 14]);
    this.spawnPopup(def.name, this.truckX, 2.8, this.truckZ, '#FFD452', 'md');
    this.emitSnapshot();
    return true;
  }

  public buyOrSelectAccessory(id: AccessoryId): boolean {
    this.audio.unlock();
    const def = ACCESSORY_DEFS.find((a) => a.id === id);
    if (!def) return false;
    if (!this.fleet.unlockedAccessories.includes(id)) {
      if (this.save.coins < def.cost) return false;
      this.save.coins -= def.cost;
      this.fleet.unlockedAccessories.push(id);
    }
    this.fleet.accessoryId = id;
    this.previewAccessoryId = null;
    writeFleetState(this.fleet);
    this.persistSave(true);
    this.applyActiveGarageVisuals();
    this.recordAchievement('accessoriesOwned', this.fleet.unlockedAccessories.length, true);
    this.audio.playUpgradeBuy();
    this.vibrate([12, 20, 12]);
    this.spawnPopup(def.name, this.truckX, 2.8, this.truckZ, '#C8E6FF', 'sm');
    this.emitSnapshot();
    return true;
  }

  public setMinimapCanvas(canvas: HTMLCanvasElement | null): void {
    this.minimapCanvas = canvas;
    if (canvas && this.settings.showMinimap) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        this.snowSystem.drawMinimap(
          ctx,
          canvas.width,
          this.truckX,
          this.truckZ,
          this.heading,
          this.bells,
          this.npcCars,
          this.rescues,
          this.towJob,
          this.deliveryJob && this.deliveryJob.active
            ? {
                x: this.deliveryJob.carrying ? this.deliveryJob.dropX : this.deliveryJob.pickupX,
                z: this.deliveryJob.carrying ? this.deliveryJob.dropZ : this.deliveryJob.pickupZ,
                carrying: this.deliveryJob.carrying,
              }
            : null,
          this.roadObstacles,
        );
      }
    }
  }

  public startNewGame(resetDaily = false): void {
    this.audio.unlock();
    const preservedMuted = this.save.muted;
    this.save = {
      ...DEFAULT_SAVE,
      upgrades: { ...DEFAULT_SAVE.upgrades },
      unlockedPaints: [...DEFAULT_SAVE.unlockedPaints],
      muted: preservedMuted,
    };
    this.fleet = {
      ...DEFAULT_FLEET,
      unlockedVehicles: [...DEFAULT_FLEET.unlockedVehicles],
      unlockedAccessories: [...DEFAULT_FLEET.unlockedAccessories],
    };
    writeFleetState(this.fleet);
    this.mapSeedOffset += 1;
    writeMapSeedOffset(this.mapSeedOffset);
    this.persistSave(true);
    this.truck.applyUpgrades(this.save.upgrades, this.save.paintId);
    this.truck.applyFleet(this.fleet.vehicleId, this.fleet.accessoryId);

    if (resetDaily) {
      const today = getTodayDateKey();
      this.dailyState = createEmptyDailyState(today);
      this.dailyDefs = getDailyQuestsForDate(today);
      this.dailyAreaAccum = 0;
      this.dailyTurboAccum = 0;
      this.persistDaily(true);
    }

    this.held.clear();
    void this.rebuildMapWithLoading({
      level: 1,
      resetTruck: true,
      nextMode: 'playing',
      popupText: 'Peta Baru!',
      popupColor: '#FFE184',
      popupSize: 'lg',
    });
  }

  public regenerateCurrentMap(): void {
    this.audio.unlock();
    this.mapSeedOffset += 1;
    writeMapSeedOffset(this.mapSeedOffset);
    this.held.clear();
    void this.rebuildMapWithLoading({
      level: this.save.stormLevel,
      resetTruck: true,
      nextMode: 'playing',
    }).then(() => {
      if (!this.disposed) {
        this.spawnPopup(this.currentMap.archetypeLabel, this.truckX, 3.0, this.truckZ, '#FFE184', 'lg');
      }
    });
  }

  public togglePause(): void {
    if (this.mode === 'playing') {
      this.mode = 'paused';
      this.held.clear();
      this.clearTouchInput();
      this.audio.updateContinuous(false, 0, 0, 0, false);
    } else if (this.mode === 'paused') {
      this.mode = 'playing';
      this.audio.resume();
      this.radio.resume();
    } else if (this.mode === 'shop') {
      this.mode = 'playing';
    } else if (this.mode === 'quests') {
      this.mode = this.modeBeforeQuests;
    } else if (this.mode === 'achievements') {
      this.mode = this.modeBeforeAchievements;
    } else if (this.mode === 'settings') {
      this.mode = this.modeBeforeSettings;
    }
    this.emitSnapshot();
  }

  public returnToTitle(): void {
    this.bankCombo();
    this.held.clear();
    this.clearTouchInput();
    this.audio.updateContinuous(false, 0, 0, 0, false);
    this.audio.resume();
    this.radio.resume();
    this.persistSave(true);
    this.mode = 'title';
    this.emitSnapshot();
  }

  public getSaveSnapshot(): SaveData {
    return {
      ...this.save,
      upgrades: { ...this.save.upgrades },
      unlockedPaints: [...this.save.unlockedPaints],
      vehicleId: this.fleet.vehicleId,
      unlockedVehicles: [...this.fleet.unlockedVehicles],
      accessoryId: this.fleet.accessoryId,
      unlockedAccessories: [...this.fleet.unlockedAccessories],
    };
  }

  public applyCloudSave(data: SaveData): void {
    const prevStorm = this.save.stormLevel;
    this.save = {
      ...data,
      upgrades: { ...data.upgrades },
      unlockedPaints: [...data.unlockedPaints],
    };
    // Sync vehicle fleet & cosmetic accessories from cloud account
    if (Array.isArray(data.unlockedVehicles) && data.unlockedVehicles.length > 0) {
      const mergedV = Array.from(new Set<VehicleId>(['utility', ...this.fleet.unlockedVehicles, ...data.unlockedVehicles]));
      const nextV = data.vehicleId && mergedV.includes(data.vehicleId) ? data.vehicleId : this.fleet.vehicleId;
      this.fleet.unlockedVehicles = mergedV;
      this.fleet.vehicleId = mergedV.includes(nextV) ? nextV : 'utility';
    }
    if (Array.isArray(data.unlockedAccessories) && data.unlockedAccessories.length > 0) {
      const mergedA = Array.from(new Set<AccessoryId>(['none', ...this.fleet.unlockedAccessories, ...data.unlockedAccessories]));
      const nextA = data.accessoryId && mergedA.includes(data.accessoryId) ? data.accessoryId : this.fleet.accessoryId;
      this.fleet.unlockedAccessories = mergedA;
      this.fleet.accessoryId = mergedA.includes(nextA) ? nextA : 'none';
    }
    writeFleetState(this.fleet);
    writeSaveData(this.save);
    this.audio.setMuted(this.save.muted);
    this.truck.applyUpgrades(this.save.upgrades, this.save.paintId);
    this.truck.applyFleet(this.fleet.vehicleId, this.fleet.accessoryId);
    if (this.mode === 'title' && this.save.stormLevel !== prevStorm) {
      void this.rebuildMapWithLoading({
        level: this.save.stormLevel,
        resetTruck: true,
      });
    }
    this.emitSnapshot();
  }

  private persistSave(immediate = false): void {
    writeSaveData(this.save);
    this.onSaveChange?.(this.getSaveSnapshot(), immediate);
  }

  private ensureTodayQuests(): void {
    const today = getTodayDateKey();
    if (this.dailyState.dateKey !== today) {
      this.dailyState = createEmptyDailyState(today);
      this.dailyDefs = getDailyQuestsForDate(today);
      this.dailyAreaAccum = 0;
      this.dailyTurboAccum = 0;
      writeDailyQuestState(this.dailyState);
      this.onDailyChange?.(this.getDailySnapshot(), false);
    }
  }

  public getDailySnapshot(): DailyQuestState {
    this.ensureTodayQuests();
    return {
      dateKey: this.dailyState.dateKey,
      progress: [this.dailyState.progress[0], this.dailyState.progress[1], this.dailyState.progress[2]],
      claimed: [this.dailyState.claimed[0], this.dailyState.claimed[1], this.dailyState.claimed[2]],
      bonusClaimed: this.dailyState.bonusClaimed,
    };
  }

  public applyCloudDaily(state: DailyQuestState): void {
    const today = getTodayDateKey();
    if (state.dateKey !== today) return;
    this.dailyState = {
      dateKey: state.dateKey,
      progress: [state.progress[0], state.progress[1], state.progress[2]],
      claimed: [state.claimed[0], state.claimed[1], state.claimed[2]],
      bonusClaimed: state.bonusClaimed,
    };
    this.dailyDefs = getDailyQuestsForDate(today);
    writeDailyQuestState(this.dailyState);
    this.emitSnapshot();
  }

  private persistDaily(immediate = false): void {
    writeDailyQuestState(this.dailyState);
    this.onDailyChange?.(this.getDailySnapshot(), immediate);
  }

  private recordQuestProgress(metric: QuestMetric, value: number, isAbsoluteMax = false): void {
    if (value <= 0) return;
    this.ensureTodayQuests();
    let dirty = false;
    let newlyCompleted = false;

    for (let i = 0; i < 3; i++) {
      const def = this.dailyDefs[i];
      if (def.metric !== metric) continue;
      const prev = this.dailyState.progress[i];
      const next = isAbsoluteMax
        ? Math.min(100_000, Math.max(prev, Math.floor(value)))
        : Math.min(100_000, prev + Math.floor(value));
      if (next > prev) {
        this.dailyState.progress[i] = next;
        dirty = true;
        if (prev < def.target && next >= def.target) {
          newlyCompleted = true;
        }
      }
    }

    if (dirty) {
      if (newlyCompleted) {
        this.audio.playBellPickup();
        this.spawnPopup('QUEST COMPLETE!', this.truckX, 3.3, this.truckZ, '#FFD452', 'lg');
      }
      this.persistDaily(newlyCompleted);
      this.emitSnapshot();
    }
  }

  public claimQuest(index: number): boolean {
    this.audio.unlock();
    this.ensureTodayQuests();
    if (index < 0 || index > 2) return false;
    const def = this.dailyDefs[index];
    if (this.dailyState.claimed[index] || this.dailyState.progress[index] < def.target) {
      return false;
    }
    this.dailyState.claimed[index] = true;
    this.grantCoins(def.reward, false);
    this.persistSave(true);
    this.persistDaily(true);
    this.audio.playUpgradeBuy();
    this.burstParticles(this.truckX, 1.8, this.truckZ, 20, 'gold', 5.2);
    this.spawnPopup(`+$${def.reward} QUEST!`, this.truckX, 3.0, this.truckZ, '#FFD452', 'lg');
    this.emitSnapshot();
    return true;
  }

  public claimDailyBonus(): boolean {
    this.audio.unlock();
    this.ensureTodayQuests();
    const allClaimed =
      this.dailyState.claimed[0] && this.dailyState.claimed[1] && this.dailyState.claimed[2];
    if (!allClaimed || this.dailyState.bonusClaimed) return false;
    this.dailyState.bonusClaimed = true;
    this.grantCoins(DAILY_BONUS_REWARD, false);
    this.persistSave(true);
    this.persistDaily(true);
    this.audio.playShiftComplete();
    this.burstParticles(this.truckX, 2.0, this.truckZ, 32, 'gold', 6.4);
    this.spawnPopup(`+$${DAILY_BONUS_REWARD} BONUS!`, this.truckX, 3.3, this.truckZ, '#FFD452', 'lg');
    this.emitSnapshot();
    return true;
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.save.muted = !this.save.muted;
    this.audio.setMuted(this.save.muted);
    this.persistSave(true);
    this.emitSnapshot();
  }

  public respawnTruck(): void {
    this.onFoot = false;
    this.onFootCamPointerId = null;
    this.nearTruck = false;
    this.playerVelX = 0;
    this.playerVelZ = 0;
    this.playerRig.root.visible = false;
    this.parkedTruckMarker.visible = false;
    this.truckX = this.currentMap.truckSpawn.x;
    this.truckZ = this.currentMap.truckSpawn.z;
    this.heading = this.currentMap.truckSpawn.heading;
    this.velX = 0;
    this.velZ = 0;
    this.steerAngle = 0;
    this.bodyPitch = 0;
    this.bodyRoll = 0;
    this.truck.root.position.set(this.truckX, 0, this.truckZ);
    this.truck.root.rotation.y = this.heading;
  }

  public startNextStorm(): void {
    this.audio.unlock();
    this.save.stormLevel += 1;
    this.persistSave(true);
    if (this.coopClient?.room && this.coopClient.room.hostId === this.coopClient.playerId) {
      this.coopClient.sendSnowReset({
        stormLevel: this.save.stormLevel,
        mapPreset: this.settings.mapPreset,
      });
    }
    void this.rebuildMapWithLoading({
      level: this.save.stormLevel,
      resetTruck: true,
      nextMode: 'playing',
    }).then(() => {
      if (!this.disposed) {
        if (this.playMode === 'shift' && !this.coopClient?.room) {
          this.beginMorningHomePhase();
          this.emitSnapshot();
        } else {
          this.spawnPopup(
            `Storm ${this.save.stormLevel} · ${this.currentMap.archetypeLabel}!`,
            this.truckX,
            3.0,
            this.truckZ,
            '#FFE184',
            'lg',
          );
        }
      }
    });
  }

  public buyUpgrade(key: UpgradeKey): boolean {
    this.audio.unlock();
    const cur = this.save.upgrades[key];
    const cost = getNextUpgradeCost(key, cur);
    if (cost === null || this.save.coins < cost) return false;
    this.save.coins -= cost;
    this.save.upgrades[key] = cur + 1;
    this.persistSave(true);
    this.applyActiveGarageVisuals();
    this.audio.playUpgradeBuy();
    this.burstParticles(this.truckX, 1.4, this.truckZ, 18, 'gold', 5.2);
    this.emitSnapshot();
    return true;
  }

  public selectOrBuyPaint(paintId: string): boolean {
    this.audio.unlock();
    const paint = PAINT_JOBS.find((p) => p.id === paintId);
    if (!paint) return false;
    if (!this.save.unlockedPaints.includes(paintId)) {
      if (this.save.coins < paint.cost) return false;
      this.save.coins -= paint.cost;
      this.save.unlockedPaints.push(paintId);
      this.audio.playUpgradeBuy();
      this.burstParticles(this.truckX, 1.4, this.truckZ, 14, 'gold', 4.5);
    } else {
      this.audio.playComboTick(4);
    }
    this.save.paintId = paintId;
    this.previewPaintId = null;
    this.persistSave(true);
    this.applyActiveGarageVisuals();
    this.emitSnapshot();
    return true;
  }

  private hasAffordableUpgrade(): boolean {
    const keys: UpgradeKey[] = ['blade', 'engine', 'tires', 'salter', 'ram'];
    for (const k of keys) {
      const c = getNextUpgradeCost(k, this.save.upgrades[k] ?? 0);
      if (c !== null && this.save.coins >= c) return true;
    }
    return false;
  }

  private readonly handleResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private readonly handleKeyDown = (e: KeyboardEvent) => {
    if (this.isLoadingWorld) return;
    const code = e.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space' ||
      code === 'Tab'
    ) {
      e.preventDefault();
    }

    if (this.mode === 'title') {
      if (code === 'Enter' || code === 'Space') {
        this.startGame();
      } else if (code === 'KeyQ') {
        this.toggleQuests();
      }
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      this.togglePause();
      return;
    }
    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }
    if (code === 'KeyQ') {
      if (this.mode === 'playing' || this.mode === 'paused' || this.mode === 'quests' || this.mode === 'shiftComplete') {
        this.toggleQuests();
      }
      return;
    }
    if (code === 'KeyB' || code === 'Tab') {
      if (this.mode === 'playing' || this.mode === 'shop' || this.mode === 'shiftComplete') {
        this.toggleShop();
      }
      return;
    }
    if (code === 'KeyC' && this.mode === 'playing') {
      this.cycleCameraZoom();
      return;
    }
    if (code === 'KeyV' && this.mode === 'playing') {
      this.toggleCameraView();
      return;
    }
    if (code === 'KeyH' && this.mode === 'playing') {
      this.playHorn();
      return;
    }
    if (code === 'KeyF' && this.mode === 'playing') {
      this.toggleOnFoot();
      return;
    }
    if ((code === 'KeyE' || (code === 'Space' && this.onFoot)) && this.mode === 'playing') {
      this.held.add(code);
      if (this.storyDialogue) return;
      if (this.storyHomeSpot) {
        this.interactStorySpot();
        return;
      }
      if (this.onFoot) {
        this.shovelSnowManual();
        return;
      }
    }
    if (code === 'KeyG' && this.mode === 'playing') {
      if (this.onFoot && (this.nearFuelPump || (this.carryingFuelCan && this.nearTruck))) {
        this.fuelCanAction();
        return;
      }
      if (this.nearGarage) {
        this.refuelTruckManual();
        return;
      }
    }
    if (code === 'KeyR' && this.mode === 'playing') {
      if ((this.onFoot && this.nearTruck) || (this.nearGarage && this.truckCondition < 99.5)) {
        this.repairTruckManual();
      } else {
        this.respawnTruck();
        this.spawnPopup('Reset', this.truckX, 2.5, this.truckZ, '#FFFFFF', 'sm');
      }
      return;
    }

    if (this.mode === 'playing') {
      this.audio.unlock();
      if ((code === 'ShiftLeft' || code === 'ShiftRight') && !this.held.has(code) && this.turbo > 12) {
        this.audio.playTurboStart();
      }
      this.held.add(code);
    }
  };

  private readonly handleKeyUp = (e: KeyboardEvent) => {
    this.held.delete(e.code);
  };

  private readonly handleBlur = () => {
    this.held.clear();
    this.touchThrottle = 0;
    this.touchSteer = 0;
    this.touchDrift = false;
    this.touchTurbo = false;
    this.shovelHeld = false;
    this.onFootCamPointerId = null;
  };

  private resetOnFootCamera(heading: number): void {
    this.onFootCamYaw = heading;
    this.onFootCamPitch = 0.42;
    this.onFootFpvPitch = -0.06;
    this.onFootCamPointerId = null;
  }

  private readonly handleCanvasPointerDown = (e: PointerEvent) => {
    if (this.mode !== 'playing' || !this.onFoot || this.storyDialogue) return;
    if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return;
    if (this.onFootCamPointerId !== null) return;
    this.onFootCamPointerId = e.pointerId;
    this.onFootCamLastX = e.clientX;
    this.onFootCamLastY = e.clientY;
    try {
      this.renderer.domElement.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture errors on synthetic pointers
    }
  };

  private readonly handleCanvasPointerMove = (e: PointerEvent) => {
    if (this.onFootCamPointerId !== e.pointerId) return;
    if (this.mode !== 'playing' || !this.onFoot || this.storyDialogue) {
      this.onFootCamPointerId = null;
      return;
    }
    const dx = e.clientX - this.onFootCamLastX;
    const dy = e.clientY - this.onFootCamLastY;
    this.onFootCamLastX = e.clientX;
    this.onFootCamLastY = e.clientY;
    const sens = (e.pointerType === 'touch' ? 0.0068 : 0.0052) * (0.65 + this.settings.steerSensitivity * 0.35);
    if (this.settings.cameraView === 'fpv') {
      this.playerHeading -= dx * sens;
      this.onFootFpvPitch = THREE.MathUtils.clamp(this.onFootFpvPitch - dy * sens, -0.62, 0.52);
      this.onFootCamYaw = this.playerHeading;
    } else {
      this.onFootCamYaw -= dx * sens;
      this.onFootCamPitch = THREE.MathUtils.clamp(this.onFootCamPitch + dy * sens, 0.14, 1.08);
    }
  };

  private readonly handleCanvasPointerUp = (e: PointerEvent) => {
    if (this.onFootCamPointerId !== e.pointerId) return;
    this.onFootCamPointerId = null;
    try {
      if (this.renderer.domElement.hasPointerCapture(e.pointerId)) {
        this.renderer.domElement.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore pointer release errors
    }
  };

  private readonly handleCanvasWheel = (e: WheelEvent) => {
    if (this.mode !== 'playing' || !this.onFoot || this.settings.cameraView === 'fpv' || this.storyDialogue) return;
    e.preventDefault();
    const step = Math.sign(e.deltaY) * 0.1;
    this.onFootCamDistScale = THREE.MathUtils.clamp(this.onFootCamDistScale + step, 0.62, 1.65);
  };

  private readonly handleCanvasContextMenu = (e: MouseEvent) => {
    if (this.mode === 'playing' && this.onFoot) {
      e.preventDefault();
    }
  };

  private readonly handleContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
  };

  private readonly handleContextRestored = () => {
    this.contextLost = false;
    this.applyQualitySetting();
    this.snowfallGeo.attributes.position.needsUpdate = true;
    this.forceRenderNext = true;
  };

  private pauseForBackground(): void {
    this.pausedByVisibility = true;
    this.handleBlur();
    this.clearTouchInput();
    this.audio.updateContinuous(false, 0, 0, 0, false);
    this.radio.suspend();
    this.audio.suspend();
    if (this.mode === 'playing') {
      this.mode = 'paused';
      this.persistSave(false);
      this.emitSnapshot();
    }
  }

  private readonly handlePageHide = () => {
    this.pauseForBackground();
  };

  private readonly handleVisibilityChange = () => {
    if (document.hidden) {
      this.pauseForBackground();
    } else if (this.pausedByVisibility) {
      this.pausedByVisibility = false;
      this.lastTime = performance.now();
      this.forceRenderNext = true;
      if (this.mode !== 'paused') {
        this.audio.resume();
        this.radio.resume();
      }
      this.scheduleNextFrame();
    }
  };

  public setTouchInput(input: { throttle?: number; steer?: number; drift?: boolean; turbo?: boolean }): void {
    if (this.mode === 'playing') {
      this.audio.unlock();
      if (input.turbo && !this.touchTurbo && this.turbo > 12) {
        this.audio.playTurboStart();
      }
    }
    if (input.throttle !== undefined) this.touchThrottle = input.throttle;
    if (input.steer !== undefined) this.touchSteer = input.steer;
    if (input.drift !== undefined) this.touchDrift = input.drift;
    if (input.turbo !== undefined) this.touchTurbo = input.turbo;
  }

  public clearTouchInput(): void {
    this.touchThrottle = 0;
    this.touchSteer = 0;
    this.touchDrift = false;
    this.touchTurbo = false;
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick(): void {
    if (this.disposed) return;
    if (document.hidden) {
      this.pausedByVisibility = true;
      return;
    }

    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.elapsed += dt;

    if (this.mode !== this.lastTickMode) {
      this.lastTickMode = this.mode;
      this.forceRenderNext = true;
    }

    const isModalPaused =
      this.mode === 'paused' ||
      this.mode === 'settings' ||
      this.mode === 'quests' ||
      this.mode === 'achievements' ||
      this.mode === 'leaderboard';

    // Adaptive quality scaling in 'auto' mode during active gameplay/title
    if (!this.isSoftwareGl && this.settings.quality === 'auto' && !isModalPaused && rawDt < 0.25) {
      const frameMs = Math.min(120, rawDt * 1000);
      this.avgFrameMs = this.avgFrameMs * 0.9 + frameMs * 0.1;
      if (this.avgFrameMs > 28) {
        this.slowFrameTimeAccum += dt;
        this.fastFrameTimeAccum = 0;
        if (this.slowFrameTimeAccum >= 1.5 && this.adaptiveScale > 0.72) {
          this.adaptiveScale = this.adaptiveScale > 0.86 ? 0.85 : 0.7;
          this.slowFrameTimeAccum = 0;
          this.applyQualitySetting();
          this.snowfallGeo.setDrawRange(0, this.getEffectiveSnowfallCount(this.save.stormLevel));
        }
      } else if (this.avgFrameMs < 19) {
        this.fastFrameTimeAccum += dt;
        this.slowFrameTimeAccum = 0;
        if (this.fastFrameTimeAccum >= 4.0 && this.adaptiveScale < 1.0) {
          this.adaptiveScale = this.adaptiveScale < 0.8 ? 0.85 : 1.0;
          this.fastFrameTimeAccum = 0;
          this.applyQualitySetting();
          this.snowfallGeo.setDrawRange(0, this.getEffectiveSnowfallCount(this.save.stormLevel));
        }
      } else {
        this.slowFrameTimeAccum = Math.max(0, this.slowFrameTimeAccum - dt * 0.5);
      }
    }

    if (this.isLoadingWorld) {
      this.audio.updateContinuous(false, 0, 0, 0, false);
      this.scheduleNextFrame();
      return;
    }

    if (this.mode === 'playing') {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        this.stepGameplay(dt);
      }
    } else {
      this.audio.updateContinuous(false, 0, 0, 0, false);
    }

    // Throttle heavy 3D background updates & WebGL render to ~12 FPS while static 2D modals cover the screen
    this.modalRenderAccum += dt;
    const shouldRenderFrame = !isModalPaused || this.forceRenderNext || this.modalRenderAccum >= 0.08;
    if (shouldRenderFrame) {
      const renderDt = isModalPaused && !this.forceRenderNext ? Math.min(this.modalRenderAccum, 0.1) : dt;
      this.modalRenderAccum = 0;
      this.forceRenderNext = false;

      // Gentle beacon rotation even on title screen; blink both beacons as hazard flashers when stalled
      this.beaconAngle += renderDt * 7.5;
      const stalled = this.mode === 'playing' && (this.truckFuel <= 0 || this.truckCondition <= 0);
      if (stalled) {
        const hazardFlash = Math.sin(this.elapsed * 10.0) > 0 ? 3.5 : 0.05;
        (this.truck.beaconLeft.material as THREE.MeshStandardMaterial).emissiveIntensity = hazardFlash;
        (this.truck.beaconRight.material as THREE.MeshStandardMaterial).emissiveIntensity = hazardFlash;
      } else {
        const lGlow = Math.max(0.25, Math.sin(this.beaconAngle) * 0.5 + 0.5);
        const rGlow = Math.max(0.25, Math.sin(this.beaconAngle + Math.PI) * 0.5 + 0.5);
        (this.truck.beaconLeft.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.5 + lGlow * 2.5;
        (this.truck.beaconRight.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.5 + rGlow * 2.5;
      }
      if (this.fuelCanMesh && this.fuelCanMesh.visible) {
        const pulse =
          this.truckFuel <= 20
            ? 1.38 + Math.sin(this.elapsed * 6.5) * 0.18
            : 1.35;
        this.fuelCanMesh.scale.setScalar(pulse);
      }

      if (this.mode === 'shiftComplete' && !this.shiftSummary?.failed) {
        this.fireworkTimer -= renderDt;
        if (this.fireworkTimer <= 0) {
          this.fireworkTimer = 0.85 + Math.random() * 0.7;
          this.launchFireworkBurst();
        }
      }

      this.stepAtmosphere(renderDt);
      this.stepParticles(renderDt);
      this.stepPopups(renderDt);
      this.updateCamera(renderDt);

      // Animate golden bells bobbing & rotating
      for (let i = 0; i < this.bells.length; i++) {
        const bell = this.bells[i];
        if (bell.collected) continue;
        bell.mesh.rotation.y = this.elapsed * 2.0 + bell.phase;
        bell.mesh.position.y = 1.1 + Math.sin(this.elapsed * 3.1 + bell.phase) * 0.16;
      }

      // Spring-wobble cheeky snowmen
      for (let i = 0; i < this.snowmen.length; i++) {
        const sm = this.snowmen[i];
        if (sm.cooldown > 0) sm.cooldown -= renderDt;
        const force = -sm.wobble * 95 - sm.wobbleVel * 7.2;
        sm.wobbleVel += force * renderDt;
        sm.wobble += sm.wobbleVel * renderDt;
        sm.pivot.rotation.z = sm.wobble;
      }

      // Animate NPC cars, waving villagers & rescue beacons
      this.stepLivingVillage(renderDt);
      this.stepRemoteActors(renderDt);

      // Animate fluttering Alpine flag accessory
      if (this.fleet.accessoryId === 'flag') {
        const speed = Math.hypot(this.velX, this.velZ);
        this.truck.flagMesh.rotation.y =
          Math.sin(this.elapsed * (6 + speed * 0.7)) * (0.14 + Math.min(0.28, speed * 0.02));
      }

      const recomputeSnowNormals = !this.isSoftwareGl && this.settings.quality !== 'low';
      this.snowSystem.flushUpdates(false, renderDt, recomputeSnowNormals);
      if (!this.contextLost) {
        this.renderer.render(this.scene, this.camera);
      }
    }

    if (this.minimapCanvas && this.settings.minimapMode !== 'hidden' && this.mode === 'playing') {
      this.minimapAccum += dt;
      if (this.minimapAccum >= 0.12) {
        this.minimapAccum = 0;
        const ctx = this.minimapCanvas.getContext('2d');
        if (ctx) {
          this.snowSystem.drawMinimap(
            ctx,
            this.minimapCanvas.width,
            this.truckX,
            this.truckZ,
            this.heading,
            this.bells,
            this.npcCars,
            this.rescues,
            this.towJob,
            this.deliveryJob && this.deliveryJob.active
              ? {
                  x: this.deliveryJob.carrying ? this.deliveryJob.dropX : this.deliveryJob.pickupX,
                  z: this.deliveryJob.carrying ? this.deliveryJob.dropZ : this.deliveryJob.pickupZ,
                  carrying: this.deliveryJob.carrying,
                }
              : null,
            this.roadObstacles,
          );
          if (this.onFoot) {
            const size = this.minimapCanvas.width;
            const px = ((this.playerX + TOWN_HALF_SIZE) / TOWN_SIZE) * size;
            const pz = ((this.playerZ + TOWN_HALF_SIZE) / TOWN_SIZE) * size;
            ctx.fillStyle = '#38BDF8';
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(px, pz, 3.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          if (this.remoteActors.size > 0) {
            const size = this.minimapCanvas.width;
            for (const actor of this.remoteActors.values()) {
              const rx = ((actor.x + TOWN_HALF_SIZE) / TOWN_SIZE) * size;
              const rz = ((actor.z + TOWN_HALF_SIZE) / TOWN_SIZE) * size;
              ctx.fillStyle = actor.appearance.jacketColor || '#A78BFA';
              ctx.strokeStyle = '#FFFFFF';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.arc(rx, rz, 3.6, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
          }
        }
      }
    }

    const hudInterval =
      this.mode === 'playing'
        ? this.popups.length > 0 || this.isDrifting
          ? 0.065
          : 0.095
        : 0.35;
    this.hudAccum += dt;
    if (this.hudAccum >= hudInterval) {
      this.hudAccum = 0;
      this.emitSnapshot();
    }

    this.scheduleNextFrame();
  }

  private stepLivingVillage(dt: number): void {
    const actorX = this.onFoot ? this.playerX : this.truckX;
    const actorZ = this.onFoot ? this.playerZ : this.truckZ;
    const actorSpeed = this.onFoot ? Math.hypot(this.playerVelX, this.playerVelZ) : Math.hypot(this.velX, this.velZ);

    // Move cozy AI traffic cars along straight village roads
    for (let i = 0; i < this.npcCars.length; i++) {
      const car = this.npcCars[i];
      if (car.bumpCooldown > 0) car.bumpCooldown -= dt;

      // Look ahead for active player (truck OR pedestrian!)
      const fwdX = car.axis === 'x' ? car.dir : 0;
      const fwdZ = car.axis === 'z' ? car.dir : 0;
      const toTruckX = actorX - car.x;
      const toTruckZ = actorZ - car.z;
      const ahead = toTruckX * fwdX + toTruckZ * fwdZ;
      const lat = Math.abs(toTruckX * fwdZ - toTruckZ * fwdX);
      const blockedByTruck = ahead > 0.5 && ahead < 6.2 && lat < 2.6;

      // Only drive when playing (idles softly on title/paused)
      const targetSpeed = this.mode === 'title' ? car.maxSpeed * 0.6 : blockedByTruck ? 0 : car.maxSpeed;
      if (this.mode === 'playing' || this.mode === 'title') {
        car.speed = THREE.MathUtils.damp(car.speed, targetSpeed, 5.5, dt);
        car.pos += car.dir * car.speed * dt;
        if (car.pos > car.maxCoord) {
          car.pos = car.maxCoord;
          car.dir = -1;
          car.laneOffset = -Math.abs(car.laneOffset);
        } else if (car.pos < car.minCoord) {
          car.pos = car.minCoord;
          car.dir = 1;
          car.laneOffset = Math.abs(car.laneOffset);
        }
        car.x = car.axis === 'x' ? car.pos : car.centerX + car.laneOffset;
        car.z = car.axis === 'x' ? car.centerZ - car.laneOffset : car.pos;
        car.mesh.position.set(car.x, 0, car.z);
        const targetRot =
          car.axis === 'x' ? (car.dir === 1 ? Math.PI / 2 : -Math.PI / 2) : car.dir === 1 ? 0 : Math.PI;
        car.mesh.rotation.y = targetRot;
      }

      // Soft bump interaction with player truck during gameplay (on-foot player gently nudges away)
      if (this.mode === 'playing' && car.bumpCooldown <= 0) {
        const dx = actorX - car.x;
        const dz = actorZ - car.z;
        const distSq = dx * dx + dz * dz;
        const minR = this.onFoot ? 1.55 : 2.45;
        if (distSq < minR * minR && distSq > 0.001) {
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const nz = dz / dist;
          if (this.onFoot) {
            this.playerX += nx * (minR - dist);
            this.playerZ += nz * (minR - dist);
          } else {
            this.truckX += nx * (minR - dist) * 0.85;
            this.truckZ += nz * (minR - dist) * 0.85;
            this.velX += nx * 2.2;
            this.velZ += nz * 2.2;
            this.truckCondition = Math.max(0, this.truckCondition - 7);
            this.audio.playBump();
            this.vibrate(20);
            this.shakeIntensity = Math.min(0.45, this.shakeIntensity + 0.16);
          }
          car.speed = 0;
          car.bumpCooldown = 0.65;
        }
      }
    }

    // Animate wild alpine deer herd grazing/wandering on snowy town outskirts
    const lang = this.settings.language;
    for (let i = 0; i < this.deerActors.length; i++) {
      const d = this.deerActors[i];
      d.timer -= dt;
      const toActorX = d.x - actorX;
      const toActorZ = d.z - actorZ;
      const distActor = Math.hypot(toActorX, toActorZ);

      if (this.mode === 'playing' && !d.spotted && distActor < 10.5) {
        d.spotted = true;
        this.awardShiftCoins(3, false);
        this.spawnPopup(`${t(lang, 'deerSpotted')} +$3`, d.x, 2.2, d.z, '#FFE4A8', 'sm');
      }

      if (this.mode === 'playing' && distActor < 8.5) {
        d.state = 'flee';
        d.timer = 1.8;
        if (distActor > 0.01) {
          d.heading = Math.atan2(toActorX, toActorZ);
        }
      } else if (d.timer <= 0) {
        if (d.state === 'flee' || d.state === 'wander') {
          d.state = 'graze';
          d.timer = 2.8 + Math.random() * 3.2;
        } else {
          d.state = 'wander';
          d.timer = 2.2 + Math.random() * 2.6;
          const homeDx = d.homeX - d.x;
          const homeDz = d.homeZ - d.z;
          if (Math.hypot(homeDx, homeDz) > 6.5) {
            d.heading = Math.atan2(homeDx, homeDz);
          } else {
            d.heading += (Math.random() - 0.5) * 1.9;
          }
        }
      }

      const targetSpd = d.state === 'flee' ? 4.8 : d.state === 'wander' ? 1.15 : 0;
      d.speed = THREE.MathUtils.damp(d.speed, targetSpd, 6, dt);
      if (d.speed > 0.08) {
        const nx = d.x + Math.sin(d.heading) * d.speed * dt;
        const nz = d.z + Math.cos(d.heading) * d.speed * dt;
        const safe = this.clampToWorldObstacles(nx, nz, 0.7);
        if (Math.hypot(safe.x - d.x, safe.z - d.z) < d.speed * dt * 0.25) {
          d.heading += Math.PI * 0.7;
        } else {
          d.x = safe.x;
          d.z = safe.z;
        }
        d.phase += dt * (d.state === 'flee' ? 13 : 6.2);
        const legSwing = Math.sin(d.phase) * (d.state === 'flee' ? 0.55 : 0.28);
        d.rig.legs[0].rotation.x = legSwing;
        d.rig.legs[1].rotation.x = -legSwing;
        d.rig.legs[2].rotation.x = -legSwing;
        d.rig.legs[3].rotation.x = legSwing;
        d.rig.bodyPivot.position.y = Math.abs(Math.sin(d.phase)) * (d.state === 'flee' ? 0.14 : 0.04);
        d.rig.neckPivot.rotation.x = THREE.MathUtils.damp(d.rig.neckPivot.rotation.x, d.state === 'flee' ? -0.18 : 0.06, 8, dt);
      } else {
        for (let l = 0; l < d.rig.legs.length; l++) {
          d.rig.legs[l].rotation.x = THREE.MathUtils.damp(d.rig.legs[l].rotation.x, 0, 8, dt);
        }
        d.rig.bodyPivot.position.y = THREE.MathUtils.damp(d.rig.bodyPivot.position.y, 0, 8, dt);
        const grazeDip = 0.58 + Math.sin(this.elapsed * 2.1 + d.phase) * 0.1;
        d.rig.neckPivot.rotation.x = THREE.MathUtils.damp(d.rig.neckPivot.rotation.x, grazeDip, 5, dt);
      }
      d.rig.root.position.set(d.x, 0, d.z);
      d.rig.root.rotation.y = d.heading;
    }

    // Animate waving winter villagers toward active actor (truck or walking player!)
    for (let i = 0; i < this.villagers.length; i++) {
      const v = this.villagers[i];
      if (v.tipCooldown > 0) v.tipCooldown -= dt;
      const dist = Math.hypot(actorX - v.x, actorZ - v.z);
      if (this.mode === 'playing' && dist < 8.5) {
        v.cheerTimer = Math.max(v.cheerTimer, 1.8);
        if (v.tipCooldown <= 0 && actorSpeed > 1.8) {
          v.tipCooldown = 28;
          this.awardShiftCoins(4, true);
          this.spawnPopup('+$4 Cheers!', v.x, 2.3, v.z, '#FFE4A8', 'sm');
        }
      }

      if (v.cheerTimer > 0) {
        v.cheerTimer -= dt;
        const wave = Math.sin(this.elapsed * 12 + v.wavePhase);
        v.armPivot.rotation.z = 2.5 + wave * 0.45;
        v.bodyPivot.position.y = Math.abs(Math.sin(this.elapsed * 7.5 + v.wavePhase)) * 0.14;
        const angleToActor = Math.atan2(actorX - v.x, actorZ - v.z);
        v.group.rotation.y = angleToActor;
      } else {
        v.armPivot.rotation.z = THREE.MathUtils.damp(v.armPivot.rotation.z, 0.25, 6, dt);
        v.bodyPivot.position.y = THREE.MathUtils.damp(v.bodyPivot.position.y, 0, 8, dt);
        v.group.rotation.y = THREE.MathUtils.damp(v.group.rotation.y, v.baseRotY, 4, dt);
      }
    }

    const animateObjectiveCap = (root: THREE.Object3D | null | undefined, phase: number): void => {
      if (!root || !root.visible) return;
      const cap = root.getObjectByName('objectiveCap');
      if (cap) {
        const baseY = (cap.userData.baseY as number | undefined) ?? 13.5;
        cap.rotation.y = this.elapsed * 2.1 + phase;
        cap.position.y = baseY + Math.sin(this.elapsed * 3.0 + phase) * 0.48;
      }
    };

    // Animate driveway rescue beacons
    for (let i = 0; i < this.rescues.length; i++) {
      const r = this.rescues[i];
      if (r.completed) continue;
      const marker = r.mesh.getObjectByName('beaconMarker');
      if (marker) {
        marker.rotation.y = this.elapsed * 2.2 + r.phase;
        marker.position.y = 1.85 + Math.sin(this.elapsed * 3.4 + r.phase) * 0.2;
      }
      animateObjectiveCap(r.mesh, r.phase);
    }

    // Animate stalled tow-job hazard beacon, pillar & garage drop marker
    if (this.towJob && this.towJob.active) {
      const hazard = this.towJob.mesh.getObjectByName('towHazard') as THREE.Mesh | undefined;
      if (hazard) {
        const mat = hazard.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = Math.sin(this.elapsed * 8.5) > 0 ? 2.4 : 0.35;
      }
      const ring = this.towJob.mesh.getObjectByName('towRing');
      if (ring) ring.visible = !this.towJob.hitched;
      const towBeacon = this.towJob.mesh.getObjectByName('towBeacon');
      if (towBeacon) towBeacon.visible = !this.towJob.hitched;
      animateObjectiveCap(this.towJob.mesh, this.towJob.phase);

      this.towDropMarker.visible = this.towJob.hitched;
      if (this.towJob.hitched) {
        this.towDropMarker.position.set(this.currentMap.garagePad.x, 0, this.currentMap.garagePad.z);
        animateObjectiveCap(this.towDropMarker, 0.8);
      }
    } else {
      this.towDropMarker.visible = false;
    }

    // Animate Express Delivery crate & drop marker
    if (this.deliveryJob && this.deliveryJob.active) {
      const crateFloat = this.deliveryJob.crateMesh.getObjectByName('crateFloat');
      if (crateFloat) {
        crateFloat.rotation.y = this.elapsed * 2.0;
        crateFloat.position.y = 0.95 + Math.sin(this.elapsed * 3.2) * 0.14;
      }
      const dropMarker = this.deliveryJob.zoneMesh.getObjectByName('dropMarker');
      if (dropMarker) {
        dropMarker.rotation.y = this.elapsed * 2.5;
        dropMarker.position.y = 2.05 + Math.sin(this.elapsed * 3.8) * 0.18;
      }
      animateObjectiveCap(this.deliveryJob.crateMesh, 1.4);
      animateObjectiveCap(this.deliveryJob.zoneMesh, 2.1);
    }

    // Animate road obstacles (blinking amber hazard beacons + subtle pulsing warning ring)
    for (let i = 0; i < this.roadObstacles.length; i++) {
      const ob = this.roadObstacles[i];
      if (ob.cleared) continue;
      if (ob.bumpCooldown > 0) ob.bumpCooldown -= dt;
      const hazard = ob.mesh.getObjectByName('stalledHazard') as THREE.Mesh | undefined;
      if (hazard) {
        const mat = hazard.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = Math.sin(this.elapsed * 7.5 + i) > 0 ? 2.2 : 0.3;
      }
      const ring = ob.mesh.getObjectByName('obstacleRing') as THREE.Mesh | undefined;
      if (ring) {
        const pulse = 0.96 + Math.sin(this.elapsed * 4.2 + i) * 0.05;
        ring.scale.set(pulse, pulse, 1);
      }
    }

    // Animate parked truck marker & nearest snow patch marker (shown only during active play)
    const showPlayMarkers = this.mode === 'playing';
    if (this.onFoot && showPlayMarkers) {
      this.parkedTruckMarker.position.set(this.truckX, 0, this.truckZ);
      this.parkedTruckMarker.visible = true;
      animateObjectiveCap(this.parkedTruckMarker, 2.9);
    } else {
      this.parkedTruckMarker.visible = false;
    }
    if (!showPlayMarkers) {
      this.snowObjectiveMarker.visible = false;
      this.towDropMarker.visible = false;
    } else {
      animateObjectiveCap(this.snowObjectiveMarker, 3.6);
    }

    // Animate player's Story Life home porch lantern, hearth embers & ground rings
    if (this.homeRig) {
      const pulse = 0.55 + Math.sin(this.elapsed * 4.2) * 0.25;
      const isShift = this.playMode === 'shift' && showPlayMarkers;
      this.homeRig.lanternMat.emissiveIntensity =
        this.storyPhase === 'evening_home' ? 2.8 + pulse * 0.8 : 1.7 + pulse * 0.4;
      this.homeRig.hearthGlow.scale.set(
        1.15 + Math.sin(this.elapsed * 7.1) * 0.1,
        0.5 + Math.cos(this.elapsed * 6.3) * 0.08,
        1.15 + Math.sin(this.elapsed * 5.7) * 0.1,
      );
      this.homeRig.mailFlag.rotation.x = this.storyMailDone ? -Math.PI * 0.48 : 0;

      const showMorning = isShift && this.storyPhase === 'morning_home';
      const showEvening = isShift && this.storyPhase === 'evening_home';
      this.homeRig.coffeeRing.visible = showMorning && !this.storyCoffeeDone;
      this.homeRig.mailRing.visible = showMorning && !this.storyMailDone;
      this.homeRig.hearthRing.visible = showMorning && !this.storyHearthDone;
      this.homeRig.doorRing.visible = showEvening && !this.storyEveningDone;
      (this.homeRig.coffeeRing.material as THREE.MeshBasicMaterial).opacity = 0.48 + pulse * 0.36;
      (this.homeRig.mailRing.material as THREE.MeshBasicMaterial).opacity = 0.48 + pulse * 0.36;
      (this.homeRig.hearthRing.material as THREE.MeshBasicMaterial).opacity = 0.48 + pulse * 0.36;
      (this.homeRig.doorRing.material as THREE.MeshBasicMaterial).opacity = 0.52 + pulse * 0.4;
    }
    if (this.homeBeacon) {
      const showBeacon =
        this.playMode === 'shift' &&
        showPlayMarkers &&
        this.storyPhase === 'evening_home' &&
        !this.storyEveningDone;
      this.homeBeacon.visible = showBeacon;
      if (showBeacon) {
        animateObjectiveCap(this.homeBeacon, 4.2);
      }
    }
  }

  private stepGameplay(dt: number): void {
    // Pause simulation cleanly while a Story Life dialogue card is open
    if (this.storyDialogue) {
      this.updateStoryHomeSpot();
      return;
    }
    this.shiftTime += dt;
    if (this.coopClient?.room) {
      this.coopClient.sendPlayerState({
        x: this.onFoot ? this.playerX : this.truckX,
        z: this.onFoot ? this.playerZ : this.truckZ,
        heading: this.onFoot ? this.playerHeading : this.heading,
        speed: this.onFoot
          ? Math.hypot(this.playerVelX, this.playerVelZ)
          : Math.hypot(this.velX, this.velZ),
        onFoot: this.onFoot,
        vehicleId: this.fleet.vehicleId,
        paintId: this.save.paintId,
        shovelSwing: this.onFootShovelSwing,
        walkPhase: this.playerWalkPhase,
      });
    }
    if (this.onFoot) {
      this.stepOnFoot(dt);
      this.updateStoryHomeSpot();
      return;
    }
    const u = this.save.upgrades;
    const veh = VEHICLE_DEFS.find((v) => v.id === this.fleet.vehicleId) ?? VEHICLE_DEFS[0];
    const diff = DIFFICULTY_CONFIGS[this.settings.difficulty] ?? DIFFICULTY_CONFIGS.normal;
    const storm = getStormConfig(this.save.stormLevel, this.settings.difficulty);

    // Continuous inputs (keyboard + Android multi-touch + optional auto-throttle)
    const kbThrottle =
      (this.held.has('KeyW') || this.held.has('ArrowUp') ? 1 : 0) -
      (this.held.has('KeyS') || this.held.has('ArrowDown') ? 1 : 0);
    const kbSteer =
      (this.held.has('KeyA') || this.held.has('ArrowLeft') ? 1 : 0) -
      (this.held.has('KeyD') || this.held.has('ArrowRight') ? 1 : 0);

    const isStalled = this.truckFuel <= 0 || this.truckCondition <= 0;
    const manualThrottle = isStalled ? 0 : kbThrottle !== 0 ? kbThrottle : this.touchThrottle;
    const throttle = isStalled
      ? 0
      : manualThrottle !== 0
        ? manualThrottle
        : this.settings.autoThrottle
          ? 0.92
          : 0;
    const steerInput = kbSteer !== 0 ? kbSteer : this.touchSteer;
    const driftKey = !isStalled && (this.held.has('Space') || this.touchDrift);
    const turboKey = !isStalled && (this.held.has('ShiftLeft') || this.held.has('ShiftRight') || this.touchTurbo);

    if (isStalled && !this.stalledWarned) {
      this.stalledWarned = true;
      this.audio.playBump();
      this.vibrate([30, 45, 30]);
      const stallMsg =
        this.truckCondition <= 0
          ? t(this.settings.language, 'stalledDamageTitle')
          : t(this.settings.language, 'stalledFuelTitle');
      this.spawnPopup(stallMsg, this.truckX, 3.0, this.truckZ, '#FF6B4A', 'lg');
    }

    // Upgrade + Vehicle fleet handling specs (tuned by difficulty)
    const maxSpeed = (12.2 + (u.engine - 1) * 2.05) * veh.speedMult;
    const accelForce = (18.5 + (u.engine - 1) * 3.4) * veh.accelMult;
    const gripFactor = (6.2 + (u.tires - 1) * 1.1) * diff.driftSlipMult * veh.gripMult;
    const driftGrip = (2.05 + (u.tires - 1) * 0.14) * diff.driftSlipMult * veh.gripMult;
    const bladeRadius = (1.38 + (u.blade - 1) * 0.36) * veh.bladeMult;
    const salterBonus = (1 + u.salter * 0.22 + (u.salter >= 4 ? 0.15 : 0)) * veh.coinMult;

    // Turbo boost logic
    if (!isStalled && turboKey && this.turbo > 2 && throttle >= 0) {
      this.isTurboActive = true;
      this.turbo = Math.max(0, this.turbo - dt * 36);
      this.dailyTurboAccum += dt;
      if (this.dailyTurboAccum >= 1) {
        const secs = Math.floor(this.dailyTurboAccum);
        this.dailyTurboAccum -= secs;
        this.recordQuestProgress('turboSeconds', secs);
      }
    } else {
      this.isTurboActive = false;
      this.turbo = Math.min(100, this.turbo + dt * (this.isDrifting ? 18 : 6.5) * veh.turboRechargeMult);
    }
    this.truck.turboGlowMat.emissiveIntensity = this.isTurboActive ? 2.8 : 0;

    // Forward & right unit vectors (+Z is local forward)
    const fwdX = Math.sin(this.heading);
    const fwdZ = Math.cos(this.heading);
    const rightX = Math.cos(this.heading);
    const rightZ = -Math.sin(this.heading);

    let forwardSpeed = this.velX * fwdX + this.velZ * fwdZ;
    let lateralSpeed = this.velX * rightX + this.velZ * rightZ;

    // Snow depth drag resistance
    const snowUnder = this.snowSystem.getDepthAt(this.truckX + fwdX * 1.8, this.truckZ + fwdZ * 1.8);
    const dragResist = this.isTurboActive ? 0.18 : 0.8 + snowUnder * (1.25 - (u.blade - 1) * 0.12);

    // Steering response
    this.steerAngle = THREE.MathUtils.damp(this.steerAngle, steerInput * 0.56, 12, dt);
    const speedFactor = Math.min(1, Math.abs(forwardSpeed) / 3.2);
    const dirSign = forwardSpeed >= -0.35 ? 1 : -1;
    const turnRate =
      (driftKey ? 3.25 : 2.35) *
      (0.35 + speedFactor * 0.65) *
      this.settings.steerSensitivity;
    if (!isStalled || Math.abs(forwardSpeed) > 0.35) {
      this.heading += steerInput * turnRate * dirSign * dt;
    }

    // Updated forward/right after turning
    const nFwdX = Math.sin(this.heading);
    const nFwdZ = Math.cos(this.heading);
    const nRightX = Math.cos(this.heading);
    const nRightZ = -Math.sin(this.heading);

    // Accelerate / brake (gradual speed scaling with condition; full stall at 0% fuel or 0% condition)
    const condMult = 0.72 + 0.28 * (this.truckCondition / 100);
    const boostMult = this.isTurboActive && !isStalled ? 1.52 : 1.0;
    const effMax = isStalled ? 0 : maxSpeed * boostMult * condMult;
    if (!isStalled && throttle !== 0) {
      const drainRate = this.isTurboActive ? 1.45 : 0.58;
      this.truckFuel = Math.max(0, this.truckFuel - Math.abs(throttle) * drainRate * dt);
      if (this.truckFuel <= 18 && !this.lowFuelWarned) {
        this.lowFuelWarned = true;
        this.spawnPopup(t(this.settings.language, 'lowFuel'), this.truckX, 2.9, this.truckZ, '#FF8A38', 'md');
      }
    }
    if (isStalled) {
      forwardSpeed *= Math.exp(-3.4 * dt);
      if (Math.abs(forwardSpeed) < 0.08) forwardSpeed = 0;
    } else if (throttle > 0) {
      forwardSpeed += accelForce * boostMult * throttle * dt;
    } else if (throttle < 0) {
      forwardSpeed += (forwardSpeed > 0.5 ? -accelForce * 1.35 : -accelForce * 0.68) * Math.abs(throttle) * dt;
    } else {
      forwardSpeed *= Math.exp(-2.8 * dt);
    }

    // Apply snow drag & cap speed
    forwardSpeed *= Math.exp(-dragResist * 0.55 * dt);
    if (!isStalled) {
      forwardSpeed = Math.max(-effMax * 0.48, Math.min(effMax, forwardSpeed));
    }

    // Wear in heavy snow drifts & critical damage warnings / escalating hood smoke
    if (!isStalled && snowUnder > 0.6 && Math.abs(forwardSpeed) > 5.0) {
      this.truckCondition = Math.max(0, this.truckCondition - 0.42 * dt);
    }
    if (this.truckCondition <= 28 && this.truckCondition > 0 && !this.lowDamageWarned) {
      this.lowDamageWarned = true;
      this.spawnPopup(t(this.settings.language, 'criticalDamage'), this.truckX, 2.9, this.truckZ, '#FF8A38', 'md');
    }
    if (this.truckCondition < 55) {
      this.truckSteamAccum += dt;
      const smokeInterval = this.truckCondition < 25 ? 0.17 : 0.34;
      if (this.truckSteamAccum >= smokeInterval) {
        this.truckSteamAccum = 0;
        const hoodX = this.truckX + nFwdX * 1.45;
        const hoodZ = this.truckZ + nFwdZ * 1.45;
        this.spawnParticle(
          hoodX + (Math.random() - 0.5) * 0.45,
          1.35,
          hoodZ + (Math.random() - 0.5) * 0.45,
          (Math.random() - 0.5) * 0.35,
          1.2 + Math.random() * 0.4,
          (Math.random() - 0.5) * 0.35,
          1.15,
          this.truckCondition < 25 ? 0.84 : 0.62,
          'smoke',
        );
      }
    }

    // Black-ice patch detection (slick fun drift slides!)
    let currentlyOnIce = false;
    for (let i = 0; i < this.icePatches.length; i++) {
      const ice = this.icePatches[i];
      const dx = (this.truckX - ice.x) / ice.rx;
      const dz = (this.truckZ - ice.z) / ice.rz;
      if (dx * dx + dz * dz <= 1.0) {
        currentlyOnIce = true;
        break;
      }
    }
    if (this.icePopupCooldown > 0) this.icePopupCooldown -= dt;
    if (currentlyOnIce && !this.onIce && Math.hypot(this.velX, this.velZ) > 3.2 && this.icePopupCooldown <= 0) {
      this.icePopupCooldown = 5.5;
      this.recordAchievement('iceSlides', 1);
      this.spawnPopup('LICIN!', this.truckX, 2.5, this.truckZ, '#A6E1FA', 'sm');
      this.vibrate(14);
    }
    this.onIce = currentlyOnIce;

    // Lateral grip (drops sharply during handbrake drift, black ice patch, or freezing ice storm!)
    const isIceActive = this.onIce || (this.weatherType === 'iceStorm' && this.weatherIntensity > 0.3);
    const iceGripMult = isIceActive ? 0.32 : 1.0;
    const activeGrip = (driftKey ? driftGrip : gripFactor) * iceGripMult;
    if ((driftKey || isIceActive) && Math.abs(steerInput) > 0.1 && Math.abs(forwardSpeed) > 3.5) {
      // Gently kick tail out for juicy arcade donuts around Clocktower Plaza
      lateralSpeed += -steerInput * Math.abs(forwardSpeed) * (isIceActive ? 0.54 : 0.46) * dt;
    }
    lateralSpeed *= Math.exp(-activeGrip * dt);

    // Recompose world velocity + crosswind gust push when active
    this.velX = nFwdX * forwardSpeed + nRightX * lateralSpeed;
    this.velZ = nFwdZ * forwardSpeed + nRightZ * lateralSpeed;
    if (this.windActive) {
      const galeBonus = this.weatherType === 'gale' ? 1.6 : 1.0;
      const gustPush = (this.settings.difficulty === 'hard' ? 2.2 : 1.5) * galeBonus * Math.max(0.8, this.weatherIntensity);
      this.velX += this.windDirX * gustPush * dt;
      this.velZ += this.windDirZ * gustPush * dt;
    }

    // Move truck
    this.truckX += this.velX * dt;
    this.truckZ += this.velZ * dt;

    // Collisions against buildings, central island, and outer village boundary
    this.resolveCollisions();

    // Update truck visual rig & spring suspension
    const absSpeed = Math.hypot(this.velX, this.velZ);
    this.wheelSpin += forwardSpeed * dt * 2.1;
    this.truck.root.position.set(this.truckX, 0, this.truckZ);
    this.truck.root.rotation.y = this.heading;
    this.truck.wheels.forEach((w) => {
      if (w.isFront) w.pivot.rotation.y = this.steerAngle;
      w.spin.rotation.x = this.wheelSpin;
    });

    const targetPitch = THREE.MathUtils.clamp(-throttle * 0.045 - (this.isTurboActive ? 0.03 : 0), -0.09, 0.09);
    const targetRoll = THREE.MathUtils.clamp(lateralSpeed * 0.032, -0.16, 0.16);
    this.bodyPitch = THREE.MathUtils.damp(this.bodyPitch, targetPitch, 9, dt);
    this.bodyRoll = THREE.MathUtils.damp(this.bodyRoll, targetRoll, 9, dt);
    this.truck.bodyGroup.rotation.x = this.bodyPitch;
    this.truck.bodyGroup.rotation.z = this.bodyRoll;
    this.truck.bodyGroup.position.y = Math.sin(this.elapsed * 22) * (absSpeed > 1 ? 0.015 : 0.004);

    if (u.salter > 0) {
      this.truck.salterSpinner.rotation.y += dt * (4 + absSpeed * 1.4);
    }

    if (this.fleet.vehicleId === 'blower') {
      this.truck.augerDrum.rotation.x += dt * (5.5 + absSpeed * 2.4);
      this.truck.chuteGroup.rotation.y = 0.58 + Math.sin(this.elapsed * 1.2) * 0.22;
    }

    // Drift detection
    const slip = Math.abs(lateralSpeed);
    const driftIntensity = absSpeed > 3.2 && (driftKey || slip > 1.85) ? Math.min(1, slip / 4.2 + (driftKey ? 0.45 : 0)) : 0;
    this.isDrifting = driftIntensity > 0.35;

    // Show amber ring glow beneath truck when drifting
    const ringMat = this.truck.driftRing.material as THREE.MeshBasicMaterial;
    ringMat.opacity = THREE.MathUtils.damp(ringMat.opacity, this.isDrifting ? 0.42 : 0, 10, dt);
    const ringScale = 0.92 + Math.min(0.45, this.driftCombo * 0.06);
    this.truck.driftRing.scale.set(ringScale, ringScale, 1);

    // Snow plowing at the angled front blade!
    const bladeCenterX = this.truckX + nFwdX * 2.45;
    const bladeCenterZ = this.truckZ + nFwdZ * 2.45;
    const res1 = this.clearSnowSync(bladeCenterX, bladeCenterZ, bladeRadius, nRightX, nRightZ, true);
    // Wider side pass when blade is upgraded or whipping sideways
    const wideOffset = bladeRadius * 0.46;
    const res2 = this.clearSnowSync(
      bladeCenterX + nRightX * wideOffset,
      bladeCenterZ + nRightZ * wideOffset,
      bladeRadius * 0.72,
      nRightX,
      nRightZ,
      true,
    );
    const res3 = this.clearSnowSync(
      bladeCenterX - nRightX * wideOffset,
      bladeCenterZ - nRightZ * wideOffset,
      bladeRadius * 0.72,
      -nRightX,
      -nRightZ,
      true,
    );

    const totalCleared = res1.clearedAmount + res2.clearedAmount + res3.clearedAmount;
    let totalClearedCells = res1.clearedCells + res2.clearedCells + res3.clearedCells;

    // Optional heated salt spreader trail clears residual slush behind rear axle
    if (u.salter > 0 && absSpeed > 1.2) {
      const saltX = this.truckX - nFwdX * 1.9;
      const saltZ = this.truckZ - nFwdZ * 1.9;
      const saltRes = this.clearSnowSync(saltX, saltZ, 1.15 + u.salter * 0.25, 0, 0, false);
      totalClearedCells += saltRes.clearedCells;
      this.saltTimer -= dt;
      if (this.saltTimer <= 0) {
        this.saltTimer = 0.05;
        this.spawnParticle(
          saltX + (Math.random() - 0.5) * 1.4,
          0.35,
          saltZ + (Math.random() - 0.5) * 1.4,
          (Math.random() - 0.5) * 3.5,
          1.2 + Math.random() * 1.2,
          (Math.random() - 0.5) * 3.5,
          0.45,
          0.5,
          'salt',
        );
      }
    }

    // Rooster-tail snow particles (or tall chute plume for Snow-Blower!) & combo scoring
    if (totalCleared > 0.08 && absSpeed > 0.8) {
      const isBlower = this.fleet.vehicleId === 'blower';
      const sprayCount = Math.min(isBlower ? 12 : 8, Math.ceil(totalCleared * (isBlower ? 1.3 : 0.9) + (this.isDrifting ? 2 : 0)));
      for (let i = 0; i < sprayCount; i++) {
        const side = isBlower ? 0.9 : i % 2 === 0 ? 1 : -0.45;
        const speedMult = isBlower
          ? 4.2 + absSpeed * 0.52 + (this.isTurboActive ? 2.8 : 0)
          : 1.6 + absSpeed * 0.48 + (this.isTurboActive ? 2.5 : 0);
        const emitX = isBlower ? bladeCenterX + nRightX * 0.4 : bladeCenterX + nRightX * (Math.random() - 0.5) * bladeRadius * 1.1;
        const emitY = isBlower ? 2.35 + Math.random() * 0.35 : 0.3 + Math.random() * 0.4;
        const emitZ = isBlower ? bladeCenterZ + nRightZ * 0.4 : bladeCenterZ + nRightZ * (Math.random() - 0.5) * bladeRadius * 1.1;
        this.spawnParticle(
          emitX,
          emitY,
          emitZ,
          nRightX * side * speedMult * (0.75 + Math.random() * 0.45) + nFwdX * absSpeed * 0.25,
          isBlower ? 4.8 + Math.random() * 3.6 + (this.isTurboActive ? 2.2 : 0) : 1.9 + Math.random() * 2.8 + (this.isTurboActive ? 1.5 : 0),
          nRightZ * side * speedMult * (0.75 + Math.random() * 0.45) + nFwdZ * absSpeed * 0.25,
          isBlower ? 0.85 + Math.random() * 0.55 : 0.55 + Math.random() * 0.45,
          isBlower ? 0.72 + Math.random() * 0.65 : 0.6 + Math.random() * 0.7,
          'snow',
        );
      }

      // Award coins for plowing (scaled for 96m map & deferred until shift complete)
      const rawCoins = totalCleared * 0.28 * storm.coinMultiplier * salterBonus;
      if (this.isDrifting) {
        this.driftCharge += totalCleared * 0.075 + dt * 0.45;
        this.driftTimer = this.driftMaxTimer + (u.tires - 1) * 0.28;
        const newCombo = Math.min(8, 1 + Math.floor(this.driftCharge));
        if (newCombo > this.driftCombo) {
          this.driftCombo = newCombo;
          this.shiftBestCombo = Math.max(this.shiftBestCombo, this.driftCombo);
          this.save.bestCombo = Math.max(this.save.bestCombo, this.driftCombo);
          this.recordQuestProgress('maxCombo', this.driftCombo, true);
          this.recordAchievement('maxCombo', this.driftCombo, true);
          this.audio.playComboTick(this.driftCombo);
          this.spawnPopup(`DRIFT ${this.driftCombo}x`, this.truckX, 2.9, this.truckZ, '#FFD452', this.driftCombo >= 4 ? 'lg' : 'md');
        }
        this.driftPendingCoins += rawCoins;
      } else if (this.driftTimer > 0 && this.driftCombo > 1) {
        // Keep combo rolling if you hit fresh snow quickly!
        this.driftTimer = Math.min(this.driftMaxTimer + (u.tires - 1) * 0.28, this.driftTimer + dt * 1.1);
        this.driftPendingCoins += rawCoins;
      } else {
        this.plowCoinAccum += rawCoins;
        if (this.plowCoinAccum >= 1) {
          const grant = Math.floor(this.plowCoinAccum);
          this.plowCoinAccum -= grant;
          this.awardShiftCoins(grant, false);
          this.lastSnowTickCoin += grant;
          if (this.lastSnowTickCoin >= 12) {
            this.lastSnowTickCoin = 0;
            this.audio.playComboTick(1);
          }
        }
      }
    }

    // Extra drift tire spray on clean pavement
    if (this.isDrifting && absSpeed > 4.2 && Math.random() < 0.65) {
      const rx = this.truckX - nFwdX * 1.2 + (Math.random() - 0.5) * 1.2;
      const rz = this.truckZ - nFwdZ * 1.2 + (Math.random() - 0.5) * 1.2;
      this.spawnParticle(
        rx,
        0.2,
        rz,
        -nFwdX * 2.5 + (Math.random() - 0.5) * 2.2,
        1.1 + Math.random() * 1.2,
        -nFwdZ * 2.5 + (Math.random() - 0.5) * 2.2,
        0.38,
        0.48,
        'snow',
      );
    }

    // Decay drift combo timer and cash in when expired (difficulty adjusts window pace)
    if (this.driftTimer > 0) {
      this.driftTimer -= dt * diff.driftTimerMult;
      if (this.driftTimer <= 0) {
        this.bankCombo();
      }
    }

    // Check Deep Snow Drift smashes
    for (let i = 0; i < this.drifts.length; i++) {
      const d = this.drifts[i];
      if (d.cleared) continue;
      const dx = bladeCenterX - d.x;
      const dz = bladeCenterZ - d.z;
      if (dx * dx + dz * dz < (d.radius + bladeRadius * 0.72) ** 2) {
        d.cleared = true;
        d.mesh.visible = false;
        const driftRes = this.clearSnowSync(d.x, d.z, d.radius * 1.35, 0, 0, false);
        totalClearedCells += driftRes.clearedCells;
        const bonus = Math.round(16 * storm.coinMultiplier * salterBonus * (this.driftCombo > 1 ? 1 + this.driftCombo * 0.12 : 1));
        this.awardShiftCoins(bonus, true);
        this.recordQuestProgress('driftsSmashed', 1);
        this.turbo = Math.min(100, this.turbo + 18);
        this.hitstopTimer = 0.042; // juicy 42ms impact hitstop
        this.shakeIntensity = Math.min(0.65, this.shakeIntensity + 0.36);
        this.audio.playDriftSmash();
        this.vibrate(26);
        this.burstParticles(d.x, 0.85, d.z, 26, 'snow', 7.5);
        this.spawnPopup(`+$${bonus} DRIFT!`, d.x, 2.2, d.z, '#FFFFFF', 'lg');
      }
    }

    // Check Road Obstacles (fallen trees & stalled cars)
    let closestObsKind: 'fallen_tree' | 'stalled_car' | null = null;
    let closestObsDist = 4.6;
    const ramLv = u.ram ?? 0;
    const ramPower =
      (1 + ramLv * 0.38) *
      (this.fleet.vehicleId === 'bulldozer' ? 1.55 : this.fleet.vehicleId === 'titan' ? 1.25 : 1.0);
    for (let i = 0; i < this.roadObstacles.length; i++) {
      const ob = this.roadObstacles[i];
      if (ob.cleared) continue;
      const dBlade = Math.hypot(bladeCenterX - ob.x, bladeCenterZ - ob.z);
      const dTruck = Math.hypot(this.truckX - ob.x, this.truckZ - ob.z);
      const minD = Math.min(dBlade, dTruck);
      if (minD < closestObsDist) {
        closestObsDist = minD;
        closestObsKind = ob.kind;
      }
      if (dBlade < bladeRadius + 1.25 || dTruck < 2.25) {
        if (ob.kind === 'stalled_car') {
          if (absSpeed > 1.2 || ramLv >= 1) {
            ob.progress += dt * (1.75 + ramPower * 0.9 + (this.isTurboActive ? 1.4 : 0));
            if (ob.bumpCooldown <= 0) {
              ob.bumpCooldown = 0.25;
              this.burstParticles(ob.x, 0.55, ob.z, 8, 'snow', 4.2);
            }
            if (ob.progress >= 1 || (absSpeed > 6.5 && (ramLv >= 2 || this.fleet.vehicleId === 'bulldozer'))) {
              this.completeRoadObstacleClear(ob, false);
            }
          }
        } else {
          // fallen_tree: heavy ramming or sustained push smashes it clear
          const smashRate =
            (1.15 + ramPower * 0.85 + (u.blade - 1) * 0.28) * (this.isTurboActive ? 1.4 : 1);
          if (absSpeed > 7.2 && (ramLv >= 2 || this.fleet.vehicleId === 'bulldozer' || this.isTurboActive)) {
            this.completeRoadObstacleClear(ob, false);
          } else if (absSpeed > 0.8) {
            ob.progress += dt * smashRate;
            if (ob.bumpCooldown <= 0) {
              ob.bumpCooldown = 0.35;
              const impactDmg = Math.max(0.5, 3.6 * (1 - ramLv * 0.16) * (this.fleet.vehicleId === 'bulldozer' ? 0.4 : 1));
              this.truckCondition = Math.max(0, this.truckCondition - impactDmg);
              this.velX *= 0.65;
              this.velZ *= 0.65;
              this.audio.playBump();
              this.vibrate(18);
              this.shakeIntensity = Math.min(0.45, this.shakeIntensity + 0.16);
              this.burstParticles(ob.x, 0.65, ob.z, 10, 'snow', 4.8);
            }
            if (ob.progress >= 1) {
              this.completeRoadObstacleClear(ob, false);
            }
          }
        }
      }
    }
    this.nearObstacleKind = closestObsKind;

    if (totalClearedCells > 0) {
      const sqmDelta = totalClearedCells * CELL_AREA_SQM;
      this.dailyAreaAccum += sqmDelta;
      if (this.dailyAreaAccum >= 1) {
        const sqM = Math.floor(this.dailyAreaAccum);
        this.dailyAreaAccum -= sqM;
        this.recordQuestProgress('areaSqM', sqM);
      }
      this.achAreaAccum += sqmDelta;
      if (this.achAreaAccum >= 5) {
        const sqM = Math.floor(this.achAreaAccum);
        this.achAreaAccum -= sqM;
        this.recordAchievement('areaSqM', sqM);
      }
    }

    // Check Golden Bell pickups
    for (let i = 0; i < this.bells.length; i++) {
      const bell = this.bells[i];
      if (bell.collected) continue;
      const dx = this.truckX - bell.x;
      const dz = this.truckZ - bell.z;
      if (dx * dx + dz * dz < 2.65 * 2.65) {
        bell.collected = true;
        bell.mesh.visible = false;
        const reward = Math.round(12 * storm.coinMultiplier);
        this.awardShiftCoins(reward, true);
        this.recordQuestProgress('bellsCollected', 1);
        this.turbo = Math.min(100, this.turbo + 24);
        if (this.driftCombo >= 1) {
          this.driftTimer = this.driftMaxTimer + (u.tires - 1) * 0.28;
          this.driftCharge += 0.6;
          this.driftCombo = Math.min(8, Math.max(this.driftCombo, 1 + Math.floor(this.driftCharge)));
          this.shiftBestCombo = Math.max(this.shiftBestCombo, this.driftCombo);
          this.save.bestCombo = Math.max(this.save.bestCombo, this.driftCombo);
          this.recordQuestProgress('maxCombo', this.driftCombo, true);
        }
        this.audio.playBellPickup();
        this.vibrate(10);
        this.burstParticles(bell.x, 1.1, bell.z, 12, 'gold', 4.6);
        this.spawnPopup(`+$${reward}`, bell.x, 2.2, bell.z, '#FFD452', 'md');
      }
    }

    // Check Driveway Rescue events!
    for (let i = 0; i < this.rescues.length; i++) {
      const r = this.rescues[i];
      if (r.completed) continue;
      const rdx = bladeCenterX - r.x;
      const rdz = bladeCenterZ - r.z;
      if (rdx * rdx + rdz * rdz < (2.35 + bladeRadius * 0.6) ** 2) {
        r.completed = true;
        r.mesh.visible = false;
        this.rescuesCompleted += 1;
        this.shiftRescuesDone += 1;
        this.recordAchievement('rescuesCompleted', 1);
        this.snowSystem.clearCircle(r.x, r.z, 3.1, 0, 0, false);
        const reward = Math.round(38 * storm.coinMultiplier * veh.coinMult);
        this.awardShiftCoins(reward, true);
        this.turbo = Math.min(100, this.turbo + 30);
        this.shakeIntensity = Math.min(0.6, this.shakeIntensity + 0.28);
        this.audio.playShiftComplete();
        this.vibrate([18, 40, 28]);
        this.burstParticles(r.x, 1.0, r.z, 26, 'gold', 6.0);
        this.spawnPopup(`RESCUED +$${reward}!`, r.x, 2.6, r.z, '#38BDF8', 'lg');
        // Cheer nearby villagers
        for (let j = 0; j < this.villagers.length; j++) {
          if (Math.hypot(this.villagers[j].x - r.x, this.villagers[j].z - r.z) < 8) {
            this.villagers[j].cheerTimer = 4.2;
          }
        }
      }
    }

    // Towing Job: hitch stalled car & pull it to the Garage apron!
    if (this.towJob && this.towJob.active) {
      const tj = this.towJob;
      if (!tj.hitched) {
        if (Math.hypot(this.truckX - tj.x, this.truckZ - tj.z) < 4.1) {
          tj.hitched = true;
          this.towCableLine.visible = true;
          this.audio.playComboTick(5);
          this.vibrate([16, 20, 16]);
          this.spawnPopup('TERKAIT! Ke Garasi', tj.x, 2.7, tj.z, '#FF8A38', 'md');
        }
      } else {
        // Smooth rear-bumper follow physics
        const bumperX = this.truckX - nFwdX * 2.25;
        const bumperZ = this.truckZ - nFwdZ * 2.25;
        const dx = bumperX - tj.x;
        const dz = bumperZ - tj.z;
        const dist = Math.hypot(dx, dz);
        const ropeLen = 2.6;
        if (dist > ropeLen && dist > 0.01) {
          const pull = dist - ropeLen;
          const nx = dx / dist;
          const nz = dz / dist;
          tj.x += nx * pull;
          tj.z += nz * pull;
          tj.heading = Math.atan2(dx, dz);
        }
        tj.mesh.position.set(tj.x, 0, tj.z);
        tj.mesh.rotation.y = tj.heading;

        // Update 3D tow cable vertices
        const posAttr = this.towCableGeo.attributes.position as THREE.BufferAttribute;
        posAttr.setXYZ(0, bumperX, 0.72, bumperZ);
        posAttr.setXYZ(1, tj.x + Math.sin(tj.heading) * 1.4, 0.65, tj.z + Math.cos(tj.heading) * 1.4);
        posAttr.needsUpdate = true;

        // Check Garage delivery!
        if (Math.hypot(tj.x - this.currentMap.garagePad.x, tj.z - this.currentMap.garagePad.z) < this.currentMap.garagePad.radius + 1.8) {
          tj.active = false;
          tj.hitched = false;
          tj.mesh.visible = false;
          this.towCableLine.visible = false;
          this.jobsCompleted += 1;
          this.shiftTownJobsDone += 1;
          this.recordAchievement('towsCompleted', 1);
          const reward = Math.round(65 * storm.coinMultiplier * veh.coinMult);
          this.awardShiftCoins(reward, true);
          this.turbo = Math.min(100, this.turbo + 35);
          this.audio.playShiftComplete();
          this.vibrate([20, 35, 25]);
          this.burstParticles(this.currentMap.garagePad.x, 1.2, this.currentMap.garagePad.z, 26, 'gold', 5.8);
          this.spawnPopup(`DEREK +$${reward}!`, this.truckX, 3.0, this.truckZ, '#FF8A38', 'lg');
        }
      }
    }

    // Express Delivery Job: pick up crate & drop off at green zone!
    if (this.deliveryJob && this.deliveryJob.active) {
      const dj = this.deliveryJob;
      if (!dj.carrying) {
        if (Math.hypot(this.truckX - dj.pickupX, this.truckZ - dj.pickupZ) < 2.95) {
          dj.carrying = true;
          dj.timeLeft = 35;
          dj.crateMesh.visible = false;
          dj.zoneMesh.visible = true;
          this.audio.playBellPickup();
          this.vibrate(16);
          this.spawnPopup('PAKET DIAMBIL!', this.truckX, 2.8, this.truckZ, '#FFD452', 'md');
        }
      } else {
        dj.timeLeft = Math.max(0, dj.timeLeft - dt);
        if (Math.hypot(this.truckX - dj.dropX, this.truckZ - dj.dropZ) < 3.4) {
          dj.active = false;
          dj.carrying = false;
          dj.zoneMesh.visible = false;
          this.jobsCompleted += 1;
          this.shiftTownJobsDone += 1;
          this.recordAchievement('deliveriesCompleted', 1);
          const speedBonus = dj.timeLeft > 0 ? Math.round(dj.timeLeft * 0.7) : 0;
          const reward = Math.round((48 + speedBonus) * storm.coinMultiplier * veh.coinMult);
          this.awardShiftCoins(reward, true);
          this.turbo = Math.min(100, this.turbo + 28);
          this.audio.playShiftComplete();
          this.vibrate([16, 30, 24]);
          this.burstParticles(dj.dropX, 1.1, dj.dropZ, 22, 'gold', 5.5);
          this.spawnPopup(
            speedBonus > 0 ? `ANTAR +$${reward} CEPAT!` : `ANTAR +$${reward}!`,
            dj.dropX,
            2.9,
            dj.dropZ,
            '#4EA876',
            'lg',
          );
        }
      }
    }

    // Periodically respawn fresh village jobs once both are done
    if (
      (!this.towJob || !this.towJob.active) &&
      (!this.deliveryJob || !this.deliveryJob.active)
    ) {
      this.nextJobRespawnTimer += dt;
      if (this.nextJobRespawnTimer >= 16) {
        this.nextJobRespawnTimer = 0;
        this.spawnVillageJobs(this.currentMap);
        this.spawnPopup('Tugas Baru di Desa!', this.truckX, 2.9, this.truckZ, '#FFD452', 'md');
      }
    }

    // Playful snowmen bump check + festive trio bonus
    for (let i = 0; i < this.snowmen.length; i++) {
      const sm = this.snowmen[i];
      const dx = this.truckX - sm.x;
      const dz = this.truckZ - sm.z;
      if (dx * dx + dz * dz < 2.25 * 2.25 && sm.cooldown <= 0 && absSpeed > 1.2) {
        sm.cooldown = 0.8;
        sm.wobbleVel = (Math.random() > 0.5 ? 1 : -1) * 9.5;
        this.snowmenBumpedShift += 1;
        this.audio.playSnowmanBoing();
        this.vibrate(18);
        this.recordQuestProgress('snowmenBumped', 1);
        this.burstParticles(sm.x, 1.2, sm.z, 10, 'snow', 3.8);
        this.spawnPopup('BOING!', sm.x, 2.5, sm.z, '#FFE4A8', 'sm');
        if (this.snowmenBumpedShift === 3 && !this.snowmanTrioAwarded) {
          this.snowmanTrioAwarded = true;
          const trioBonus = Math.round(30 * storm.coinMultiplier);
          this.awardShiftCoins(trioBonus, true);
          this.audio.playBellPickup();
          this.burstParticles(sm.x, 1.6, sm.z, 20, 'gold', 5.2);
          this.spawnPopup(`Trio Boneka Salju +$${trioBonus}!`, sm.x, 3.0, sm.z, '#FFD452', 'lg');
        }
      }
    }

    // Cozy village bonfire warmth boost (refills turbo + first-visit tip!)
    for (let i = 0; i < this.bonfires.length; i++) {
      const bf = this.bonfires[i];
      if (bf.cooldown > 0) bf.cooldown -= dt;
      const dx = this.truckX - bf.x;
      const dz = this.truckZ - bf.z;
      if (dx * dx + dz * dz < 4.0 * 4.0 && bf.cooldown <= 0) {
        bf.cooldown = 12;
        if (!bf.visited) {
          bf.visited = true;
          this.bonfiresVisitedShift += 1;
          const tip = Math.round(10 * storm.coinMultiplier);
          this.awardShiftCoins(tip, true);
          this.turbo = Math.min(100, this.turbo + 40);
          this.audio.playBellPickup();
          this.burstParticles(bf.x, 1.2, bf.z, 18, 'gold', 4.4);
          this.spawnPopup(`Hangat! +$${tip} & Turbo`, bf.x, 2.9, bf.z, '#FFB84D', 'md');
        } else {
          this.turbo = Math.min(100, this.turbo + 22);
          this.burstParticles(bf.x, 1.0, bf.z, 10, 'gold', 3.4);
          this.spawnPopup('Hangat! +Turbo', bf.x, 2.6, bf.z, '#FFB84D', 'sm');
        }
      }
    }

    // Garage pad proximity check (refuel & repair are now explicit paid actions via G/R or HUD buttons)
    const gdx = this.truckX - this.currentMap.garagePad.x;
    const gdz = this.truckZ - this.currentMap.garagePad.z;
    this.nearGarage = gdx * gdx + gdz * gdz < this.currentMap.garagePad.radius * this.currentMap.garagePad.radius;
    if (this.cocoaCooldown > 0) this.cocoaCooldown -= dt;
    if (this.cocoaStandMesh) {
      this.cocoaSteamAccum += dt;
      if (this.cocoaSteamAccum >= 0.42) {
        this.cocoaSteamAccum = 0;
        this.spawnParticle(
          this.cocoaX + (Math.random() - 0.5) * 0.25,
          3.65,
          this.cocoaZ + (Math.random() - 0.5) * 0.25,
          (Math.random() - 0.5) * 0.25,
          0.95 + Math.random() * 0.35,
          (Math.random() - 0.5) * 0.25,
          1.1,
          0.42,
          'smoke',
        );
      }
      if (this.cocoaCooldown <= 0 && Math.hypot(this.truckX - this.cocoaX, this.truckZ - this.cocoaZ) < 4.3) {
        this.cocoaCooldown = 36;
        this.turbo = 100;
        this.audio.playBellPickup();
        this.burstParticles(this.cocoaX, 1.5, this.cocoaZ, 12, 'gold', 3.6);
        const bonus = this.cocoaVisited ? 8 : 14;
        this.cocoaVisited = true;
        this.awardShiftCoins(bonus, true);
        this.spawnPopup(`${t(this.settings.language, 'cocoaStandLabel')} +$${bonus}`, this.cocoaX, 3.2, this.cocoaZ, '#FFB84D', 'md');
      }
    }
    if (this.refuelPopupCooldown > 0) this.refuelPopupCooldown -= dt;

    // Update continuous engine + snow scraping + drift audio (silence engine when stalled)
    this.audio.updateContinuous(
      !isStalled,
      isStalled ? 0 : Math.min(1, absSpeed / maxSpeed),
      Math.min(1, totalCleared * 0.4),
      driftIntensity,
      this.isTurboActive,
      steerInput,
    );

    // Check Shift Complete / Time Attack Countdown & Medals / Zen endless mode
    const pct = this.snowSystem.getClearedPct();
    if (this.playMode === 'timeAttack' && !this.shiftTriggered) {
      this.timeRemainingSec = Math.max(0, this.timeRemainingSec - dt);
      if (pct >= storm.targetPct) {
        this.shiftTriggered = true;
        this.bankCombo();
        const medal: TimeAttackMedal =
          this.timeRemainingSec >= 28 ? 'gold' : this.timeRemainingSec >= 12 ? 'silver' : 'bronze';
        const medalBonus = medal === 'gold' ? 140 : medal === 'silver' ? 85 : 45;
        const shiftBonus = Math.round((75 + medalBonus) * storm.coinMultiplier);
        this.recordQuestProgress('shiftsCleared', 1);
        this.recordAchievement('shiftsCleared', 1);
        this.recordAchievement('timeAttackMedals', 1);
        this.audio.playShiftComplete();
        this.burstParticles(this.truckX, 2.0, this.truckZ, 34, 'gold', 6.8);
        this.onLeaderboardSubmit?.({
          bestCombo: this.save.bestCombo,
          bestComboCash: this.save.bestComboCash,
          timeAttackSec: Math.max(1, Math.round(this.shiftTime)),
          medal,
          stormLevel: storm.level,
          vehicleId: this.fleet.vehicleId,
        });
        this.shiftSummary = this.finalizeShiftSummary('timeAttack', storm, pct, shiftBonus, medal, false);
        this.mode = 'shiftComplete';
        this.held.clear();
        this.emitSnapshot();
      } else if (this.timeRemainingSec <= 0) {
        this.shiftTriggered = true;
        this.bankCombo();
        this.shiftSummary = this.finalizeShiftSummary('timeAttack', storm, pct, 0, 'none', true);
        this.mode = 'shiftComplete';
        this.held.clear();
        this.emitSnapshot();
      }
    } else if (this.playMode === 'shift' || this.playMode === 'season') {
      // Transition commute -> work seamlessly once truck rolls out from home/spawn
      if (this.playMode === 'shift' && this.storyPhase === 'commute') {
        const traveled = Math.hypot(this.truckX - this.storyMorningStartX, this.truckZ - this.storyMorningStartZ);
        if (traveled >= 6.5 || pct >= 1.5) {
          this.storyPhase = 'work';
          const day = this.getCurrentStoryDay();
          this.spawnPopup(
            this.settings.language === 'en' ? `Shift Started · Day ${day}` : `Selamat Bekerja · Hari ${day}`,
            this.truckX,
            3.2,
            this.truckZ,
            '#4EA876',
            'md',
          );
          this.emitSnapshot();
        }
      }

      if (!this.shiftTriggered && pct >= storm.targetPct) {
        this.shiftTriggered = true;
        this.bankCombo();
        this.audio.playShiftComplete();
        this.burstParticles(this.truckX, 2.0, this.truckZ, 30, 'gold', 6.5);
        if (this.playMode === 'shift') {
          // Enter Return Home evening phase instead of cutting abruptly!
          this.storyPhase = 'evening_home';
          this.storyReadyToReturn = true;
          this.spawnPopup(
            this.settings.language === 'en' ? 'Target met! Head back home!' : 'Target tercapai! Pulang ke rumah!',
            this.truckX,
            3.4,
            this.truckZ,
            '#FFD452',
            'lg',
          );
          this.emitSnapshot();
        } else {
          const shiftBonus = Math.round(95 * storm.coinMultiplier);
          this.recordQuestProgress('shiftsCleared', 1);
          this.recordAchievement('shiftsCleared', 1);
          this.onLeaderboardSubmit?.({
            bestCombo: this.save.bestCombo,
            bestComboCash: this.save.bestComboCash,
            timeAttackSec: null,
            medal: null,
            stormLevel: storm.level,
            vehicleId: this.fleet.vehicleId,
          });
          this.shiftSummary = this.finalizeShiftSummary(this.playMode, storm, pct, shiftBonus, undefined, false);
          this.mode = 'shiftComplete';
          this.held.clear();
          this.emitSnapshot();
        }
      } else if (this.shiftTriggered && !this.spotlessBonusAwarded && pct >= 98.5) {
        this.spotlessBonusAwarded = true;
        const bonus = Math.round(90 * storm.coinMultiplier);
        this.grantCoins(bonus, true);
        if (this.shiftSummary) {
          this.shiftSummary = {
            ...this.shiftSummary,
            spotlessBonus: bonus,
            coinsEarnedThisShift: this.shiftCoinsEarned,
          };
        }
        this.audio.playShiftComplete();
        this.spawnPopup(`SPOTLESS +$${bonus}!`, this.truckX, 3.2, this.truckZ, '#FFD452', 'lg');
      }
    }

    // Periodic multi-target persistent objective markers (never vanish on-screen or off-screen!)
    this.updateStoryHomeSpot();
    this.updateObjectiveMarkers(dt, pct);
  }

  private stepOnFoot(dt: number): void {
    const veh = VEHICLE_DEFS.find((v) => v.id === this.fleet.vehicleId) ?? VEHICLE_DEFS[0];
    const storm = getStormConfig(this.save.stormLevel, this.settings.difficulty);

    const kbFwd =
      (this.held.has('KeyW') || this.held.has('ArrowUp') ? 1 : 0) -
      (this.held.has('KeyS') || this.held.has('ArrowDown') ? 1 : 0);
    const kbSteer =
      (this.held.has('KeyA') || this.held.has('ArrowLeft') ? 1 : 0) -
      (this.held.has('KeyD') || this.held.has('ArrowRight') ? 1 : 0);
    const moveFwd = kbFwd !== 0 ? kbFwd : this.touchThrottle;
    const moveSteer = kbSteer !== 0 ? kbSteer : this.touchSteer;
    const sprintKey = this.held.has('ShiftLeft') || this.held.has('ShiftRight') || this.touchTurbo;

    const isSprinting = sprintKey && (Math.abs(moveFwd) > 0.1 || Math.abs(moveSteer) > 0.1) && this.turbo > 2;
    this.isTurboActive = isSprinting;
    if (isSprinting) {
      this.turbo = Math.max(0, this.turbo - dt * 18);
    } else {
      this.turbo = Math.min(100, this.turbo + dt * 14);
    }

    const walkSpeed = isSprinting ? 11.2 : 7.0;
    let targetVx = 0;
    let targetVz = 0;

    if (this.settings.cameraView === 'fpv') {
      // Intuitive first-person steering + forward/back walking (plus free mouse/touch look)
      this.playerHeading += moveSteer * 2.4 * this.settings.steerSensitivity * dt;
      this.onFootCamYaw = this.playerHeading;
      const fwdX = Math.sin(this.playerHeading);
      const fwdZ = Math.cos(this.playerHeading);
      targetVx = fwdX * moveFwd * walkSpeed;
      targetVz = fwdZ * moveFwd * walkSpeed;
    } else {
      // Camera-relative walking in free-orbit 3rd-person view so W/Up always follows camera forward
      const screenRightX = -moveSteer; // +1 for D/Right, -1 for A/Left
      const screenUp = moveFwd; // +1 for W/Up, -1 for S/Down
      if (Math.abs(screenRightX) > 0.01 || Math.abs(screenUp) > 0.01) {
        const camFwdX = Math.sin(this.onFootCamYaw);
        const camFwdZ = Math.cos(this.onFootCamYaw);
        const camRightX = -camFwdZ;
        const camRightZ = camFwdX;
        let dx = camFwdX * screenUp + camRightX * screenRightX;
        let dz = camFwdZ * screenUp + camRightZ * screenRightX;
        const len = Math.hypot(dx, dz) || 1;
        dx /= len;
        dz /= len;
        const mag = Math.min(1, Math.hypot(screenRightX, screenUp));
        targetVx = dx * walkSpeed * mag;
        targetVz = dz * walkSpeed * mag;
        const desiredHeading = Math.atan2(dx, dz);
        let diffAngle = desiredHeading - this.playerHeading;
        while (diffAngle > Math.PI) diffAngle -= Math.PI * 2;
        while (diffAngle < -Math.PI) diffAngle += Math.PI * 2;
        this.playerHeading += diffAngle * Math.min(1, dt * 14);
      }
    }

    this.playerVelX = THREE.MathUtils.damp(this.playerVelX, targetVx, 14, dt);
    this.playerVelZ = THREE.MathUtils.damp(this.playerVelZ, targetVz, 14, dt);
    this.playerX += this.playerVelX * dt;
    this.playerZ += this.playerVelZ * dt;

    // Collide against buildings, central island, perimeter, and parked truck body
    const clamped = this.clampToWorldObstacles(this.playerX, this.playerZ, 0.45);
    this.playerX = clamped.x;
    this.playerZ = clamped.z;
    const tdx = this.playerX - this.truckX;
    const tdz = this.playerZ - this.truckZ;
    const truckDist = Math.hypot(tdx, tdz);
    if (truckDist < 1.85 && truckDist > 0.001) {
      this.playerX = this.truckX + (tdx / truckDist) * 1.85;
      this.playerZ = this.truckZ + (tdz / truckDist) * 1.85;
    }
    this.nearTruck = Math.hypot(this.playerX - this.truckX, this.playerZ - this.truckZ) < 4.2;

    this.shovelCooldown = Math.max(0, this.shovelCooldown - dt);
    this.repairCooldown = Math.max(0, this.repairCooldown - dt);

    // Animate cozy winter character limbs + dramatic shovel swing
    const moveSpeed = Math.hypot(this.playerVelX, this.playerVelZ);
    const moving = moveSpeed > 0.45;
    if (moving) {
      this.playerWalkPhase += dt * (isSprinting ? 13.5 : 9.2);
      const swing = Math.sin(this.playerWalkPhase) * (isSprinting ? 0.65 : 0.48);
      this.playerRig.legLeft.rotation.x = swing;
      this.playerRig.legRight.rotation.x = -swing;
      this.playerRig.armLeft.rotation.x = -swing * 0.85;
      this.playerRig.armRight.rotation.x = swing * 0.55 - 0.35 - this.onFootShovelSwing * 0.85;
      this.playerRig.bodyPivot.position.y = Math.abs(Math.sin(this.playerWalkPhase)) * (isSprinting ? 0.11 : 0.07);
      this.playerRig.bodyPivot.rotation.z = Math.sin(this.playerWalkPhase) * 0.04;
      // Soft footprint snow puffs
      this.onFootStepAccum += dt;
      if (this.onFootStepAccum >= (isSprinting ? 0.14 : 0.24)) {
        this.onFootStepAccum = 0;
        this.spawnParticle(
          this.playerX + (Math.random() - 0.5) * 0.35,
          0.12,
          this.playerZ + (Math.random() - 0.5) * 0.35,
          (Math.random() - 0.5) * 0.9,
          0.65 + Math.random() * 0.45,
          (Math.random() - 0.5) * 0.9,
          0.22,
          0.32,
          'snow',
        );
      }
    } else {
      this.playerRig.legLeft.rotation.x = THREE.MathUtils.damp(this.playerRig.legLeft.rotation.x, 0, 10, dt);
      this.playerRig.legRight.rotation.x = THREE.MathUtils.damp(this.playerRig.legRight.rotation.x, 0, 10, dt);
      this.playerRig.armLeft.rotation.x = THREE.MathUtils.damp(this.playerRig.armLeft.rotation.x, 0, 10, dt);
      const targetRightArm = -0.22 - this.onFootShovelSwing * 0.95;
      this.playerRig.armRight.rotation.x = THREE.MathUtils.damp(this.playerRig.armRight.rotation.x, targetRightArm, 14, dt);
      this.playerRig.bodyPivot.position.y = THREE.MathUtils.damp(this.playerRig.bodyPivot.position.y, 0, 10, dt);
      this.playerRig.bodyPivot.rotation.z = THREE.MathUtils.damp(this.playerRig.bodyPivot.rotation.z, 0, 10, dt);
    }
    this.onFootShovelSwing = Math.max(0, this.onFootShovelSwing - dt * 3.8);
    this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
    this.playerRig.root.rotation.y = this.playerHeading;

    // Manual-only shovel: swing on tap or continuous hold (E / Space / Touch Shovel button)
    const wantShovelHold =
      this.shovelHeld || this.held.has('KeyE') || this.held.has('Space');
    if (wantShovelHold && this.shovelCooldown <= 0 && !this.storyDialogue && !this.storyHomeSpot) {
      this.shovelSnowManual();
    }

    const pFwdX = Math.sin(this.playerHeading);
    const pFwdZ = Math.cos(this.playerHeading);
    const shovelX = this.playerX + pFwdX * 0.95;
    const shovelZ = this.playerZ + pFwdZ * 0.95;

    // On-foot interactions: golden bells, driveway rescues, delivery crates, snowmen, bonfires & garage
    for (let i = 0; i < this.bells.length; i++) {
      const bell = this.bells[i];
      if (bell.collected) continue;
      if (Math.hypot(this.playerX - bell.x, this.playerZ - bell.z) < 2.0) {
        bell.collected = true;
        bell.mesh.visible = false;
        const reward = Math.round(12 * storm.coinMultiplier);
        this.awardShiftCoins(reward, true);
        this.recordQuestProgress('bellsCollected', 1);
        this.turbo = Math.min(100, this.turbo + 20);
        this.audio.playBellPickup();
        this.vibrate(10);
        this.burstParticles(bell.x, 1.1, bell.z, 12, 'gold', 4.4);
        this.spawnPopup(`+$${reward}`, bell.x, 2.2, bell.z, '#FFD452', 'md');
      }
    }

    for (let i = 0; i < this.rescues.length; i++) {
      const r = this.rescues[i];
      if (r.completed) continue;
      if (Math.hypot(shovelX - r.x, shovelZ - r.z) < 2.45) {
        r.completed = true;
        r.mesh.visible = false;
        this.rescuesCompleted += 1;
        this.shiftRescuesDone += 1;
        this.recordAchievement('rescuesCompleted', 1);
        this.clearSnowSync(r.x, r.z, 3.1, 0, 0, false);
        const reward = Math.round(38 * storm.coinMultiplier * veh.coinMult);
        this.awardShiftCoins(reward, true);
        this.turbo = Math.min(100, this.turbo + 30);
        this.audio.playShiftComplete();
        this.vibrate([16, 30, 20]);
        this.burstParticles(r.x, 1.0, r.z, 24, 'gold', 5.6);
        this.spawnPopup(`RESCUED +$${reward}!`, r.x, 2.6, r.z, '#38BDF8', 'lg');
        for (let j = 0; j < this.villagers.length; j++) {
          if (Math.hypot(this.villagers[j].x - r.x, this.villagers[j].z - r.z) < 8) {
            this.villagers[j].cheerTimer = 4.2;
          }
        }
      }
    }

    // Delivery pickup / drop-off works seamlessly on foot too!
    if (this.deliveryJob && this.deliveryJob.active) {
      const dj = this.deliveryJob;
      if (!dj.carrying) {
        if (Math.hypot(this.playerX - dj.pickupX, this.playerZ - dj.pickupZ) < 2.35) {
          dj.carrying = true;
          dj.timeLeft = 35;
          dj.crateMesh.visible = false;
          dj.zoneMesh.visible = true;
          this.audio.playBellPickup();
          this.vibrate(14);
          this.spawnPopup('PAKET DIAMBIL!', this.playerX, 2.5, this.playerZ, '#FFD452', 'md');
        }
      } else {
        dj.timeLeft = Math.max(0, dj.timeLeft - dt);
        if (Math.hypot(this.playerX - dj.dropX, this.playerZ - dj.dropZ) < 2.8) {
          dj.active = false;
          dj.carrying = false;
          dj.zoneMesh.visible = false;
          this.jobsCompleted += 1;
          this.shiftTownJobsDone += 1;
          this.recordAchievement('deliveriesCompleted', 1);
          const speedBonus = dj.timeLeft > 0 ? Math.round(dj.timeLeft * 0.7) : 0;
          const reward = Math.round((48 + speedBonus) * storm.coinMultiplier * veh.coinMult);
          this.awardShiftCoins(reward, true);
          this.audio.playShiftComplete();
          this.vibrate([16, 30, 24]);
          this.burstParticles(dj.dropX, 1.1, dj.dropZ, 22, 'gold', 5.5);
          this.spawnPopup(
            speedBonus > 0 ? `ANTAR +$${reward} CEPAT!` : `ANTAR +$${reward}!`,
            dj.dropX,
            2.9,
            dj.dropZ,
            '#4EA876',
            'lg',
          );
        }
      }
    }

    // Sweep dedicated on-foot sidewalk missions when walking inside
    if (moveSpeed > 0.35) {
      this.advanceSidewalkMissions(dt * 0.42, this.playerX, this.playerZ);
    }

    // Playful snowmen bump on foot
    for (let i = 0; i < this.snowmen.length; i++) {
      const sm = this.snowmen[i];
      if (Math.hypot(this.playerX - sm.x, this.playerZ - sm.z) < 1.5 && sm.cooldown <= 0 && moveSpeed > 0.8) {
        sm.cooldown = 0.8;
        sm.wobbleVel = (Math.random() > 0.5 ? 1 : -1) * 9.0;
        this.snowmenBumpedShift += 1;
        this.audio.playSnowmanBoing();
        this.vibrate(14);
        this.recordQuestProgress('snowmenBumped', 1);
        this.burstParticles(sm.x, 1.2, sm.z, 8, 'snow', 3.4);
        this.spawnPopup('BOING!', sm.x, 2.3, sm.z, '#FFE4A8', 'sm');
      }
    }

    // Bonfire warmth boost on foot
    for (let i = 0; i < this.bonfires.length; i++) {
      const bf = this.bonfires[i];
      if (bf.cooldown > 0) bf.cooldown -= dt;
      if (Math.hypot(this.playerX - bf.x, this.playerZ - bf.z) < 3.4 && bf.cooldown <= 0) {
        bf.cooldown = 12;
        if (!bf.visited) {
          bf.visited = true;
          this.bonfiresVisitedShift += 1;
          const tip = Math.round(10 * storm.coinMultiplier);
          this.awardShiftCoins(tip, true);
          this.turbo = Math.min(100, this.turbo + 40);
          this.audio.playBellPickup();
          this.burstParticles(bf.x, 1.2, bf.z, 18, 'gold', 4.4);
          this.spawnPopup(`Hangat! +$${tip}`, bf.x, 2.6, bf.z, '#FFB84D', 'md');
        } else {
          this.turbo = Math.min(100, this.turbo + 22);
          this.spawnPopup('Hangat! +Stamina', bf.x, 2.4, bf.z, '#FFB84D', 'sm');
        }
      }
    }

    // Garage, obstacle & portable fuel can proximity check on foot
    const gdx = this.playerX - this.currentMap.garagePad.x;
    const gdz = this.playerZ - this.currentMap.garagePad.z;
    this.nearGarage = gdx * gdx + gdz * gdz < this.currentMap.garagePad.radius * this.currentMap.garagePad.radius;
    this.nearFuelPump =
      !this.carryingFuelCan &&
      Math.hypot(this.playerX - this.fuelCanX, this.playerZ - this.fuelCanZ) < 3.4;

    let closestOnFootObs: 'fallen_tree' | 'stalled_car' | null = null;
    let closestOnFootDist = 3.4;
    for (let i = 0; i < this.roadObstacles.length; i++) {
      const ob = this.roadObstacles[i];
      if (ob.cleared) continue;
      const d = Math.hypot(this.playerX - ob.x, this.playerZ - ob.z);
      if (d < closestOnFootDist) {
        closestOnFootDist = d;
        closestOnFootObs = ob.kind;
      }
    }
    this.nearObstacleKind = closestOnFootObs;

    if (this.cocoaCooldown > 0) this.cocoaCooldown -= dt;
    if (this.cocoaStandMesh && this.cocoaCooldown <= 0 && Math.hypot(this.playerX - this.cocoaX, this.playerZ - this.cocoaZ) < 3.8) {
      this.cocoaCooldown = 36;
      this.turbo = 100;
      this.audio.playBellPickup();
      this.burstParticles(this.cocoaX, 1.5, this.cocoaZ, 12, 'gold', 3.6);
      const bonus = this.cocoaVisited ? 8 : 14;
      this.cocoaVisited = true;
      this.awardShiftCoins(bonus, true);
      this.spawnPopup(`${t(this.settings.language, 'cocoaStandLabel')} +$${bonus}`, this.cocoaX, 3.0, this.cocoaZ, '#FFB84D', 'md');
    }

    // Gentle audio (soft snow sound only during manual shovel swing, engine quiet while parked)
    this.audio.updateContinuous(false, 0, this.onFootShovelSwing > 0.15 ? 0.28 : 0, 0, false);

    // Keep Time Attack countdown ticking cleanly if playing that mode
    const pct = this.snowSystem.getClearedPct();
    if (this.playMode === 'timeAttack' && !this.shiftTriggered) {
      this.timeRemainingSec = Math.max(0, this.timeRemainingSec - dt);
    }

    this.updateObjectiveMarkers(dt, pct);
  }

  private completeRoadObstacleClear(ob: RoadObstacleActor, onFootBonus: boolean): void {
    if (ob.cleared) return;
    ob.cleared = true;
    ob.progress = 1;
    ob.mesh.visible = false;
    this.clearSnowSync(ob.x, ob.z, 2.5, 0, 0, false);
    const storm = getStormConfig(this.save.stormLevel, this.settings.difficulty);
    const veh = VEHICLE_DEFS.find((v) => v.id === this.fleet.vehicleId) ?? VEHICLE_DEFS[0];
    const base = ob.kind === 'fallen_tree' ? 34 : 30;
    const reward = Math.round((base + (onFootBonus ? 8 : 0)) * storm.coinMultiplier * veh.coinMult);
    this.awardShiftCoins(reward, true);
    this.jobsCompleted += 1;
    this.shiftObstaclesDone += 1;
    this.turbo = Math.min(100, this.turbo + 22);
    this.hitstopTimer = 0.038;
    this.shakeIntensity = Math.min(0.55, this.shakeIntensity + 0.28);
    this.audio.playDriftSmash();
    this.vibrate([18, 28, 18]);
    this.burstParticles(ob.x, 0.85, ob.z, 22, 'gold', 5.8);
    this.burstParticles(ob.x, 0.65, ob.z, 18, 'snow', 6.5);
    const lang = this.settings.language;
    const label = ob.kind === 'fallen_tree' ? t(lang, 'fallenTreeCleared') : t(lang, 'stalledCarCleared');
    this.spawnPopup(`${label} +$${reward}!`, ob.x, 2.5, ob.z, '#FFB84D', 'lg');
    this.emitSnapshot();
  }

  private finalizeShiftSummary(
    playMode: PlayMode,
    storm: ReturnType<typeof getStormConfig>,
    clearedPct: number,
    shiftBonus: number,
    medal: TimeAttackMedal | undefined,
    failed: boolean,
  ): ShiftSummary {
    const parTimeSec =
      playMode === 'timeAttack'
        ? this.settings.difficulty === 'easy'
          ? 115
          : this.settings.difficulty === 'hard'
            ? 78
            : 92
        : Math.round(115 + (storm.level - 1) * 18);
    const truckConditionPct = Math.round(this.truckCondition);
    const rescuesCount = this.shiftRescuesDone;
    const sidewalksCount = this.shiftSidewalksDone;
    const obstaclesCount = this.shiftObstaclesDone;
    const jobsCount = this.shiftTownJobsDone;
    const missionsDone = rescuesCount + sidewalksCount + obstaclesCount + jobsCount;
    const missionsTarget = 3;

    const timePass = !failed && this.shiftTime <= parTimeSec;
    const healthPass = !failed && truckConditionPct >= 75;
    const missionsPass = !failed && missionsDone >= missionsTarget;
    const passedPillars = (timePass ? 1 : 0) + (healthPass ? 1 : 0) + (missionsPass ? 1 : 0);

    const stars: 0 | 1 | 2 | 3 = failed
      ? 0
      : passedPillars >= 2
        ? 3
        : passedPillars === 1 || clearedPct >= 92
          ? 2
          : 1;

    const starBonus =
      stars === 3
        ? Math.round(105 * storm.coinMultiplier)
        : stars === 2
          ? Math.round(45 * storm.coinMultiplier)
          : 0;

    // Settle deferred shift coins atomically upon completion (35% salvage on Time Attack timeout)
    const rawPending = this.pendingShiftCoins;
    const pendingWorkCoins = failed ? Math.round(rawPending * 0.35) : rawPending;
    const salvagePct = failed && rawPending > 0 ? 35 : undefined;
    this.pendingShiftCoins = 0;

    const cashoutTotal = pendingWorkCoins + shiftBonus + starBonus;
    if (cashoutTotal > 0) {
      this.grantCoins(cashoutTotal, true);
    }

    const bestStarsMap = { ...(this.save.bestStars ?? {}) };
    if (!failed && stars > (bestStarsMap[storm.level] ?? 0)) {
      bestStarsMap[storm.level] = stars;
      this.save.bestStars = bestStarsMap;
      this.persistSave(true);
    }
    const bestStarsForLevel = Math.max(stars, bestStarsMap[storm.level] ?? 0);

    if (!failed) {
      for (let i = 0; i < this.villagers.length; i++) {
        this.villagers[i].cheerTimer = 5.5;
      }
    }

    const nextLevel = storm.level + 1;
    const nextCfg = getStormConfig(nextLevel, this.settings.difficulty);
    const nextTown = previewTownMeta(nextLevel, this.mapSeedOffset, this.settings.mapPreset);
    const nextStormPreview: NextStormPreview | null =
      playMode === 'timeAttack'
        ? null
        : {
            level: nextLevel,
            name: nextCfg.name,
            biomeLabel: nextTown.biomeLabel,
            archetypeLabel: nextTown.archetypeLabel,
            targetPct: nextCfg.targetPct,
            coinMultiplier: nextCfg.coinMultiplier,
          };

    return {
      playMode,
      stormLevel: storm.level,
      stormName: storm.name,
      clearedPct,
      shiftBonus,
      starBonus,
      stars,
      bestStarsForLevel,
      parTimeSec,
      truckConditionPct,
      missionsDone,
      missionsTarget,
      rescuesCount,
      sidewalksCount,
      obstaclesCount,
      jobsCount,
      spotlessBonus: 0,
      bestCombo: this.shiftBestCombo,
      timeSeconds: this.shiftTime,
      pendingWorkCoins,
      coinsEarnedThisShift: this.shiftCoinsEarned,
      salvagePct,
      medal,
      failed,
      storyNote: this.storyLastNote || this.save.lastStoryNote,
      storyWarmth: this.save.storyWarmth ?? 0,
      nextStormPreview,
    };
  }

  private getCurrentStoryDay(): number {
    return Math.max(1, this.save.storyDay ?? this.save.stormLevel);
  }

  private resetStoryDayState(): void {
    this.storyPhase = 'work';
    this.storyCoffeeDone = false;
    this.storyMailDone = false;
    this.storyHearthDone = false;
    this.storyEveningDone = false;
    this.storyPorchAwarded = false;
    this.storyHomeSpot = null;
    this.storyDialogue = null;
    this.storyReadyToReturn = false;
    this.storyLastNote = '';
  }

  private buildPlayerHomeCorner(map: TownMap): void {
    // Pick a clean unobstructed snow spot close to garagePad / truckSpawn
    const gp = map.garagePad;
    const sp = map.truckSpawn;
    const limit = ROAD_BOUND_LIMIT - 4.5;
    let bestX = gp.x + 8.5;
    let bestZ = gp.z - 2.5;
    let found = false;

    for (const dist of [7.2, 8.8, 10.6, 12.6, 14.5]) {
      if (found) break;
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const cx = gp.x + Math.cos(ang) * dist;
        const cz = gp.z + Math.sin(ang) * dist;
        if (Math.abs(cx) > limit || Math.abs(cz) > limit) continue;
        if (map.getRoadSurfaceAt(cx, cz) !== 'snow') continue;
        if (map.buildings.some((b) => Math.hypot(cx - b.x, cz - b.z) < 6.4)) continue;
        if (Math.hypot(cx - sp.x, cz - sp.z) < 4.6) continue;
        if (map.trees.some((tr) => Math.hypot(cx - tr.x, cz - tr.z) < 2.8)) continue;
        bestX = cx;
        bestZ = cz;
        found = true;
        break;
      }
    }

    const rotY = Math.atan2(sp.x - bestX, sp.z - bestZ);
    this.homeAnchor = { x: bestX, z: bestZ, rotY };

    const rig = createPlayerHomeCorner();
    rig.group.position.set(bestX, 0, bestZ);
    rig.group.rotation.y = rotY;
    this.townGroup.add(rig.group);
    this.homeRig = rig;

    const cabin = createCabinInteriorRig();
    // Position cabin interior safely underground below home anchor
    cabin.group.position.set(bestX, -22, bestZ);
    this.townGroup.add(cabin.group);
    this.cabinRig = cabin;

    const beacon = createObjectiveBeaconPillar('#FFD452', 7.5);
    beacon.position.set(bestX, 0, bestZ);
    beacon.visible = false;
    this.townGroup.add(beacon);
    this.homeBeacon = beacon;
  }

  private homeLocalToWorld(lx: number, lz: number): { x: number; z: number } {
    const cos = Math.cos(this.homeAnchor.rotY);
    const sin = Math.sin(this.homeAnchor.rotY);
    return {
      x: this.homeAnchor.x + lx * cos + lz * sin,
      z: this.homeAnchor.z - lx * sin + lz * cos,
    };
  }

  private beginMorningHomePhase(): void {
    this.storyPhase = 'morning_home';
    this.cabinActive = false;
    if (this.cabinRig) {
      this.cabinRig.group.position.set(this.homeAnchor.x, -22, this.homeAnchor.z);
    }
    this.storyCoffeeDone = false;
    this.storyMailDone = false;
    this.storyHearthDone = false;
    this.storyEveningDone = false;
    this.storyPorchAwarded = false;
    this.storyDialogue = null;
    this.storyHomeSpot = null;
    this.storyReadyToReturn = false;

    // Apply carry-over morning perk chosen the night before
    const perk = this.save.pendingMorningPerk ?? 'none';
    if (perk !== 'none') {
      const lang = this.settings.language;
      if (perk === 'turbo_boost') this.turbo = Math.min(100, this.turbo + 25);
      else if (perk === 'tip_jar') this.grantCoins(25, true);
      else if (perk === 'warm_engine') this.truckFuel = 100;
      else if (perk === 'neighbor_heart') {
        this.save.storyWarmth = (this.save.storyWarmth ?? 0) + 1;
      }
      this.save.pendingMorningPerk = 'none';
      this.persistSave(false);
      const label = getPerkLabel(perk, lang);
      if (label) {
        this.spawnPopup(label, this.homeAnchor.x, 3.6, this.homeAnchor.z, '#4EA876', 'md');
      }
    }

    // Spawn player standing warmly on foot right in front of their porch
    const front = this.homeLocalToWorld(0, 2.25);
    this.onFoot = true;
    this.playerX = front.x;
    this.playerZ = front.z;
    this.playerHeading = this.homeAnchor.rotY;
    this.resetOnFootCamera(this.playerHeading);
    this.playerVelX = 0;
    this.playerVelZ = 0;
    this.playerWalkPhase = 0;
    this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
    this.playerRig.root.rotation.y = this.playerHeading;
    this.playerRig.root.visible = true;
    this.parkedTruckMarker.position.set(this.truckX, 0, this.truckZ);
    this.parkedTruckMarker.visible = true;
    this.storyMorningStartX = this.truckX;
    this.storyMorningStartZ = this.truckZ;
    this.updateStoryHomeSpot();
  }

  private updateStoryHomeSpot(): void {
    if (this.playMode !== 'shift' || this.mode !== 'playing' || !this.homeRig) {
      if (this.storyHomeSpot !== null) {
        this.storyHomeSpot = null;
      }
      return;
    }

    const lang = this.settings.language;
    const ax = this.onFoot ? this.playerX : this.truckX;
    const az = this.onFoot ? this.playerZ : this.truckZ;

    // Optional porch-shoveling delight bonus when clearing right outside home
    if (
      this.onFoot &&
      this.storyPhase === 'morning_home' &&
      !this.storyPorchAwarded &&
      Math.hypot(this.playerX - this.homeAnchor.x, this.playerZ - this.homeAnchor.z) < 4.5 &&
      this.onFootShovelSwing > 0.5
    ) {
      this.storyPorchAwarded = true;
      this.save.storyWarmth = (this.save.storyWarmth ?? 0) + 1;
      this.grantCoins(12, true);
      this.persistSave(false);
      this.spawnPopup(
        lang === 'en' ? 'Porch cleared! +$12' : 'Teras bersih! +$12',
        this.homeAnchor.x,
        3.2,
        this.homeAnchor.z,
        '#4EA876',
        'md',
      );
    }

    let nextSpot: StoryHomeSpotInfo | null = null;
    if (this.storyPhase === 'morning_home' && this.onFoot) {
      const candidates: { kind: StorySpotKind; lx: number; lz: number; done: boolean; label: string; r: number }[] = [
        {
          kind: 'coffee',
          lx: -1.65,
          lz: 0.45,
          done: this.storyCoffeeDone,
          label: lang === 'en' ? 'Morning Coffee' : 'Kopi Pagi',
          r: 2.35,
        },
        {
          kind: 'mail',
          lx: 2.42,
          lz: 1.98,
          done: this.storyMailDone,
          label: lang === 'en' ? 'Read Mail' : 'Baca Surat',
          r: 2.3,
        },
        {
          kind: 'hearth',
          lx: 1.55,
          lz: 0.45,
          done: this.storyHearthDone,
          label: lang === 'en' ? 'Hearth & Radio' : 'Tungku & Radio',
          r: 2.35,
        },
      ];
      let bestDist = Infinity;
      for (const c of candidates) {
        if (c.done) continue;
        const w = this.homeLocalToWorld(c.lx, c.lz);
        const d = Math.hypot(ax - w.x, az - w.z);
        if (d <= c.r && d < bestDist) {
          bestDist = d;
          nextSpot = { kind: c.kind, label: c.label, done: false };
        }
      }
    } else if (
      (this.storyPhase === 'morning_home' && !this.storyCoffeeDone) ||
      (this.storyPhase === 'evening_home' && !this.storyEveningDone)
    ) {
      const porchDist = Math.hypot(ax - this.homeAnchor.x, az - this.homeAnchor.z);
      if (porchDist <= (this.onFoot ? 3.4 : 6.0)) {
        nextSpot = {
          kind: 'door',
          label: this.cabinActive
            ? (lang === 'en' ? 'Step Outside to Porch' : 'Keluar ke Teras')
            : (lang === 'en' ? 'Enter Cozy Cabin' : 'Masuk ke Dalam Rumah'),
          done: false,
        };
      }
    }

    const changed =
      (nextSpot?.kind ?? null) !== (this.storyHomeSpot?.kind ?? null) ||
      (nextSpot?.label ?? '') !== (this.storyHomeSpot?.label ?? '');
    this.storyHomeSpot = nextSpot;
    if (changed) {
      this.emitSnapshot();
    }
  }

  public interactStorySpot(): void {
    if (this.mode !== 'playing' || !this.storyHomeSpot || this.storyDialogue) return;
    this.audio.unlock();
    const lang = this.settings.language;
    const day = this.getCurrentStoryDay();
    const storm = getStormConfig(this.save.stormLevel, this.settings.difficulty);
    const kind = this.storyHomeSpot.kind;

    if (kind === 'coffee') {
      this.storyDialogue = getMorningCoffeeDialogue(day, lang);
    } else if (kind === 'mail') {
      this.storyDialogue = getMorningMailDialogue(day, lang);
    } else if (kind === 'hearth') {
      this.storyDialogue = getMorningHearthDialogue(day, storm.name, lang);
    } else if (kind === 'door') {
      if (!this.cabinActive) {
        // Step inside the 3D cabin interior!
        this.cabinActive = true;
        if (this.cabinRig) {
          // Bring cabin interior up to player view height
          this.cabinRig.group.position.set(this.homeAnchor.x, 0, this.homeAnchor.z);
        }
        this.playerX = this.homeAnchor.x;
        this.playerZ = this.homeAnchor.z - 1.8;
        this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
        this.spawnPopup(
          lang === 'en' ? 'Entered cozy cabin interior' : 'Masuk ke dalam kabin hangat',
          this.playerX,
          2.6,
          this.playerZ,
          '#FFD452',
          'md',
        );
        this.emitSnapshot();
        return;
      } else {
        // Step outside back to porch
        this.cabinActive = false;
        if (this.cabinRig) {
          this.cabinRig.group.position.set(this.homeAnchor.x, -22, this.homeAnchor.z);
        }
        const front = this.homeLocalToWorld(0, 2.25);
        this.playerX = front.x;
        this.playerZ = front.z;
        this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
        if (this.storyPhase === 'evening_home') {
          this.storyDialogue = getEveningHomeDialogue(
            {
              day,
              clearedPct: this.snowSystem.getClearedPct(),
              rescuesDone: this.shiftRescuesDone,
              obstaclesDone: this.shiftObstaclesDone,
              warmth: this.save.storyWarmth ?? 0,
            },
            lang,
          );
        }
      }
    }
    this.held.clear();
    this.audio.playComboTick(3);
    this.emitSnapshot();
  }

  public chooseStoryOption(choiceId: string): void {
    const dlg = this.storyDialogue;
    if (!dlg) return;
    const choice = dlg.choices.find((c) => c.id === choiceId) ?? dlg.choices[0];
    const eff = choice.effect;
    const lang = this.settings.language;

    if (eff.coins) this.grantCoins(eff.coins, true);
    if (eff.turbo) this.turbo = Math.min(100, this.turbo + eff.turbo);
    if (eff.fuel) this.truckFuel = Math.min(100, this.truckFuel + eff.fuel);
    if (eff.condition) this.truckCondition = Math.min(100, this.truckCondition + eff.condition);
    if (eff.warmth) this.save.storyWarmth = (this.save.storyWarmth ?? 0) + eff.warmth;
    if (eff.nextMorningPerk) this.save.pendingMorningPerk = eff.nextMorningPerk;

    const note = lang === 'en' ? eff.noteEn : eff.noteId;
    this.storyLastNote = note;
    this.save.lastStoryNote = note;

    if (dlg.spot === 'coffee') this.storyCoffeeDone = true;
    else if (dlg.spot === 'mail') this.storyMailDone = true;
    else if (dlg.spot === 'hearth') this.storyHearthDone = true;
    else if (dlg.spot === 'door') this.storyEveningDone = true;

    this.storyDialogue = null;
    this.storyHomeSpot = null;
    this.persistSave(false);
    this.audio.playBellPickup();
    this.burstParticles(this.onFoot ? this.playerX : this.truckX, 2.0, this.onFoot ? this.playerZ : this.truckZ, 12, 'gold', 3.4);

    if (dlg.spot === 'door' || this.cabinActive) {
      this.cabinActive = false;
      if (this.cabinRig) {
        this.cabinRig.group.position.set(this.homeAnchor.x, -22, this.homeAnchor.z);
      }
      // Advance story day for tomorrow and complete shift warmly
      this.save.storyDay = this.getCurrentStoryDay() + 1;
      this.persistSave(true);
      this.completeShiftFromStory();
      return;
    }

    this.spawnPopup(choice.badge, this.playerX, 2.8, this.playerZ, '#FFD452', 'md');
    this.emitSnapshot();
  }

  public skipMorningHome(): void {
    if (this.playMode !== 'shift' || this.storyPhase !== 'morning_home') return;
    this.audio.unlock();
    this.storyDialogue = null;
    this.storyHomeSpot = null;
    if (this.onFoot) {
      this.onFoot = false;
      this.onFootCamPointerId = null;
      this.playerRig.root.visible = false;
      this.parkedTruckMarker.visible = false;
      this.nearTruck = false;
    }
    this.storyPhase = 'commute';
    this.storyMorningStartX = this.truckX;
    this.storyMorningStartZ = this.truckZ;
    this.audio.playComboTick(4);
    this.spawnPopup(
      this.settings.language === 'en' ? 'Heading out to work!' : 'Berangkat kerja!',
      this.truckX,
      3.1,
      this.truckZ,
      '#FFD452',
      'md',
    );
    this.emitSnapshot();
  }

  public finishShiftNow(): void {
    if (this.playMode !== 'shift' || !this.storyReadyToReturn) return;
    this.storyDialogue = null;
    this.storyHomeSpot = null;
    this.save.storyDay = this.getCurrentStoryDay() + 1;
    this.persistSave(true);
    this.completeShiftFromStory();
  }

  private completeShiftFromStory(): void {
    const storm = getStormConfig(this.save.stormLevel, this.settings.difficulty);
    const pct = this.snowSystem.getClearedPct();
    const shiftBonus = Math.round(95 * storm.coinMultiplier);
    this.recordQuestProgress('shiftsCleared', 1);
    this.recordAchievement('shiftsCleared', 1);
    this.audio.playShiftComplete();
    this.onLeaderboardSubmit?.({
      bestCombo: this.save.bestCombo,
      bestComboCash: this.save.bestComboCash,
      timeAttackSec: null,
      medal: null,
      stormLevel: storm.level,
      vehicleId: this.fleet.vehicleId,
    });
    this.shiftSummary = this.finalizeShiftSummary(this.playMode, storm, pct, shiftBonus, undefined, false);
    this.storyReadyToReturn = false;
    this.mode = 'shiftComplete';
    this.held.clear();
    this.emitSnapshot();
  }

  private clampToWorldObstacles(x: number, z: number, radius: number): { x: number; z: number } {
    let rx = Math.max(-ROAD_BOUND_LIMIT, Math.min(ROAD_BOUND_LIMIT, x));
    let rz = Math.max(-ROAD_BOUND_LIMIT, Math.min(ROAD_BOUND_LIMIT, z));
    const boxes = this.currentMap.boxObstacles;
    for (let i = 0; i < boxes.length; i++) {
      const box = boxes[i];
      const cx = Math.max(box.x - box.halfW, Math.min(box.x + box.halfW, rx));
      const cz = Math.max(box.z - box.halfD, Math.min(box.z + box.halfD, rz));
      const dx = rx - cx;
      const dz = rz - cz;
      const dSq = dx * dx + dz * dz;
      if (dSq < radius * radius && dSq > 0.0001) {
        const dist = Math.sqrt(dSq);
        rx += (dx / dist) * (radius - dist);
        rz += (dz / dist) * (radius - dist);
      }
    }
    const circles = this.currentMap.circleObstacles;
    for (let i = 0; i < circles.length; i++) {
      const c = circles[i];
      const dx = rx - c.x;
      const dz = rz - c.z;
      const minD = c.radius + radius;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD && dSq > 0.0001) {
        const dist = Math.sqrt(dSq);
        rx = c.x + (dx / dist) * minD;
        rz = c.z + (dz / dist) * minD;
      }
    }
    return { x: rx, z: rz };
  }

  private updateObjectiveMarkers(dt: number, pct: number): void {
    this.nearestScanTimer -= dt;
    if (this.nearestScanTimer > 0) return;
    this.nearestScanTimer = 0.14;

    const lang = this.settings.language;
    const ax = this.onFoot ? this.playerX : this.truckX;
    const az = this.onFoot ? this.playerZ : this.truckZ;
    const arrows: GuideArrow[] = [];

    const projectArrow = (
      kind: GuideArrow['kind'],
      wx: number,
      wz: number,
      label: string,
    ): void => {
      const distM = Math.round(Math.hypot(wx - ax, wz - az));
      _tmpVec.set(wx, 1.5, wz).project(this.camera);
      let sx = _tmpVec.x;
      let sy = _tmpVec.y;
      const behind = _tmpVec.z > 1;
      if (behind) {
        sx = -sx;
        sy = -sy;
      }
      const offscreen = behind || Math.abs(sx) > 0.84 || Math.abs(sy) > 0.84;
      const angleDeg = (Math.atan2(sy, sx) * 180) / Math.PI;
      // Always include every active objective (never drop when on-screen!)
      arrows.push({ kind, angleDeg, distanceM: distM, label, offscreen });
    };

    // 0. Return Home beacon (highest priority when shift target is cleared!)
    if (this.playMode === 'shift' && this.storyPhase === 'evening_home' && !this.storyEveningDone) {
      projectArrow('fuel', this.homeAnchor.x, this.homeAnchor.z, lang === 'en' ? 'Home' : 'Rumah');
    }

    // 1. Active Tow / Delivery Job (highest priority)
    if (this.towJob && this.towJob.active && this.towJob.hitched) {
      projectArrow('tow', this.currentMap.garagePad.x, this.currentMap.garagePad.z, t(lang, 'garageLabel'));
    } else if (this.deliveryJob && this.deliveryJob.active && this.deliveryJob.carrying) {
      projectArrow('delivery', this.deliveryJob.dropX, this.deliveryJob.dropZ, t(lang, 'dropoffLabel'));
    } else if (this.towJob && this.towJob.active) {
      projectArrow('tow', this.towJob.x, this.towJob.z, t(lang, 'towLabel'));
    } else if (this.deliveryJob && this.deliveryJob.active) {
      projectArrow('delivery', this.deliveryJob.pickupX, this.deliveryJob.pickupZ, t(lang, 'deliveryLabel'));
    }

    // 2. Nearest active Driveway Rescue
    let bestRescue: RescueActor | null = null;
    let bestRescueD = Infinity;
    for (let i = 0; i < this.rescues.length; i++) {
      const r = this.rescues[i];
      if (r.completed) continue;
      const d = Math.hypot(r.x - ax, r.z - az);
      if (d < bestRescueD) {
        bestRescueD = d;
        bestRescue = r;
      }
    }
    if (bestRescue) {
      projectArrow('rescue', bestRescue.x, bestRescue.z, t(lang, 'rescueLabel'));
    }

    // 2b. Nearest uncompleted on-foot sidewalk shoveling mission
    let bestSidewalk: SidewalkJobActor | null = null;
    let bestSidewalkD = Infinity;
    for (let i = 0; i < this.sidewalkJobs.length; i++) {
      const sj = this.sidewalkJobs[i];
      if (sj.completed) continue;
      const d = Math.hypot(sj.x - ax, sj.z - az);
      if (d < bestSidewalkD) {
        bestSidewalkD = d;
        bestSidewalk = sj;
      }
    }
    if (bestSidewalk) {
      projectArrow('sidewalk', bestSidewalk.x, bestSidewalk.z, t(lang, 'sidewalkLabel'));
    }

    // 2c. Nearest uncleared road obstacle (fallen tree / stalled car) when close or past mid-shift
    let bestObs: RoadObstacleActor | null = null;
    let bestObsD = Infinity;
    for (let i = 0; i < this.roadObstacles.length; i++) {
      const ob = this.roadObstacles[i];
      if (ob.cleared) continue;
      const d = Math.hypot(ob.x - ax, ob.z - az);
      if (d < bestObsD) {
        bestObsD = d;
        bestObs = ob;
      }
    }
    if (bestObs && (bestObsD < 26 || pct >= 55)) {
      projectArrow('obstacle', bestObs.x, bestObs.z, t(lang, 'obstacleLabel'));
    }

    // 3. Parked snowplow truck & Garage Fuel Pump markers when walking on foot
    if (this.onFoot) {
      projectArrow('truck', this.truckX, this.truckZ, t(lang, 'parkedTruck'));
      if (!this.carryingFuelCan && this.truckFuel <= 20) {
        projectArrow('fuel', this.fuelCanX, this.fuelCanZ, t(lang, 'fuelPumpLabel'));
      }
    }

    // 4. Generic snow patch: no permanent 3D pillar; only add subtle off-screen arrow during final cleanup
    this.snowObjectiveMarker.visible = false;
    if (pct >= 88 && pct < 99 && this.playMode !== 'zen') {
      const nearest = this.snowSystem.findNearestUncleared(ax, az);
      if (nearest) {
        const distM = Math.round(Math.hypot(nearest.x - ax, nearest.z - az));
        _tmpVec.set(nearest.x, 1.5, nearest.z).project(this.camera);
        let sx = _tmpVec.x;
        let sy = _tmpVec.y;
        const behind = _tmpVec.z > 1;
        if (behind) {
          sx = -sx;
          sy = -sy;
        }
        const offscreen = behind || Math.abs(sx) > 0.84 || Math.abs(sy) > 0.84;
        if (offscreen) {
          const angleDeg = (Math.atan2(sy, sx) * 180) / Math.PI;
          arrows.push({ kind: 'snow', angleDeg, distanceM: distM, label: t(lang, 'snowLabel'), offscreen: true });
        }
      }
    }

    this.guideArrows = arrows;
    this.pointerAngleDeg = arrows.find((a) => a.kind === 'snow')?.angleDeg ?? null;
  }

  private getDriftCoinMultiplier(): number {
    return 1 + Math.max(0, this.driftCombo - 1) * 0.45;
  }

  private bankCombo(): void {
    if (this.driftPendingCoins <= 0.4) {
      this.driftCombo = 1;
      this.driftCharge = 0;
      this.driftTimer = 0;
      this.driftPendingCoins = 0;
      return;
    }
    const mult = this.getDriftCoinMultiplier();
    const total = Math.max(1, Math.round(this.driftPendingCoins * mult));
    this.awardShiftCoins(total, true);
    this.recordQuestProgress('comboCash', total, true);
    if (total > this.save.bestComboCash) {
      this.save.bestComboCash = total;
      this.persistSave(false);
    }
    if (this.driftCombo >= 2) {
      this.audio.playComboCashIn(this.driftCombo);
      this.burstParticles(this.truckX, 1.8, this.truckZ, 12 + this.driftCombo * 2, 'gold', 4.8);
      this.spawnPopup(`+$${total} (${this.driftCombo}x!)`, this.truckX, 2.8, this.truckZ, '#FFD452', 'lg');
    } else {
      this.spawnPopup(`+$${total}`, this.truckX, 2.4, this.truckZ, '#FFE8A0', 'md');
    }
    this.driftCombo = 1;
    this.driftCharge = 0;
    this.driftTimer = 0;
    this.driftPendingCoins = 0;
  }

  private awardShiftCoins(amount: number, saveNow: boolean): void {
    if (amount <= 0) return;
    if (this.playMode === 'zen') {
      const zenAmount = Math.max(1, Math.round(amount * 0.45));
      this.grantCoins(zenAmount, saveNow);
      return;
    }
    if (this.shiftTriggered) {
      // Shift already cleared (player chose "Keep Plowing"), credit directly
      this.grantCoins(amount, saveNow);
      return;
    }
    this.pendingShiftCoins += amount;
  }

  private grantCoins(amount: number, saveNow: boolean): void {
    if (amount <= 0) return;
    this.save.coins += amount;
    this.save.totalCoinsEarned += amount;
    this.shiftCoinsEarned += amount;
    if (saveNow) this.persistSave(false);
  }

  private resolveCollisions(): void {
    const truckRadius = 1.48;
    let bounced = false;

    // Soft outer village perimeter clamp
    if (this.truckX < -ROAD_BOUND_LIMIT) {
      this.truckX = -ROAD_BOUND_LIMIT;
      if (this.velX < -2) {
        this.velX *= -0.35;
        bounced = true;
      } else {
        this.velX = 0;
      }
    } else if (this.truckX > ROAD_BOUND_LIMIT) {
      this.truckX = ROAD_BOUND_LIMIT;
      if (this.velX > 2) {
        this.velX *= -0.35;
        bounced = true;
      } else {
        this.velX = 0;
      }
    }
    if (this.truckZ < -ROAD_BOUND_LIMIT) {
      this.truckZ = -ROAD_BOUND_LIMIT;
      if (this.velZ < -2) {
        this.velZ *= -0.35;
        bounced = true;
      } else {
        this.velZ = 0;
      }
    } else if (this.truckZ > ROAD_BOUND_LIMIT) {
      this.truckZ = ROAD_BOUND_LIMIT;
      if (this.velZ > 2) {
        this.velZ *= -0.35;
        bounced = true;
      } else {
        this.velZ = 0;
      }
    }

    // Building AABB collisions (dynamic per procedural map)
    const boxes = this.currentMap.boxObstacles;
    for (let i = 0; i < boxes.length; i++) {
      const box = boxes[i];
      const cx = Math.max(box.x - box.halfW, Math.min(box.x + box.halfW, this.truckX));
      const cz = Math.max(box.z - box.halfD, Math.min(box.z + box.halfD, this.truckZ));
      const dx = this.truckX - cx;
      const dz = this.truckZ - cz;
      const dSq = dx * dx + dz * dz;
      if (dSq < truckRadius * truckRadius && dSq > 0.0001) {
        const dist = Math.sqrt(dSq);
        const nx = dx / dist;
        const nz = dz / dist;
        const push = truckRadius - dist;
        this.truckX += nx * push;
        this.truckZ += nz * push;
        const vn = this.velX * nx + this.velZ * nz;
        if (vn < -1.2) {
          this.velX -= 1.38 * vn * nx;
          this.velZ -= 1.38 * vn * nz;
          if (Math.abs(vn) > 3.5) bounced = true;
        }
      }
    }

    // Plaza center island circle collisions
    const circles = this.currentMap.circleObstacles;
    for (let i = 0; i < circles.length; i++) {
      const c = circles[i];
      const dx = this.truckX - c.x;
      const dz = this.truckZ - c.z;
      const minD = c.radius + truckRadius;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD && dSq > 0.0001) {
        const dist = Math.sqrt(dSq);
        const nx = dx / dist;
        const nz = dz / dist;
        this.truckX = c.x + nx * minD;
        this.truckZ = c.z + nz * minD;
        const vn = this.velX * nx + this.velZ * nz;
        if (vn < -1.0) {
          this.velX -= 1.35 * vn * nx;
          this.velZ -= 1.35 * vn * nz;
          if (Math.abs(vn) > 3.8) bounced = true;
        }
      }
    }

    if (bounced) {
      const ramLv = this.save.upgrades.ram ?? 0;
      const ramFactor =
        Math.max(0.2, 1 - ramLv * 0.16) * (this.fleet.vehicleId === 'bulldozer' ? 0.65 : 1);
      this.truckCondition = Math.max(0, this.truckCondition - 6.5 * ramFactor);
      this.shakeIntensity = Math.min(0.45, this.shakeIntensity + 0.22 * ramFactor);
      this.audio.playBump();
      this.vibrate(22);
    }
  }

  private stepAtmosphere(dt: number): void {
    const lang = this.settings.language;
    const isWeatherActiveMode =
      this.mode === 'playing' && (this.playMode === 'shift' || this.playMode === 'season');

    // Dynamic Weather Director (Shift Badai & Kampanye Musim only)
    if (isWeatherActiveMode) {
      if (this.weatherType === 'clear') {
        if (this.pendingWeatherType) {
          this.pendingWeatherTimer -= dt;
          if (this.pendingWeatherTimer <= 0) {
            this.weatherType = this.pendingWeatherType;
            this.pendingWeatherType = null;
            this.weatherDurationLeft = 14 + Math.random() * 8;
            this.weatherIntensity = 1.0;
            if (this.weatherType === 'blizzard') {
              this.squallActive = true;
              this.squallDustTimer = 0.5;
              this.snowfallGeo.setDrawRange(0, this.getEffectiveSnowfallCount(this.save.stormLevel));
            } else if (this.weatherType === 'gale') {
              this.windActive = true;
              const dirs: { x: number; z: number; label: string }[] = [
                { x: 1, z: 0, label: 'Timur' },
                { x: -1, z: 0, label: 'Barat' },
                { x: 0, z: 1, label: 'Selatan' },
                { x: 0, z: -1, label: 'Utara' },
              ];
              const pick = dirs[Math.floor(Math.random() * dirs.length)];
              this.windDirX = pick.x;
              this.windDirZ = pick.z;
              this.windDirLabel = pick.label;
            }
          }
        } else {
          this.weatherCycleTimer -= dt;
          if (this.weatherCycleTimer <= 0) {
            // Trigger randomized dramatic storm event
            const choices: WeatherType[] = ['blizzard', 'gale', 'iceStorm'];
            const nextEvent = choices[Math.floor(Math.random() * choices.length)];
            this.pendingWeatherType = nextEvent;
            this.pendingWeatherTimer = 4.0;
            this.weatherAlertActive = true;
            if (nextEvent === 'blizzard') {
              this.weatherAlertTitle = t(lang, 'blizzardWarningTitle');
              this.weatherAlertDesc = t(lang, 'blizzardWarningDesc');
            } else if (nextEvent === 'gale') {
              this.weatherAlertTitle = t(lang, 'galeWarningTitle');
              this.weatherAlertDesc = t(lang, 'galeWarningDesc');
            } else {
              this.weatherAlertTitle = t(lang, 'iceWarningTitle');
              this.weatherAlertDesc = t(lang, 'iceWarningDesc');
            }
            this.audio.playWeatherAlertChime();
            this.vibrate(30);
            this.spawnPopup(this.weatherAlertTitle, this.truckX, 3.2, this.truckZ, '#FF8A38', 'lg');
          }
        }
      } else {
        // Storm is currently active
        this.weatherDurationLeft -= dt;
        if (this.weatherDurationLeft < 8) {
          this.weatherAlertActive = false;
        }

        if (this.weatherType === 'blizzard') {
          this.squallDustTimer -= dt;
          if (this.squallDustTimer <= 0) {
            this.squallDustTimer = 1.0;
            // Fresh snow dusting on roads during whiteout blizzard
            const roads = this.currentMap.roads;
            if (roads.length > 0) {
              for (let i = 0; i < 2; i++) {
                const r = roads[Math.floor(Math.random() * roads.length)];
                const rx = r.cx + (Math.random() - 0.5) * Math.max(2, r.w * 0.45);
                const rz = r.cz + (Math.random() - 0.5) * Math.max(2, r.d * 0.45);
                this.snowSystem.addLightSnowfall(rx, rz, 4.8, 0.08);
              }
            }
          }
        }

        if (this.weatherDurationLeft <= 0) {
          this.weatherType = 'clear';
          this.squallActive = false;
          this.windActive = false;
          this.weatherIntensity = 0;
          this.weatherAlertActive = false;
          this.weatherCycleTimer = 22 + Math.random() * 16;
          this.snowfallGeo.setDrawRange(0, this.getEffectiveSnowfallCount(this.save.stormLevel));
          this.spawnPopup(t(lang, 'stormClearingTitle'), this.truckX, 3.0, this.truckZ, '#80F0C2', 'md');
        }
      }
    }

    // Dynamic wind howl audio bed
    const stormWindIntensity =
      this.weatherType === 'blizzard'
        ? 0.95
        : this.weatherType === 'gale'
          ? 1.0
          : this.windActive
            ? 0.5
            : 0.04;
    this.audio.setStormWind(stormWindIntensity, this.windActive);

    // Update falling snow (visibly slanted by active wind gust & heavier during squall / blizzard)
    const count = this.getEffectiveSnowfallCount(this.save.stormLevel);
    const windBoostX = this.windActive ? this.windDirX * 8.6 : 0;
    const windBoostZ = this.windActive ? this.windDirZ * 8.6 : 0;
    const fallMult = this.weatherType === 'blizzard' ? 2.3 : this.squallActive ? 1.55 : 1.0;
    for (let k = 0; k < 16; k++) {
      SNOW_SWAY_LUT[k] = Math.sin(this.elapsed * 0.9 + k) * 0.35;
    }
    for (let i = 0; i < count; i++) {
      const o = i * 3;
      this.snowfallPos[o] += (this.snowfallVel[o] + windBoostX + SNOW_SWAY_LUT[i & 15]) * dt;
      this.snowfallPos[o + 1] -= this.snowfallVel[o + 1] * fallMult * dt;
      this.snowfallPos[o + 2] += (this.snowfallVel[o + 2] + windBoostZ) * dt;
      if (this.snowfallPos[o + 1] < 0) {
        this.snowfallPos[o + 1] = 24 + Math.random() * 5;
        this.snowfallPos[o] = (Math.random() - 0.5) * 124;
        this.snowfallPos[o + 2] = (Math.random() - 0.5) * 124;
      }
      if (this.snowfallPos[o] > 62) this.snowfallPos[o] -= 124;
      if (this.snowfallPos[o] < -62) this.snowfallPos[o] += 124;
      if (this.snowfallPos[o + 2] > 62) this.snowfallPos[o + 2] -= 124;
      if (this.snowfallPos[o + 2] < -62) this.snowfallPos[o + 2] += 124;
    }
    this.snowfallGeo.attributes.position.needsUpdate = true;

    // Dynamic time-of-day lighting cycle continuously shifting during gameplay (Morning -> Sunset -> Night -> Aurora -> Morning)
    if (this.mode === 'playing' && this.settings.timeOfDayMode === 'dynamic') {
      this.timeCycleElapsed += dt;
    }
    // 90 seconds cycle pace so day/night transitions are clearly observable during a normal shift
    const cyclePhase = (this.timeCycleElapsed / 90) % 2;
    let p = cyclePhase <= 1 ? cyclePhase : 2 - cyclePhase;
    if (this.settings.timeOfDayMode === 'morning') p = 0.0;
    else if (this.settings.timeOfDayMode === 'sunset') p = 0.38;
    else if (this.settings.timeOfDayMode === 'night') p = 0.70;
    else if (this.settings.timeOfDayMode === 'aurora') p = 0.95;
    else if (this.playMode === 'shift' && this.mode === 'playing') {
      // Gently cue dawn/morning at home and warm golden dusk when returning home
      if (this.storyPhase === 'morning_home') p = 0.04;
      else if (this.storyPhase === 'evening_home') p = 0.50;
    }
    const theme = this.currentMap.theme;
    // Keyframes: 0 morning (theme), 0.42 golden dusk, 0.74 blue night, 1.0 aurora night
    let label = 'Pagi';
    let keyInt = theme.keyInt;
    let hemiInt = theme.hemiInt;
    let rimInt = theme.rimInt;
    let exposure = theme.exposure;
    let nightFactor = 0;
    let auroraAlpha = 0;

    if (p < 0.42) {
      const k = p / 0.42;
      label = k > 0.65 ? 'Senja' : 'Pagi';
      _todSkyA.set(theme.skyHex);
      _todSkyB.set('#E6BA96');
      _todFogA.set(theme.fogHex);
      _todFogB.set('#DEAFA0');
      _todHemiSkyA.set(theme.hemiSky);
      _todHemiSkyB.set('#F2CEB0');
      _todHemiGndA.set(theme.hemiGround);
      _todHemiGndB.set('#5C5266');
      _todKeyA.set(theme.keyHex);
      _todKeyB.set('#FFBE78');
      _todRimA.set(theme.rimHex);
      _todRimB.set('#969BD0');
      _todBgOut.copy(_todSkyA).lerp(_todSkyB, k);
      _todFogOut.copy(_todFogA).lerp(_todFogB, k);
      keyInt = theme.keyInt * (1 - k * 0.1);
      hemiInt = theme.hemiInt * (1 - k * 0.12);
      nightFactor = k * 0.25;
    } else if (p < 0.74) {
      const k = (p - 0.42) / 0.32;
      label = k > 0.55 ? 'Malam' : 'Senja';
      _todSkyA.set('#E6BA96');
      _todSkyB.set('#283B58');
      _todFogA.set('#DEAFA0');
      _todFogB.set('#263650');
      _todHemiSkyA.set('#F2CEB0');
      _todHemiSkyB.set('#4D6D96');
      _todHemiGndA.set('#5C5266');
      _todHemiGndB.set('#1E2A3A');
      _todKeyA.set('#FFBE78');
      _todKeyB.set('#B4CCF0');
      _todRimA.set('#969BD0');
      _todRimB.set('#FFB870');
      _todBgOut.copy(_todSkyA).lerp(_todSkyB, k);
      _todFogOut.copy(_todFogA).lerp(_todFogB, k);
      keyInt = theme.keyInt * 0.9 - k * 1.15;
      hemiInt = theme.hemiInt * 0.88 - k * 0.26;
      rimInt = 0.58 + k * 0.15;
      exposure = 1.06 + k * 0.08;
      nightFactor = 0.25 + k * 0.55;
    } else {
      const k = (p - 0.74) / 0.26;
      label = k > 0.3 ? 'Aurora' : 'Malam';
      _todSkyA.set('#283B58');
      _todSkyB.set('#122238');
      _todFogA.set('#263650');
      _todFogB.set('#15263D');
      _todHemiSkyA.set('#4D6D96');
      _todHemiSkyB.set('#3A6A8C');
      _todHemiGndA.set('#1E2A3A');
      _todHemiGndB.set('#182436');
      _todKeyA.set('#B4CCF0');
      _todKeyB.set('#9EEAD8');
      _todRimA.set('#FFB870');
      _todRimB.set('#80F0C2');
      _todBgOut.copy(_todSkyA).lerp(_todSkyB, k);
      _todFogOut.copy(_todFogA).lerp(_todFogB, k);
      keyInt = Math.max(0.75, theme.keyInt * 0.9 - 1.15 - k * 0.15);
      hemiInt = Math.max(0.55, theme.hemiInt * 0.88 - 0.26);
      rimInt = 0.73 + k * 0.18;
      exposure = 1.14 + k * 0.08;
      nightFactor = 0.8 + k * 0.2;
      auroraAlpha = Math.min(0.42, k * 0.52);
    }

    // Dramatic storm weather overlays (dim sky, surge fog density, whiteout)
    if (this.weatherType === 'blizzard') {
      const stormGrey = new THREE.Color('#3A4B5C');
      const stormSky = new THREE.Color('#2C3B4A');
      _todFogOut.lerp(stormGrey, 0.65);
      _todBgOut.lerp(stormSky, 0.6);
      keyInt *= 0.62;
      exposure = Math.max(0.92, exposure - 0.12);
    } else if (this.weatherType === 'gale') {
      const galeGrey = new THREE.Color('#4E6278');
      _todFogOut.lerp(galeGrey, 0.35);
    }

    const targetFogDensity =
      this.weatherType === 'blizzard'
        ? 0.022
        : this.weatherType === 'gale'
          ? 0.012
          : theme.fogDensity;
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = THREE.MathUtils.lerp(this.scene.fog.density, targetFogDensity, dt * 1.8);
      this.scene.fog.color.copy(_todFogOut);
    }

    this.timeOfDayLabel = label;
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(_todBgOut);
    }
    this.hemiLight.color.copy(_todHemiSkyA).lerp(_todHemiSkyB, Math.min(1, p < 0.42 ? p / 0.42 : p < 0.74 ? (p - 0.42) / 0.32 : (p - 0.74) / 0.26));
    this.hemiLight.groundColor.copy(_todHemiGndA).lerp(_todHemiGndB, Math.min(1, p < 0.42 ? p / 0.42 : p < 0.74 ? (p - 0.42) / 0.32 : (p - 0.74) / 0.26));
    this.keyLight.color.copy(_todKeyA).lerp(_todKeyB, Math.min(1, p < 0.42 ? p / 0.42 : p < 0.74 ? (p - 0.42) / 0.32 : (p - 0.74) / 0.26));
    this.rimLight.color.copy(_todRimA).lerp(_todRimB, Math.min(1, p < 0.42 ? p / 0.42 : p < 0.74 ? (p - 0.42) / 0.32 : (p - 0.74) / 0.26));
    this.keyLight.intensity = keyInt;
    this.hemiLight.intensity = hemiInt;
    this.rimLight.intensity = rimInt;
    this.renderer.toneMappingExposure = exposure;
    this.plazaWarm.intensity = 14 + nightFactor * 22;
    this.garageWarm.intensity = 16 + nightFactor * 20;

    // Brighten truck headlight cones automatically as twilight/night arrives or during blizzard (dim when stalled)
    const truckStalledNow = this.mode === 'playing' && (this.truckFuel <= 0 || this.truckCondition <= 0);
    for (let i = 0; i < this.truck.headlightCones.length; i++) {
      const m = this.truck.headlightCones[i].material as THREE.MeshBasicMaterial;
      m.opacity = truckStalledNow
        ? 0.03
        : Math.max(0.08 + nightFactor * 0.26, this.weatherType === 'blizzard' ? 0.38 : 0.08);
    }

    // Animate Aurora Borealis sky curtains
    if (this.aurora) {
      this.aurora.group.visible = auroraAlpha > 0.02;
      if (this.aurora.group.visible) {
        for (let i = 0; i < this.aurora.ribbons.length; i++) {
          this.aurora.ribbons[i].rotation.y += dt * (0.04 + i * 0.015) * (i % 2 === 0 ? 1 : -1);
          this.aurora.materials[i].opacity =
            auroraAlpha * (0.65 + Math.sin(this.elapsed * 0.8 + i * 1.9) * 0.25);
        }
      }
    }

    // Animate biome landmarks (Windmill sails & Lighthouse rotating beam)
    if (this.windmillSails) {
      this.windmillSails.rotation.z += dt * (this.windActive ? 1.85 : 0.75);
    }
    if (this.lighthouseBeacon) {
      this.lighthouseBeacon.rotation.y += dt * 1.1;
    }

    // Flicker festive bonfires & emit rising warm ember sparks
    for (let i = 0; i < this.bonfires.length; i++) {
      const bf = this.bonfires[i];
      const f1 = 0.88 + Math.sin(this.elapsed * 9.5 + bf.phase) * 0.16;
      const f2 = 0.85 + Math.cos(this.elapsed * 12.2 + bf.phase * 1.4) * 0.2;
      bf.flameOuter.scale.set(0.95 + (1 - f1) * 0.3, f1, 0.95 + (1 - f1) * 0.3);
      bf.flameInner.scale.set(0.95 + (1 - f2) * 0.25, f2, 0.95 + (1 - f2) * 0.25);
      (bf.halo.material as THREE.MeshBasicMaterial).opacity = 0.2 + nightFactor * 0.28 + Math.sin(this.elapsed * 6 + bf.phase) * 0.04;
    }
    this.bonfireEmberTimer -= dt;
    if (this.bonfireEmberTimer <= 0 && this.bonfires.length > 0) {
      this.bonfireEmberTimer = 0.32;
      const bf = this.bonfires[Math.floor(Math.random() * this.bonfires.length)];
      this.spawnParticle(
        bf.x + (Math.random() - 0.5) * 0.45,
        0.95,
        bf.z + (Math.random() - 0.5) * 0.45,
        (Math.random() - 0.5) * 0.5,
        1.8 + Math.random() * 1.2,
        (Math.random() - 0.5) * 0.5,
        1.1,
        0.38,
        'gold',
      );
    }

    // Cozy curling chimney smoke puffs
    this.smokeTimer -= dt;
    if (this.smokeTimer <= 0 && this.chimneySpots.length > 0) {
      this.smokeTimer = 0.24;
      const spot = this.chimneySpots[Math.floor(Math.random() * this.chimneySpots.length)];
      this.spawnParticle(
        spot.x + (Math.random() - 0.5) * 0.2,
        spot.y,
        spot.z + (Math.random() - 0.5) * 0.2,
        0.55 + Math.random() * 0.25,
        1.15 + Math.random() * 0.45,
        0.25 + (Math.random() - 0.5) * 0.2,
        2.6,
        1.1,
        'smoke',
      );
    }
  }

  private spawnParticle(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    maxLife: number,
    scale: number,
    kind: Particle['kind'],
  ): void {
    for (let n = 0; n < MAX_PARTICLES; n++) {
      const i = (this.particleCursor + n) % MAX_PARTICLES;
      const p = this.particles[i];
      if (!p.active) {
        this.particleCursor = (i + 1) % MAX_PARTICLES;
        p.active = true;
        p.x = x;
        p.y = y;
        p.z = z;
        p.vx = vx;
        p.vy = vy;
        p.vz = vz;
        p.rx = Math.random() * Math.PI;
        p.ry = Math.random() * Math.PI;
        p.vrx = (Math.random() - 0.5) * 6;
        p.vry = (Math.random() - 0.5) * 6;
        p.life = 0;
        p.maxLife = maxLife;
        p.scale = scale;
        p.kind = kind;
        if (i >= this.particleMesh.count) {
          this.particleMesh.count = i + 1;
        }
        return;
      }
    }
  }

  private burstParticles(x: number, y: number, z: number, count: number, kind: Particle['kind'], speed: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.45 + Math.random() * 0.65);
      this.spawnParticle(
        x + (Math.random() - 0.5) * 0.6,
        y + Math.random() * 0.4,
        z + (Math.random() - 0.5) * 0.6,
        Math.cos(a) * spd,
        2.6 + Math.random() * 3.8,
        Math.sin(a) * spd,
        0.55 + Math.random() * 0.45,
        kind === 'gold' ? 0.68 : 0.92 + Math.random() * 0.5,
        kind,
      );
    }
  }

  private launchFireworkBurst(): void {
    const cx = (Math.random() - 0.5) * 52;
    const cz = (Math.random() - 0.5) * 46;
    const cy = 14.5 + Math.random() * 9.5;
    const primary = FIREWORK_KINDS[Math.floor(Math.random() * FIREWORK_KINDS.length)];
    const secondary = FIREWORK_KINDS[Math.floor(Math.random() * FIREWORK_KINDS.length)];
    const count = 26;
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = 6.5 + Math.random() * 5.8;
      this.spawnParticle(
        cx,
        cy,
        cz,
        Math.sin(phi) * Math.cos(theta) * spd,
        Math.cos(phi) * spd + 1.8,
        Math.sin(phi) * Math.sin(theta) * spd,
        1.15 + Math.random() * 0.55,
        0.52 + Math.random() * 0.34,
        i % 3 === 0 ? secondary : primary,
      );
    }
    this.audio.playBellPickup();
  }

  private isFireworkKind(kind: Particle['kind']): boolean {
    return kind === 'fwRed' || kind === 'fwGold' || kind === 'fwCyan' || kind === 'fwGreen' || kind === 'fwPink';
  }

  private stepParticles(dt: number): void {
    const scanLimit = this.particleMesh.count;
    if (scanLimit === 0) return;

    let dirty = false;
    let maxActiveIdx = -1;
    for (let i = 0; i < scanLimit; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      dirty = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _dummy.position.set(0, -50, 0);
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      maxActiveIdx = i;
      const isFw = this.isFireworkKind(p.kind);
      if (p.kind === 'smoke') {
        p.vy += 0.25 * dt;
      } else if (isFw) {
        p.vy -= 4.2 * dt;
        const drag = Math.exp(-1.4 * dt);
        p.vx *= drag;
        p.vz *= drag;
      } else {
        p.vy -= 11.5 * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rx += p.vrx * dt;
      p.ry += p.vry * dt;

      if (p.y < 0.08 && p.kind !== 'smoke' && !isFw) {
        p.y = 0.08;
        p.vy *= -0.25;
        p.vx *= 0.6;
        p.vz *= 0.6;
      }

      const t = p.life / p.maxLife;
      const s =
        p.kind === 'smoke'
          ? p.scale * (0.65 + t * 1.15) * (1 - t * 0.85)
          : isFw
            ? p.scale * (1.2 - t * 0.95)
            : p.scale * (1 - t * t);
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.rx, p.ry, 0);
      _dummy.scale.set(s, s, s);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);

      if (p.kind === 'gold') this.particleMesh.setColorAt(i, _colorGold);
      else if (p.kind === 'smoke') this.particleMesh.setColorAt(i, _colorSmoke);
      else if (p.kind === 'salt') this.particleMesh.setColorAt(i, _colorSalt);
      else if (p.kind === 'fwRed') this.particleMesh.setColorAt(i, _colorFwRed);
      else if (p.kind === 'fwGold') this.particleMesh.setColorAt(i, _colorFwGold);
      else if (p.kind === 'fwCyan') this.particleMesh.setColorAt(i, _colorFwCyan);
      else if (p.kind === 'fwGreen') this.particleMesh.setColorAt(i, _colorFwGreen);
      else if (p.kind === 'fwPink') this.particleMesh.setColorAt(i, _colorFwPink);
      else this.particleMesh.setColorAt(i, _colorSnow);
    }

    this.particleMesh.count = maxActiveIdx + 1;
    if (dirty) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private spawnPopup(text: string, wx: number, wy: number, wz: number, color: string, size: 'sm' | 'md' | 'lg'): void {
    this.popups.push({
      id: this.popupSeq++,
      text,
      wx,
      wy,
      wz,
      color,
      size,
      age: 0,
      maxAge: 0.95,
    });
    if (this.popups.length > 8) this.popups.shift();
  }

  private stepPopups(dt: number): void {
    for (let i = this.popups.length - 1; i >= 0; i--) {
      this.popups[i].age += dt;
      if (this.popups[i].age >= this.popups[i].maxAge) {
        this.popups.splice(i, 1);
      }
    }
  }

  private updateCamera(dt: number): void {
    const activeView: 'title' | 'iso' | 'fpv' | 'onfoot-iso' | 'onfoot-fpv' | 'garage' | 'flyover' =
      this.mode === 'title'
        ? 'title'
        : this.mode === 'shop'
          ? 'garage'
          : this.mode === 'shiftComplete' && !this.shiftSummary?.failed
            ? 'flyover'
            : this.onFoot
              ? this.settings.cameraView === 'fpv'
                ? 'onfoot-fpv'
                : 'onfoot-iso'
              : this.settings.cameraView;
    const viewChanged = activeView !== this.lastRenderedView;

    if (viewChanged) {
      this.lastRenderedView = activeView;
      const inTruckFpv = activeView === 'fpv';
      const onFootFpv = activeView === 'onfoot-fpv';
      const anyFpv = inTruckFpv || onFootFpv;
      for (let i = 0; i < this.truck.fpvHidden.length; i++) {
        this.truck.fpvHidden[i].visible = !inTruckFpv;
      }
      this.truck.cockpitGroup.visible = inTruckFpv;
      for (let i = 0; i < this.playerRig.fpvHidden.length; i++) {
        this.playerRig.fpvHidden[i].visible = !onFootFpv;
      }
      this.camera.fov = anyFpv
        ? onFootFpv
          ? 65
          : 62
        : activeView === 'onfoot-iso'
          ? 50
          : activeView === 'garage' || activeView === 'flyover'
            ? 38
            : 32;
      this.camera.near = anyFpv ? 0.12 : activeView === 'onfoot-iso' ? 0.25 : 1.0;
      this.camera.updateProjectionMatrix();
      if (activeView === 'flyover') {
        this.fireworkTimer = 0.08;
      }
    }

    if (activeView === 'flyover') {
      // Sweeping cinematic victory flyover orbiting the cleared 96m village & glowing Aurora sky
      this.flyoverAngle += dt * 0.22;
      const dist = 46 + Math.sin(this.flyoverAngle * 1.3) * 9.0;
      const elev = 18.0 + Math.sin(this.flyoverAngle * 0.9) * 4.5;
      _camPosTarget.set(Math.cos(this.flyoverAngle) * dist, elev, Math.sin(this.flyoverAngle) * dist);
      _camTarget.set(0, 4.8, 0);
      this.camera.position.lerp(_camPosTarget, 1 - Math.exp(-2.4 * dt));
      this.camera.lookAt(_camTarget);
      return;
    }

    if (activeView === 'garage') {
      // Interactive 3D turntable camera with responsive desktop/mobile framing, part focus, zoom & building occlusion protection
      if (this.garageFocusAngle === 'auto') {
        if (this.garageAutoOrbit) {
          this.garageSpinAngle += dt * 0.42;
        }
        this.garageSpinAngle += this.garageUserSpinVel * dt;
        this.garageUserSpinVel *= Math.exp(-5.0 * dt);
      } else {
        this.garageUserSpinVel = 0;
        const baseFront = Math.PI * 0.5 - this.heading;
        const targetAngle =
          this.garageFocusAngle === 'front'
            ? baseFront - 0.34
            : this.garageFocusAngle === 'side'
              ? baseFront - Math.PI * 0.48
              : this.garageFocusAngle === 'rear'
                ? baseFront + Math.PI - 0.28
                : baseFront - Math.PI * 0.38; // wheels
        let diff = (targetAngle - this.garageSpinAngle) % (Math.PI * 2);
        if (diff > Math.PI) diff -= Math.PI * 2;
        if (diff < -Math.PI) diff += Math.PI * 2;
        this.garageSpinAngle += diff * (1 - Math.exp(-7.5 * dt));
      }

      const vw = this.container.clientWidth || window.innerWidth;
      const isDesktop = vw >= 640;
      const dist = (this.garageFocusAngle === 'wheels' ? 7.6 : 9.4) * this.garageZoom;
      const baseElev = this.garageFocusAngle === 'wheels' ? 2.4 : isDesktop ? 3.55 : 4.25;
      const elev = baseElev * (0.55 + this.garageZoom * 0.45);

      let camX = this.truckX + Math.cos(this.garageSpinAngle) * dist;
      let camZ = this.truckZ + Math.sin(this.garageSpinAngle) * dist;

      // Prevent nearby village buildings from occluding the garage camera
      const boxes = this.currentMap.boxObstacles;
      let minClearT = 1.0;
      for (let i = 0; i < boxes.length; i++) {
        const box = boxes[i];
        for (let s = 1; s <= 6; s++) {
          const tStep = (s / 6) * minClearT;
          const sx = this.truckX + (camX - this.truckX) * tStep;
          const sz = this.truckZ + (camZ - this.truckZ) * tStep;
          if (Math.abs(sx - box.x) < box.halfW + 0.65 && Math.abs(sz - box.z) < box.halfD + 0.65) {
            minClearT = Math.max(0.48, (s - 1) / 6);
            break;
          }
        }
      }
      if (minClearT < 1.0) {
        camX = this.truckX + (camX - this.truckX) * minClearT;
        camZ = this.truckZ + (camZ - this.truckZ) * minClearT;
      }

      // True screen-right vector for camera looking from +cos/+sin toward truck (-cos, -sin): forward × up = (sin a, 0, -cos a)
      const rightX = Math.sin(this.garageSpinAngle);
      const rightZ = -Math.cos(this.garageSpinAngle);
      const sideBias = isDesktop ? 1.85 : 0;
      // On mobile portrait, shift look target downward so truck renders centered inside the upper 38% viewport above the bottom drawer
      const targetY = isDesktop ? 1.02 : -1.25;
      _camPosTarget.set(camX + rightX * sideBias, elev, camZ + rightZ * sideBias);
      _camTarget.set(this.truckX + rightX * sideBias, targetY, this.truckZ + rightZ * sideBias);
      if (viewChanged) {
        this.camera.position.copy(_camPosTarget);
      } else {
        this.camera.position.lerp(_camPosTarget, 1 - Math.exp(-8.5 * dt));
      }
      this.camera.lookAt(_camTarget);
      return;
    }

    if (activeView === 'title') {
      this.titleAngle += dt * 0.1;
      const dist = 56;
      _camPosTarget.set(Math.cos(this.titleAngle) * dist, 31.0, Math.sin(this.titleAngle) * dist);
      _camTarget.set(-2.5, 1.5, -1.5);
      this.camera.position.lerp(_camPosTarget, 1 - Math.exp(-2.8 * dt));
      this.camera.lookAt(_camTarget);
      return;
    }

    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.45);
    const shakeScale = this.settings.screenShake ? 1 : 0;
    const shakeX = this.shakeIntensity > 0 ? (Math.random() - 0.5) * this.shakeIntensity * shakeScale : 0;
    const shakeY = this.shakeIntensity > 0 ? (Math.random() - 0.5) * this.shakeIntensity * 0.7 * shakeScale : 0;

    if (activeView === 'fpv') {
      // Animate 3D cockpit: rotating steering wheel, swaying bobble pine, live turbo bar & animated wipers!
      this.truck.steeringWheel.rotation.z = -this.steerAngle * 2.6;
      const targetCharm = THREE.MathUtils.clamp(-this.bodyRoll * 2.2, -0.38, 0.38);
      this.charmSway = THREE.MathUtils.damp(this.charmSway, targetCharm, 9, dt);
      this.truck.dashCharm.rotation.z = this.charmSway;

      const wiperSpeed =
        this.settings.snowIntensity === 'heavy' || this.settings.difficulty === 'hard'
          ? 4.6
          : this.settings.snowIntensity === 'light'
            ? 2.4
            : 3.3;
      this.wiperPhase += dt * wiperSpeed;
      const sweep = Math.sin(this.wiperPhase) * 0.72 + 0.08;
      this.truck.wiperLeft.rotation.z = -sweep;
      this.truck.wiperRight.rotation.z = -sweep;

      this.truck.dashTurboBar.scale.x = Math.max(0.02, this.turbo / 100);
      const tMat = this.truck.dashTurboBar.material as THREE.MeshBasicMaterial;
      tMat.color.set(this.isTurboActive ? '#FF8A38' : '#4FA8E8');

      // Scale eye coordinates with vehicle silhouette (ATV / Utility / Titan)
      const sy = this.truck.root.scale.y;
      const sz = this.truck.root.scale.z;
      const fwdX = Math.sin(this.heading);
      const fwdZ = Math.cos(this.heading);
      const rightX = Math.cos(this.heading);
      const rightZ = -Math.sin(this.heading);
      const absSpeed = Math.hypot(this.velX, this.velZ);
      const bob = Math.sin(this.elapsed * 18) * (absSpeed > 1 ? 0.02 : 0.004);

      const eyeLocalZ = 0.38 * sz;
      const eyeY = (2.06 + bob + this.bodyPitch * 0.32) * sy + shakeY * 0.25;
      _camPosTarget.set(
        this.truckX + fwdX * eyeLocalZ + shakeX * 0.2,
        eyeY,
        this.truckZ + fwdZ * eyeLocalZ,
      );

      // Gentle steering look-ahead so drifting corners feel natural inside the cab
      const lookDist = 13.5;
      const lookSide = this.steerAngle * 2.8;
      _camTarget.set(
        this.truckX + fwdX * lookDist + rightX * lookSide,
        1.06 * sy + this.bodyPitch * 1.2,
        this.truckZ + fwdZ * lookDist + rightZ * lookSide,
      );

      if (viewChanged) {
        this.camera.position.copy(_camPosTarget);
      } else {
        this.camera.position.lerp(_camPosTarget, 1 - Math.exp(-20 * dt));
      }
      this.camera.lookAt(_camTarget);
      return;
    }

    if (activeView === 'onfoot-fpv') {
      const fwdX = Math.sin(this.playerHeading);
      const fwdZ = Math.cos(this.playerHeading);
      const cosP = Math.cos(this.onFootFpvPitch);
      const sinP = Math.sin(this.onFootFpvPitch);
      const speed = Math.hypot(this.playerVelX, this.playerVelZ);
      const bob = speed > 0.45 ? Math.sin(this.playerWalkPhase * 2) * 0.055 : 0;
      const eyeY = 1.58 + bob + shakeY * 0.15;
      _camPosTarget.set(
        this.playerX + fwdX * 0.16 + shakeX * 0.15,
        eyeY,
        this.playerZ + fwdZ * 0.16,
      );
      const lookDist = 11.5;
      _camTarget.set(
        this.playerX + fwdX * cosP * lookDist,
        eyeY + sinP * lookDist,
        this.playerZ + fwdZ * cosP * lookDist,
      );
      if (viewChanged) {
        this.camera.position.copy(_camPosTarget);
      } else {
        this.camera.position.lerp(_camPosTarget, 1 - Math.exp(-22 * dt));
      }
      this.camera.lookAt(_camTarget);
      return;
    }

    if (activeView === 'onfoot-iso') {
      // Third-person free-orbit follow camera specifically for on-foot walking
      const zoomPresetDist =
        this.settings.cameraZoom === 'close'
          ? 5.0
          : this.settings.cameraZoom === 'far'
            ? 9.2
            : 6.8;
      const dist = zoomPresetDist * this.onFootCamDistScale;
      const cosPitch = Math.cos(this.onFootCamPitch);
      const sinPitch = Math.sin(this.onFootCamPitch);
      const fwdX = Math.sin(this.onFootCamYaw);
      const fwdZ = Math.cos(this.onFootCamYaw);

      const targetX = this.playerX + this.playerVelX * 0.08;
      const targetY = 1.38;
      const targetZ = this.playerZ + this.playerVelZ * 0.08;

      let camX = targetX - fwdX * dist * cosPitch + shakeX * 0.35;
      let camY = Math.max(0.75, targetY + dist * sinPitch + shakeY * 0.35);
      let camZ = targetZ - fwdZ * dist * cosPitch;

      // Prevent village buildings from occluding the character
      const boxes = this.currentMap.boxObstacles;
      let minClearT = 1.0;
      for (let i = 0; i < boxes.length; i++) {
        const box = boxes[i];
        for (let s = 1; s <= 7; s++) {
          const tStep = (s / 7) * minClearT;
          const sx = targetX + (camX - targetX) * tStep;
          const sy = targetY + (camY - targetY) * tStep;
          const sz = targetZ + (camZ - targetZ) * tStep;
          if (
            sy < 5.6 &&
            Math.abs(sx - box.x) < box.halfW + 0.45 &&
            Math.abs(sz - box.z) < box.halfD + 0.45
          ) {
            minClearT = Math.max(0.28, (s - 1) / 7);
            break;
          }
        }
      }
      if (minClearT < 1.0) {
        camX = targetX + (camX - targetX) * minClearT;
        camY = Math.max(0.75, targetY + (camY - targetY) * minClearT);
        camZ = targetZ + (camZ - targetZ) * minClearT;
      }

      camX = THREE.MathUtils.clamp(camX, -47.2, 47.2);
      camZ = THREE.MathUtils.clamp(camZ, -47.2, 47.2);

      _camPosTarget.set(camX, camY, camZ);
      _camTarget.set(targetX, targetY, targetZ);

      if (viewChanged) {
        this.camera.position.copy(_camPosTarget);
      } else {
        const followRate = this.onFootCamPointerId !== null ? 24 : 11;
        this.camera.position.lerp(_camPosTarget, 1 - Math.exp(-followRate * dt));
      }
      this.camera.lookAt(_camTarget);
      return;
    }

    // Damped isometric follow camera for driving the truck
    const followX = this.truckX + this.velX * 0.28;
    const followZ = this.truckZ + this.velZ * 0.28;

    // Camera zoom preset multiplier
    const zoom =
      this.settings.cameraZoom === 'close'
        ? 0.78
        : this.settings.cameraZoom === 'far'
          ? 1.34
          : 1.0;

    // Classic cozy isometric diagonal offset
    _camPosTarget.set(followX + 18.5 * zoom + shakeX, 24.0 * zoom + shakeY, followZ + 20.5 * zoom);
    _camTarget.set(followX, 0.8, followZ);

    if (viewChanged) {
      this.camera.position.copy(_camPosTarget);
    } else {
      const k = 5.4;
      this.camera.position.lerp(_camPosTarget, 1 - Math.exp(-k * dt));
    }
    this.camera.lookAt(_camTarget);
  }

  private stepRemoteActors(dt: number): void {
    const blend = 1 - Math.exp(-14 * dt);
    for (const actor of this.remoteActors.values()) {
      actor.x = THREE.MathUtils.lerp(actor.x, actor.targetX, blend);
      actor.z = THREE.MathUtils.lerp(actor.z, actor.targetZ, blend);
      let diff = actor.targetHeading - actor.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      actor.heading += diff * blend;

      actor.truck.root.visible = !actor.onFoot;
      actor.player.root.visible = actor.onFoot;

      if (actor.onFoot) {
        actor.player.root.position.set(actor.x, 0, actor.z);
        actor.player.root.rotation.y = actor.heading;
        const moving = actor.speed > 0.45;
        if (moving) {
          actor.walkPhase += dt * 9.5;
          const swing = Math.sin(actor.walkPhase) * 0.48;
          actor.player.legLeft.rotation.x = swing;
          actor.player.legRight.rotation.x = -swing;
          actor.player.armLeft.rotation.x = -swing * 0.8;
          actor.player.armRight.rotation.x = swing * 0.55 - 0.35 - actor.shovelSwing * 0.85;
          actor.player.bodyPivot.position.y = Math.abs(Math.sin(actor.walkPhase)) * 0.07;
        } else {
          actor.player.legLeft.rotation.x = THREE.MathUtils.damp(actor.player.legLeft.rotation.x, 0, 10, dt);
          actor.player.legRight.rotation.x = THREE.MathUtils.damp(actor.player.legRight.rotation.x, 0, 10, dt);
          actor.player.armLeft.rotation.x = THREE.MathUtils.damp(actor.player.armLeft.rotation.x, 0, 10, dt);
          actor.player.armRight.rotation.x = THREE.MathUtils.damp(
            actor.player.armRight.rotation.x,
            -0.22 - actor.shovelSwing * 0.95,
            14,
            dt,
          );
          actor.player.bodyPivot.position.y = THREE.MathUtils.damp(actor.player.bodyPivot.position.y, 0, 10, dt);
        }
        actor.shovelSwing = Math.max(0, actor.shovelSwing - dt * 3.8);
      } else {
        actor.truck.root.position.set(actor.x, 0, actor.z);
        actor.truck.root.rotation.y = actor.heading;
      }
    }
  }

  private emitSnapshot(): void {
    const storm = getStormConfig(this.save.stormLevel, this.settings.difficulty);
    const station = this.radio.getStation();
    const projectedPopups: FloatingPopup[] = [];
    for (let i = 0; i < this.popups.length; i++) {
      const p = this.popups[i];
      _tmpVec.set(p.wx, p.wy + p.age * 1.4, p.wz).project(this.camera);
      if (_tmpVec.z <= 1) {
        projectedPopups.push({
          id: p.id,
          text: p.text,
          x: (_tmpVec.x * 0.5 + 0.5) * 100,
          y: (-_tmpVec.y * 0.5 + 0.5) * 100,
          color: p.color,
          size: p.size,
        });
      }
    }

    const remoteMinimapActors: Array<{ id: string; name: string; x: number; z: number; color: string; onFoot: boolean }> = [];
    const remoteLabels: Array<{ id: string; name: string; sx: number; sy: number; color: string; onFoot: boolean }> = [];
    for (const actor of this.remoteActors.values()) {
      remoteMinimapActors.push({
        id: actor.id,
        name: actor.name,
        x: actor.x,
        z: actor.z,
        color: actor.appearance.jacketColor,
        onFoot: actor.onFoot,
      });
      if (this.mode === 'playing') {
        _tmpVec.set(actor.x, actor.onFoot ? 2.15 : 2.9, actor.z).project(this.camera);
        if (_tmpVec.z <= 1 && Math.abs(_tmpVec.x) <= 1.05 && Math.abs(_tmpVec.y) <= 1.05) {
          remoteLabels.push({
            id: actor.id,
            name: actor.name,
            sx: (_tmpVec.x * 0.5 + 0.5) * 100,
            sy: (-_tmpVec.y * 0.5 + 0.5) * 100,
            color: actor.appearance.jacketColor,
            onFoot: actor.onFoot,
          });
        }
      }
    }

    this.onSnapshot({
      mode: this.mode,
      playMode: this.playMode,
      timeRemainingSec: this.playMode === 'timeAttack' ? Math.ceil(this.timeRemainingSec) : null,
      achievementsUnlocked: this.achievements.unlockedIds.length,
      achievementsTotal: ACHIEVEMENT_DEFS.length,
      coins: this.save.coins,
      pendingShiftCoins: this.pendingShiftCoins,
      stormLevel: storm.level,
      stormName: storm.name,
      clearedPct: this.snowSystem.getClearedPct(),
      targetPct: storm.targetPct,
      speedKmh: Math.round(
        Math.hypot(this.onFoot ? this.playerVelX : this.velX, this.onFoot ? this.playerVelZ : this.velZ) * 3.8,
      ),
      turbo: Math.round(this.turbo),
      isTurboActive: this.isTurboActive,
      isDrifting: this.isDrifting,
      driftCombo: this.driftCombo,
      driftTimerPct: this.driftTimer > 0 ? Math.min(1, this.driftTimer / (this.driftMaxTimer + (this.save.upgrades.tires - 1) * 0.28)) : 0,
      driftPendingCoins: Math.round(this.driftPendingCoins * this.getDriftCoinMultiplier()),
      nearGarage: this.nearGarage,
      affordableUpgrade: this.hasAffordableUpgrade(),
      upgrades: { ...this.save.upgrades },
      paintId: this.save.paintId,
      unlockedPaints: [...this.save.unlockedPaints],
      muted: this.save.muted,
      shiftReady: this.shiftTriggered,
      shiftTime: this.shiftTime,
      bestCombo: this.save.bestCombo,
      pointerAngleDeg: this.pointerAngleDeg,
      guideArrows: this.guideArrows,
      activeJob: (() => {
        if (this.towJob && this.towJob.active && this.towJob.hitched) {
          return { kind: 'tow_dropoff', label: 'Derek → Garasi' } as ActiveJobInfo;
        }
        if (this.deliveryJob && this.deliveryJob.active && this.deliveryJob.carrying) {
          return {
            kind: 'delivery_dropoff',
            label: 'Antar Paket',
            timeLeftSec: Math.ceil(this.deliveryJob.timeLeft),
          } as ActiveJobInfo;
        }
        if (this.towJob && this.towJob.active) {
          return { kind: 'tow_pickup', label: 'Derek Mobil' } as ActiveJobInfo;
        }
        if (this.deliveryJob && this.deliveryJob.active) {
          return { kind: 'delivery_pickup', label: 'Ambil Paket' } as ActiveJobInfo;
        }
        return null;
      })(),
      weather: {
        weatherType: this.weatherType,
        onIce: this.onIce || (this.weatherType === 'iceStorm' && this.weatherIntensity > 0.3),
        windActive: this.windActive,
        windDirLabel: this.windDirLabel,
        squallActive: this.squallActive || this.weatherType === 'blizzard',
        alertActive: this.weatherAlertActive,
        alertTitle: this.weatherAlertTitle,
        alertDesc: this.weatherAlertDesc,
        intensity: this.weatherIntensity,
        durationLeft: Math.max(0, Math.ceil(this.weatherDurationLeft)),
      } as WeatherEventState,
      jobsCompleted: this.jobsCompleted,
      unclaimedQuests: countUnclaimedRewards(this.dailyDefs, this.dailyState),
      mapPreset: this.settings.mapPreset,
      mapArchetypeLabel: `${this.currentMap.archetypeLabel} · ${this.currentMap.biomeLabel}`,
      biomeLabel: this.currentMap.biomeLabel,
      timeOfDayLabel: this.timeOfDayLabel,
      difficulty: this.settings.difficulty,
      cameraView: this.settings.cameraView,
      cameraZoom: this.settings.cameraZoom,
      showMinimap: this.settings.minimapMode !== 'hidden',
      minimapMode: this.settings.minimapMode,
      progressBarMode: this.settings.progressBarMode,
      radioPlaying: this.settings.radioEnabled && !this.save.muted,
      radioStationId: station.id,
      radioStationName: station.name,
      vehicleId: this.fleet.vehicleId,
      unlockedVehicles: [...this.fleet.unlockedVehicles],
      accessoryId: this.fleet.accessoryId,
      unlockedAccessories: [...this.fleet.unlockedAccessories],
      activeRescues: this.rescues.filter((r) => !r.completed).length,
      rescuesCompleted: this.rescuesCompleted,
      snowmenBumpedShift: this.snowmenBumpedShift,
      bonfiresVisitedShift: this.bonfiresVisitedShift,
      autoThrottle: this.settings.autoThrottle,
      hapticsEnabled: this.settings.hapticsEnabled,
      language: this.settings.language,
      onFoot: this.onFoot,
      nearTruck: this.nearTruck,
      truckCondition: Math.round(this.truckCondition),
      truckFuel: Math.round(this.truckFuel),
      stallReason: this.getStallReason(),
      refuelCost: this.truckFuel <= 0 && this.save.coins < this.getRawRefuelCost() ? 0 : this.getRawRefuelCost(),
      fuelCanCost: this.truckFuel <= 0 && this.save.coins < 5 ? 0 : 5,
      repairCost: this.truckCondition <= 0 && this.save.coins < this.getRawRepairCost() ? 0 : this.getRawRepairCost(),
      isEmergencyService: this.isEmergencyServiceAvailable(),
      carryingFuelCan: this.carryingFuelCan,
      nearFuelPump: this.nearFuelPump,
      sidewalksRemaining: this.sidewalkJobs.filter((s) => !s.completed).length,
      obstaclesRemaining: this.roadObstacles.filter((o) => !o.cleared).length,
      nearObstacleKind: this.nearObstacleKind,
      totalCoinsEarned: this.save.totalCoinsEarned,
      bestComboCash: this.save.bestComboCash,
      shiftSummary: this.shiftSummary,
      storyPhase: this.playMode === 'shift' ? this.storyPhase : undefined,
      storyDay: this.getCurrentStoryDay(),
      storyWarmth: this.save.storyWarmth ?? 0,
      storyDoneCount:
        (this.storyCoffeeDone ? 1 : 0) +
        (this.storyMailDone ? 1 : 0) +
        (this.storyHearthDone ? 1 : 0),
      storyTotalCount: 3,
      storyHomeSpot: this.storyHomeSpot,
      storyDialogue: this.storyDialogue,
      storyReadyToReturn: this.storyReadyToReturn,
      cabinActive: this.cabinActive,
      remoteMinimapActors,
      remoteLabels,
      popups: projectedPopups,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('pagehide', this.handlePageHide);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);
    this.renderer.domElement.removeEventListener('pointerdown', this.handleCanvasPointerDown);
    window.removeEventListener('pointermove', this.handleCanvasPointerMove);
    window.removeEventListener('pointerup', this.handleCanvasPointerUp);
    window.removeEventListener('pointercancel', this.handleCanvasPointerUp);
    this.renderer.domElement.removeEventListener('wheel', this.handleCanvasWheel);
    this.renderer.domElement.removeEventListener('contextmenu', this.handleCanvasContextMenu);
    this.clearCoopSession();
    this.radio.dispose();
    this.audio.dispose();
    this.snowSystem.dispose();
    this.textures.dispose();
    this.snowfallGeo.dispose();
    this.particleMesh.geometry.dispose();
    (this.particleMesh.material as THREE.Material).dispose();
    this.towCableGeo.dispose();
    (this.towCableLine.material as THREE.Material).dispose();
    this.scene.environment?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
