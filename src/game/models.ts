import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';
import {
  BiomeId,
  BuildingDef,
  FenceSegment,
  LampDef,
  LandscapeProp,
  SnowmanDef,
  TreeDef,
} from './townLayout';
import {
  AccessoryId,
  DEFAULT_PLAYER_APPEARANCE,
  HatStyle,
  PAINT_JOBS,
  PlayerAppearance,
  UpgradeLevels,
  VehicleId,
} from './types';

export interface TruckRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  bladeGroup: THREE.Group;
  blowerGroup: THREE.Group;
  augerDrum: THREE.Group;
  chuteGroup: THREE.Group;
  salterGroup: THREE.Group;
  salterSpinner: THREE.Mesh;
  exhaustGroup: THREE.Group;
  beaconLeft: THREE.Mesh;
  beaconRight: THREE.Mesh;
  beaconSpinGroup: THREE.Group;
  wheels: { pivot: THREE.Group; spin: THREE.Group; isFront: boolean }[];
  headlightCones: THREE.Mesh[];
  paintMaterials: THREE.MeshStandardMaterial[];
  accentMaterials: THREE.MeshStandardMaterial[];
  bladeMat: THREE.MeshStandardMaterial;
  turboGlowMat: THREE.MeshStandardMaterial;
  driftRing: THREE.Mesh;
  fpvHidden: THREE.Object3D[];
  cockpitGroup: THREE.Group;
  steeringWheel: THREE.Group;
  dashCharm: THREE.Group;
  wiperLeft: THREE.Group;
  wiperRight: THREE.Group;
  dashTurboBar: THREE.Mesh;
  flagMesh: THREE.Mesh;
  ramGroup: THREE.Group;
  crawlerTracksGroup: THREE.Group;
  applyUpgrades: (upgrades: UpgradeLevels, paintId: string) => void;
  applyFleet: (vehicleId: VehicleId, accessoryId: AccessoryId) => void;
}

export interface VillagerActor {
  group: THREE.Group;
  armPivot: THREE.Group;
  bodyPivot: THREE.Group;
  x: number;
  z: number;
  baseRotY: number;
  wavePhase: number;
  cheerTimer: number;
  tipCooldown: number;
}

export interface SnowmanActor {
  group: THREE.Group;
  pivot: THREE.Group;
  x: number;
  z: number;
  wobble: number;
  wobbleVel: number;
  cooldown: number;
}

export interface BonfireActor {
  group: THREE.Group;
  flameInner: THREE.Mesh;
  flameOuter: THREE.Mesh;
  halo: THREE.Mesh;
  x: number;
  z: number;
  phase: number;
  cooldown: number;
  visited: boolean;
}

export interface AuroraRig {
  group: THREE.Group;
  ribbons: THREE.Mesh[];
  materials: THREE.MeshBasicMaterial[];
}

export function createSnowplowTruck(textures: ProceduralTextureSet): TruckRig {
  const root = new THREE.Group();

  // Contact shadow grounding right beneath truck
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });
  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 6.2), shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, 0.05, 0.3);
  root.add(shadowPlane);

  // Subtle drift charge ring beneath rear wheels
  const driftRingMat = new THREE.MeshBasicMaterial({
    color: 0xe6a93b,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const driftRing = new THREE.Mesh(new THREE.RingGeometry(1.75, 2.08, 32), driftRingMat);
  driftRing.rotation.x = -Math.PI / 2;
  driftRing.position.set(0, 0.06, -0.1);
  root.add(driftRing);

  // Materials with strong roughness/metalness contrast
  const chassisMat = new THREE.MeshStandardMaterial({ color: '#242C34', roughness: 0.72, metalness: 0.35 });
  const paintMat = new THREE.MeshStandardMaterial({ color: '#E07A22', roughness: 0.34, metalness: 0.22 });
  const accentMat = new THREE.MeshStandardMaterial({ color: '#233242', roughness: 0.48, metalness: 0.3 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#DCE3EA', roughness: 0.16, metalness: 0.92 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#20384A',
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#1F2429', roughness: 0.92, metalness: 0.04 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#C8D0D8', roughness: 0.28, metalness: 0.78 });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#FFF4C8',
    emissive: '#FFD670',
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: '#FF5244',
    emissive: '#D62828',
    emissiveIntensity: 1.2,
    roughness: 0.25,
  });
  const beaconMatL = new THREE.MeshStandardMaterial({
    color: '#FFB830',
    emissive: '#FF8C00',
    emissiveIntensity: 2.2,
    roughness: 0.18,
  });
  const beaconMatR = new THREE.MeshStandardMaterial({
    color: '#FFB830',
    emissive: '#FF8C00',
    emissiveIntensity: 0.4,
    roughness: 0.18,
  });
  const bladeMat = new THREE.MeshStandardMaterial({ color: '#E8A828', roughness: 0.38, metalness: 0.55 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#8A603B', roughness: 0.85, metalness: 0.0 });
  const turboGlowMat = new THREE.MeshStandardMaterial({
    color: '#465462',
    emissive: '#FF7B25',
    emissiveIntensity: 0,
    roughness: 0.3,
    metalness: 0.6,
  });

  // Sprung chassis + body group (+Z is forward!)
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Ladder frame chassis
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.28, 3.6), chassisMat);
  chassis.position.set(0, 0.58, -0.05);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  bodyGroup.add(chassis);

  // Rear flatbed base
  const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.18, 1.95), accentMat);
  bedFloor.position.set(0, 0.8, -0.82);
  bedFloor.castShadow = true;
  bedFloor.receiveShadow = true;
  bodyGroup.add(bedFloor);

  // Cozy wooden side bed rails
  [-0.9, 0.9].forEach((sx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.44, 1.85), woodMat);
    rail.position.set(sx, 1.08, -0.82);
    rail.castShadow = true;
    bodyGroup.add(rail);
  });
  const rearGate = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.44, 0.1), woodMat);
  rearGate.position.set(0, 1.08, -1.72);
  rearGate.castShadow = true;
  bodyGroup.add(rearGate);

  // Rounded front fenders & engine hood (ExtrudeGeometry silhouette)
  const hoodShape = new THREE.Shape();
  hoodShape.moveTo(-0.78, 0);
  hoodShape.lineTo(0.78, 0);
  hoodShape.lineTo(0.72, 0.72);
  hoodShape.quadraticCurveTo(0.68, 0.86, 0.42, 0.88);
  hoodShape.lineTo(-0.42, 0.88);
  hoodShape.quadraticCurveTo(-0.68, 0.86, -0.72, 0.72);
  hoodShape.closePath();
  const hoodGeo = new THREE.ExtrudeGeometry(hoodShape, {
    depth: 1.05,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  const hood = new THREE.Mesh(hoodGeo, paintMat);
  hood.position.set(0, 0.7, 0.62);
  hood.castShadow = true;
  hood.receiveShadow = true;
  bodyGroup.add(hood);

  // Chrome radiator grille
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.56, 0.12), chromeMat);
  grille.position.set(0, 1.12, 1.72);
  bodyGroup.add(grille);
  for (let i = -2; i <= 2; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 0.16), chassisMat);
    slat.position.set(i * 0.2, 1.12, 1.73);
    bodyGroup.add(slat);
  }

  // Front heavy steel bumper
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.24, 0.28), chassisMat);
  bumper.position.set(0, 0.72, 1.82);
  bumper.castShadow = true;
  bodyGroup.add(bumper);

  // Collect cab/roof meshes hidden during First-Person View so camera looks cleanly over hood & blade
  const fpvHidden: THREE.Object3D[] = [];

  // Main Cab (primary silhouette + bevelled roof cap)
  const cabBody = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.18, 1.24), paintMat);
  cabBody.position.set(0, 1.32, 0.18);
  cabBody.castShadow = true;
  cabBody.receiveShadow = true;
  bodyGroup.add(cabBody);
  fpvHidden.push(cabBody);

  const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.18, 1.32), accentMat);
  cabRoof.position.set(0, 1.98, 0.18);
  cabRoof.castShadow = true;
  bodyGroup.add(cabRoof);
  fpvHidden.push(cabRoof);

  // Sun visor brow above windshield
  const visor = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.08, 0.34), accentMat);
  visor.position.set(0, 1.86, 0.88);
  visor.rotation.x = 0.25;
  bodyGroup.add(visor);
  fpvHidden.push(visor);

  // Windshield + side windows
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.56, 0.08), glassMat);
  windshield.position.set(0, 1.56, 0.79);
  windshield.rotation.x = -0.14;
  bodyGroup.add(windshield);
  fpvHidden.push(windshield);

  const rearWin = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.44, 0.08), glassMat);
  rearWin.position.set(0, 1.56, -0.43);
  bodyGroup.add(rearWin);
  fpvHidden.push(rearWin);

  [-0.86, 0.86].forEach((sx) => {
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 0.76), glassMat);
    sideWin.position.set(sx, 1.54, 0.22);
    bodyGroup.add(sideWin);
    fpvHidden.push(sideWin);

    // Side mirrors (kept visible in FPV for authentic truck cab feel!)
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.05), chromeMat);
    arm.position.set(sx * 1.12, 1.48, 0.55);
    bodyGroup.add(arm);
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.16), chassisMat);
    mir.position.set(sx * 1.24, 1.5, 0.55);
    bodyGroup.add(mir);
  });

  // Wheel arch fenders
  [-0.92, 0.92].forEach((sx) => {
    const fFender = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.92), accentMat);
    fFender.position.set(sx, 0.96, 1.12);
    bodyGroup.add(fFender);
    const rFender = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.98), accentMat);
    rFender.position.set(sx, 0.92, -1.04);
    bodyGroup.add(rFender);
  });

  // Twin circular headlights + subtle warm ground light cones
  const headlightCones: THREE.Mesh[] = [];
  const coneGeo = new THREE.ConeGeometry(1.5, 5.4, 14, 1, true);
  coneGeo.rotateX(-Math.PI / 2);
  coneGeo.translate(0, 0, 2.7);
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xffe4a0,
    transparent: true,
    opacity: 0.1,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  [-0.58, 0.58].forEach((sx) => {
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.12, 12), chromeMat);
    bezel.rotation.x = Math.PI / 2;
    bezel.position.set(sx, 1.06, 1.72);
    bodyGroup.add(bezel);
    const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.13, 12), headlightMat);
    bulb.position.set(sx, 1.06, 1.79);
    bodyGroup.add(bulb);

    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.set(sx, 0.52, 1.85);
    cone.rotation.x = 0.14;
    bodyGroup.add(cone);
    headlightCones.push(cone);
  });

  // Taillights
  [-0.74, 0.74].forEach((sx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.08), tailMat);
    tl.position.set(sx, 0.76, -1.8);
    bodyGroup.add(tl);
  });

  // Roof lightbar & rotating amber beacons
  const lightBar = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.1, 0.24), chassisMat);
  lightBar.position.set(0, 2.1, 0.24);
  bodyGroup.add(lightBar);
  fpvHidden.push(lightBar);

  const beaconSpinGroup = new THREE.Group();
  beaconSpinGroup.position.set(0, 2.22, 0.24);
  bodyGroup.add(beaconSpinGroup);
  fpvHidden.push(beaconSpinGroup);

  const beaconLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.2, 10), beaconMatL);
  beaconLeft.position.set(-0.48, 0, 0);
  bodyGroup.add(beaconLeft);
  beaconLeft.position.set(-0.48, 2.22, 0.24);
  fpvHidden.push(beaconLeft);

  const beaconRight = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.2, 10), beaconMatR);
  beaconRight.position.set(0.48, 2.22, 0.24);
  bodyGroup.add(beaconRight);
  fpvHidden.push(beaconRight);

  // Twin vertical chrome exhaust stacks (grow with Engine upgrade!)
  const exhaustGroup = new THREE.Group();
  bodyGroup.add(exhaustGroup);
  [-0.96, 0.96].forEach((sx) => {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 1.35, 10), chromeMat);
    pipe.position.set(sx, 1.62, -0.45);
    pipe.castShadow = true;
    exhaustGroup.add(pipe);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.22, 10), turboGlowMat);
    tip.position.set(sx, 2.34, -0.48);
    tip.rotation.x = -0.35;
    exhaustGroup.add(tip);
  });

  // Heated Salt Spreader Hopper (unlocked by Salter upgrade)
  const salterGroup = new THREE.Group();
  salterGroup.position.set(0, 0.9, -1.05);
  bodyGroup.add(salterGroup);

  const hopperGeo = new THREE.CylinderGeometry(0.72, 0.34, 0.85, 4);
  hopperGeo.rotateY(Math.PI / 4);
  const hopper = new THREE.Mesh(hopperGeo, new THREE.MeshStandardMaterial({ color: '#D99B26', roughness: 0.42, metalness: 0.32 }));
  hopper.position.set(0, 0.48, 0.1);
  hopper.castShadow = true;
  salterGroup.add(hopper);

  const saltPile = new THREE.Mesh(
    new THREE.ConeGeometry(0.56, 0.34, 8),
    new THREE.MeshStandardMaterial({ color: '#EDF2F7', roughness: 0.95 }),
  );
  saltPile.position.set(0, 0.94, 0.1);
  salterGroup.add(saltPile);

  const salterSpinner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.08, 8),
    chromeMat,
  );
  salterSpinner.position.set(0, -0.22, -0.82);
  salterGroup.add(salterSpinner);
  // Spinner fins
  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.05, 0.05), bladeMat);
    fin.rotation.y = (i / 4) * Math.PI;
    salterSpinner.add(fin);
  }
  salterGroup.visible = false;

  // Heavy Front Steel Bumper & Ram Bar (unlocked by Ram upgrade!)
  const ramGroup = new THREE.Group();
  ramGroup.position.set(0, 0.72, 1.88);
  ramGroup.visible = false;
  bodyGroup.add(ramGroup);

  const ramCrossbar = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.24, 0.22), chassisMat);
  ramCrossbar.castShadow = true;
  ramGroup.add(ramCrossbar);

  const ramUpperRail = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.09, 0.14), chromeMat);
  ramUpperRail.position.set(0, 0.38, 0.04);
  ramGroup.add(ramUpperRail);

  [-0.78, -0.34, 0.34, 0.78].forEach((rx) => {
    const upright = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.56, 0.16), chassisMat);
    upright.position.set(rx, 0.18, 0.02);
    upright.castShadow = true;
    ramGroup.add(upright);
  });

  const ramFogLamps: THREE.Mesh[] = [];
  [-0.52, 0.52].forEach((fx) => {
    const lamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.09, 0.08, 8),
      new THREE.MeshStandardMaterial({
        color: '#FFD166',
        emissive: '#FF9F1C',
        emissiveIntensity: 1.5,
        roughness: 0.2,
      }),
    );
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(fx, 0.24, 0.1);
    ramGroup.add(lamp);
    ramFogLamps.push(lamp);
  });

  // Glacier Crawler Heavy Armored Track Skirts & Dual Roof Spotlights
  const crawlerTracksGroup = new THREE.Group();
  crawlerTracksGroup.visible = false;
  root.add(crawlerTracksGroup);

  const trackSteelMat = new THREE.MeshStandardMaterial({ color: '#1F262E', roughness: 0.8, metalness: 0.45 });
  const sprocketMat = new THREE.MeshStandardMaterial({ color: '#D98E2B', roughness: 0.38, metalness: 0.55 });
  [-0.98, 0.98].forEach((tx) => {
    const trackFrame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 2.74), trackSteelMat);
    trackFrame.position.set(tx, 0.34, 0.04);
    trackFrame.castShadow = true;
    trackFrame.receiveShadow = true;
    crawlerTracksGroup.add(trackFrame);

    const sideSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 2.52), sprocketMat);
    sideSkirt.position.set(tx, 0.56, 0.04);
    crawlerTracksGroup.add(sideSkirt);

    for (let s = 0; s < 4; s++) {
      const sz = -0.96 + s * 0.66;
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.46, 12), sprocketMat);
      roller.rotation.z = Math.PI / 2;
      roller.position.set(tx, 0.28, sz);
      roller.castShadow = true;
      crawlerTracksGroup.add(roller);
    }

    for (let g = 0; g < 8; g++) {
      const gz = -1.16 + g * 0.34;
      const cleat = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.08), chromeMat);
      cleat.position.set(tx, 0.11, gz);
      crawlerTracksGroup.add(cleat);
    }
  });

  // Dual glacier floodlights mounted on cab roof for bulldozer
  [-0.56, 0.56].forEach((lx) => {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.18), trackSteelMat);
    pod.position.set(lx, 2.15, 0.62);
    crawlerTracksGroup.add(pod);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.04), headlightMat);
    lens.position.set(lx, 2.15, 0.72);
    crawlerTracksGroup.add(lens);
  });

  // Front hydraulic plow arm & curved steel blade
  const plowMount = new THREE.Group();
  plowMount.position.set(0, 0.56, 1.88);
  bodyGroup.add(plowMount);

  [-0.5, 0.5].forEach((sx) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.72), chassisMat);
    arm.position.set(sx, 0, 0.34);
    arm.castShadow = true;
    plowMount.add(arm);
  });

  const bladeGroup = new THREE.Group();
  bladeGroup.position.set(0, -0.08, 0.68);
  plowMount.add(bladeGroup);

  // Curved steel plow moldboard (ExtrudeGeometry side arc)
  const curveShape = new THREE.Shape();
  curveShape.moveTo(0, -0.38);
  curveShape.quadraticCurveTo(0.34, 0.05, 0.08, 0.58);
  curveShape.lineTo(-0.04, 0.56);
  curveShape.quadraticCurveTo(0.2, 0.05, -0.1, -0.38);
  curveShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(curveShape, {
    depth: 2.75,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  bladeGeo.center();
  bladeGeo.rotateY(Math.PI / 2);
  const bladeMesh = new THREE.Mesh(bladeGeo, bladeMat);
  bladeMesh.position.set(0, 0.06, 0.16);
  bladeMesh.castShadow = true;
  bladeMesh.receiveShadow = true;
  bladeGroup.add(bladeMesh);

  // Bottom steel wear edge scraper
  const scrapeEdge = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 0.12), chromeMat);
  scrapeEdge.position.set(0, -0.32, 0.24);
  bladeGroup.add(scrapeEdge);

  // Hazard stripe across upper blade deflector
  const deflector = new THREE.Mesh(
    new THREE.BoxGeometry(2.76, 0.18, 0.06),
    new THREE.MeshStandardMaterial({ map: textures.hazardStripe, roughness: 0.55 }),
  );
  deflector.position.set(0, 0.44, 0.18);
  deflector.rotation.x = 0.25;
  bladeGroup.add(deflector);

  // Flexible orange guide poles on blade ends
  const poleMat = new THREE.MeshStandardMaterial({ color: '#FF5C1A', roughness: 0.4, emissive: '#D94310', emissiveIntensity: 0.25 });
  [-1.36, 1.36].forEach((sx) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.92, 6), poleMat);
    pole.position.set(sx, 0.82, 0.14);
    bladeGroup.add(pole);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), headlightMat);
    tip.position.set(sx, 1.3, 0.14);
    bladeGroup.add(tip);
  });

  // Slight realistic snow-casting angle
  bladeGroup.rotation.y = -0.18;

  // Heavy Snow-Blower head (rotating front auger drum + tall curved discharge chute)
  const blowerGroup = new THREE.Group();
  blowerGroup.position.set(0, 0.05, 0.68);
  blowerGroup.visible = false;
  plowMount.add(blowerGroup);

  const blowerHousingMat = new THREE.MeshStandardMaterial({ color: '#D95F2B', roughness: 0.36, metalness: 0.42 });
  const backPlate = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.05, 0.24), blowerHousingMat);
  backPlate.position.set(0, 0.16, 0.0);
  backPlate.castShadow = true;
  backPlate.receiveShadow = true;
  blowerGroup.add(backPlate);

  const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(3.24, 0.16, 0.92), blowerHousingMat);
  hoodTop.position.set(0, 0.68, 0.36);
  hoodTop.rotation.x = 0.08;
  hoodTop.castShadow = true;
  blowerGroup.add(hoodTop);

  [-1.58, 1.58].forEach((sx) => {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0, 0.96), chassisMat);
    cheek.position.set(sx, 0.16, 0.36);
    cheek.castShadow = true;
    blowerGroup.add(cheek);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.85, 6), poleMat);
    pole.position.set(sx, 0.98, 0.72);
    blowerGroup.add(pole);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), headlightMat);
    tip.position.set(sx, 1.44, 0.72);
    blowerGroup.add(tip);
  });

  // Rotating spiral auger drum
  const augerDrum = new THREE.Group();
  augerDrum.position.set(0, 0.08, 0.48);
  blowerGroup.add(augerDrum);

  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.06, 10), chromeMat);
  axle.rotation.z = Math.PI / 2;
  augerDrum.add(axle);

  const finMat = new THREE.MeshStandardMaterial({ color: '#E8B84B', roughness: 0.34, metalness: 0.62 });
  for (let i = 0; i < 10; i++) {
    const tx = -1.32 + i * 0.293;
    const disc = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.055, 6, 12), finMat);
    disc.position.x = tx;
    disc.rotation.y = Math.PI / 2;
    disc.rotation.x = i * 0.65;
    disc.rotation.z = i < 5 ? 0.32 : -0.32;
    augerDrum.add(disc);
  }
  for (let b = 0; b < 4; b++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.06, 0.08), chromeMat);
    const ang = (b / 4) * Math.PI * 2;
    bar.position.set(0, Math.cos(ang) * 0.32, Math.sin(ang) * 0.32);
    bar.rotation.x = ang;
    augerDrum.add(bar);
  }

  // Hazard stripe across blower top lip
  const blowerHaz = new THREE.Mesh(
    new THREE.BoxGeometry(3.16, 0.16, 0.06),
    new THREE.MeshStandardMaterial({ map: textures.hazardStripe, roughness: 0.52 }),
  );
  blowerHaz.position.set(0, 0.66, 0.84);
  blowerGroup.add(blowerHaz);

  // Tall discharge snow chute with curved deflector hood
  const chuteGroup = new THREE.Group();
  chuteGroup.position.set(0.35, 0.72, 0.28);
  chuteGroup.rotation.y = 0.58;
  blowerGroup.add(chuteGroup);

  const chuteRing = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.22, 12), chassisMat);
  chuteRing.position.y = 0.11;
  chuteGroup.add(chuteRing);

  const chuteStack = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.32, 10), blowerHousingMat);
  chuteStack.position.set(0, 0.82, 0);
  chuteStack.castShadow = true;
  chuteGroup.add(chuteStack);

  const chuteElbow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.68), chromeMat);
  chuteElbow.position.set(0, 1.56, 0.22);
  chuteElbow.rotation.x = 0.42;
  chuteElbow.castShadow = true;
  chuteGroup.add(chuteElbow);

  // Four articulated chunky winter wheels
  const wheels: { pivot: THREE.Group; spin: THREE.Group; isFront: boolean }[] = [];
  const wheelCoords: [number, number, boolean][] = [
    [-0.96, 1.12, true],
    [0.96, 1.12, true],
    [-0.96, -1.04, false],
    [0.96, -1.04, false],
  ];

  const tireGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.36, 18);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.39, 12);
  rimGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.43, 8);
  hubGeo.rotateZ(Math.PI / 2);

  wheelCoords.forEach(([x, z, isFront]) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.46, z);
    root.add(pivot);

    const spin = new THREE.Group();
    pivot.add(spin);

    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    spin.add(tire);

    const rim = new THREE.Mesh(rimGeo, rimMat);
    spin.add(rim);

    const hub = new THREE.Mesh(hubGeo, chassisMat);
    spin.add(hub);

    // Subtle chunky tread lugs for visual wheel rotation clarity
    for (let t = 0; t < 6; t++) {
      const a = (t / 6) * Math.PI * 2;
      const lug = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.07, 0.1), tireMat);
      lug.position.set(0, Math.cos(a) * 0.46, Math.sin(a) * 0.46);
      lug.rotation.x = a;
      spin.add(lug);
    }

    wheels.push({ pivot, spin, isFront });
  });

  const applyUpgrades = (upgrades: UpgradeLevels, paintId: string) => {
    const paint = PAINT_JOBS.find((p) => p.id === paintId) ?? PAINT_JOBS[0];
    paintMat.color.set(paint.primary);
    accentMat.color.set(paint.accent);

    // Blade scales wider & turns gleaming highway gold/steel
    const bladeScaleX = 1.0 + (upgrades.blade - 1) * 0.26;
    bladeGroup.scale.set(bladeScaleX, 1 + (upgrades.blade - 1) * 0.07, 1 + (upgrades.blade - 1) * 0.06);
    if (upgrades.blade >= 4) {
      bladeMat.color.set('#E6B32E');
      bladeMat.metalness = 0.72;
      bladeMat.roughness = 0.24;
    } else if (upgrades.blade >= 2) {
      bladeMat.color.set('#F0A826');
      bladeMat.metalness = 0.56;
      bladeMat.roughness = 0.34;
    } else {
      bladeMat.color.set('#D98E2B');
      bladeMat.metalness = 0.42;
      bladeMat.roughness = 0.48;
    }

    // Engine visually boosts exhaust stacks height
    const exScale = 0.85 + upgrades.engine * 0.14;
    exhaustGroup.scale.set(1, exScale, 1);

    // Tires slightly chunkier with grip upgrade
    const wheelScale = 1 + (upgrades.tires - 1) * 0.04;
    wheels.forEach((w) => w.spin.scale.set(wheelScale, wheelScale, wheelScale));

    // Heavy front bumper & ram guard visibility + scaling
    const ramLv = upgrades.ram ?? 0;
    ramGroup.visible = ramLv > 0;
    if (ramLv > 0) {
      const ramScale = 0.94 + ramLv * 0.06;
      ramGroup.scale.set(ramScale, 0.92 + ramLv * 0.05, 1 + ramLv * 0.05);
      ramFogLamps.forEach((l) => {
        l.visible = ramLv >= 3;
      });
    }

    // Salter visibility
    salterGroup.visible = upgrades.salter > 0;
  };

  // --- Cosmetic Accessories ---
  const wreathGroup = new THREE.Group();
  wreathGroup.position.set(0, 1.12, 1.84);
  const wreathRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.085, 8, 16),
    new THREE.MeshStandardMaterial({ color: '#1F6B3B', roughness: 0.85 }),
  );
  wreathGroup.add(wreathRing);
  const wreathBow = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.12, 0.09),
    new THREE.MeshStandardMaterial({ color: '#D63031', roughness: 0.55 }),
  );
  wreathBow.position.set(0, 0.3, 0.04);
  wreathGroup.add(wreathBow);
  [-0.18, 0.18, 0].forEach((bx, bi) => {
    const berry = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 6, 6),
      new THREE.MeshStandardMaterial({ color: bi === 2 ? '#FFD452' : '#E74C3C', roughness: 0.35 }),
    );
    berry.position.set(bx, bi === 2 ? -0.3 : -0.18, 0.08);
    wreathGroup.add(berry);
  });
  wreathGroup.visible = false;
  bodyGroup.add(wreathGroup);

  const antlersGroup = new THREE.Group();
  antlersGroup.position.set(0, 2.08, 0.22);
  const antlerMat = new THREE.MeshStandardMaterial({ color: '#7A5230', roughness: 0.82 });
  [-0.68, 0.68].forEach((sx) => {
    const side = Math.sign(sx);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.72, 7), antlerMat);
    stem.position.set(sx, 0.28, 0);
    stem.rotation.z = -side * 0.48;
    antlersGroup.add(stem);
    const tine1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.38, 6), antlerMat);
    tine1.position.set(sx + side * 0.2, 0.42, 0.04);
    tine1.rotation.z = -side * 0.15;
    antlersGroup.add(tine1);
    const tine2 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.28, 6), antlerMat);
    tine2.position.set(sx + side * 0.32, 0.26, -0.04);
    tine2.rotation.z = -side * 0.95;
    antlersGroup.add(tine2);
  });
  antlersGroup.visible = false;
  bodyGroup.add(antlersGroup);
  fpvHidden.push(antlersGroup);

  const beaconBarGroup = new THREE.Group();
  beaconBarGroup.position.set(0, 2.16, 0.34);
  const barFrame = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.14, 0.28), chassisMat);
  beaconBarGroup.add(barFrame);
  const barLens = new THREE.Mesh(
    new THREE.BoxGeometry(1.58, 0.09, 0.3),
    new THREE.MeshStandardMaterial({
      color: '#FFB830',
      emissive: '#FF9800',
      emissiveIntensity: 1.45,
      roughness: 0.2,
    }),
  );
  beaconBarGroup.add(barLens);
  beaconBarGroup.visible = false;
  bodyGroup.add(beaconBarGroup);
  fpvHidden.push(beaconBarGroup);

  const flagGroup = new THREE.Group();
  flagGroup.position.set(-0.78, 1.0, -1.62);
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 2.35, 6), chromeMat);
  flagPole.position.y = 1.15;
  flagGroup.add(flagPole);
  const flagGeo = new THREE.BoxGeometry(0.04, 0.44, 0.86);
  flagGeo.translate(0, 0, -0.43);
  const flagMesh = new THREE.Mesh(
    flagGeo,
    new THREE.MeshStandardMaterial({ color: '#E04F33', roughness: 0.72 }),
  );
  flagMesh.position.set(0, 2.08, 0);
  flagGroup.add(flagMesh);
  flagGroup.visible = false;
  bodyGroup.add(flagGroup);

  // --- 3D First-Person Cockpit (visible ONLY in FPV mode) ---
  const cockpitGroup = new THREE.Group();
  cockpitGroup.visible = false;
  bodyGroup.add(cockpitGroup);

  const dashMat = new THREE.MeshStandardMaterial({ color: '#1F2A36', roughness: 0.72, metalness: 0.18 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#5A3A24', roughness: 0.52, metalness: 0.12 });
  const dashBase = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.18, 0.42), dashMat);
  dashBase.position.set(0, 1.69, 0.96);
  dashBase.rotation.x = 0.08;
  cockpitGroup.add(dashBase);

  const dashTrim = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.035, 0.08), trimMat);
  dashTrim.position.set(0, 1.775, 0.78);
  cockpitGroup.add(dashTrim);

  // Subtle 3D A-pillars framing windshield edges
  [-0.66, 0.66].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.82, 0.055), dashMat);
    pillar.position.set(px, 2.08, 0.98);
    pillar.rotation.z = Math.sign(px) * 0.14;
    pillar.rotation.x = -0.1;
    cockpitGroup.add(pillar);
  });

  // Mini glowing dashboard gauge pod (shows live Turbo charge!)
  const pod = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.075, 0.1), new THREE.MeshStandardMaterial({ color: '#0F161E', roughness: 0.4 }));
  pod.position.set(-0.26, 1.805, 0.95);
  pod.rotation.x = -0.35;
  cockpitGroup.add(pod);
  const dashTurboGeo = new THREE.BoxGeometry(0.26, 0.025, 0.02);
  dashTurboGeo.translate(0.13, 0, 0);
  const dashTurboBar = new THREE.Mesh(
    dashTurboGeo,
    new THREE.MeshBasicMaterial({ color: '#4FA8E8' }),
  );
  dashTurboBar.position.set(-0.39, 1.805, 0.902);
  cockpitGroup.add(dashTurboBar);

  // Steering wheel that turns with steerAngle
  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(0, 1.79, 0.84);
  steeringWheel.rotation.x = -0.58;
  cockpitGroup.add(steeringWheel);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.02, 8, 22), trimMat);
  steeringWheel.add(rim);
  const hubWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 10), dashMat);
  hubWheel.rotation.x = Math.PI / 2;
  steeringWheel.add(hubWheel);
  for (let i = 0; i < 3; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.13, 0.015), chromeMat);
    const ang = (i / 3) * Math.PI * 2 + Math.PI / 2;
    spoke.position.set(Math.cos(ang) * 0.07, Math.sin(ang) * 0.07, 0);
    spoke.rotation.z = ang - Math.PI / 2;
    steeringWheel.add(spoke);
  }
  // Bright amber center-top marker on wheel rim so rotation reads clearly
  const topMark = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.046, 0.028), new THREE.MeshBasicMaterial({ color: '#FFD452' }));
  topMark.position.set(0, 0.145, 0);
  steeringWheel.add(topMark);

  // Cozy dashboard bobble pine charm
  const dashCharm = new THREE.Group();
  dashCharm.position.set(0.27, 1.78, 0.94);
  const cStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.04, 6), trimMat);
  cStem.position.y = 0.02;
  dashCharm.add(cStem);
  const cPine1 = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.08, 7), new THREE.MeshStandardMaterial({ color: '#2B6E4E', roughness: 0.8 }));
  cPine1.position.y = 0.07;
  dashCharm.add(cPine1);
  const cPine2 = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.065, 7), new THREE.MeshStandardMaterial({ color: '#398A63', roughness: 0.8 }));
  cPine2.position.y = 0.115;
  dashCharm.add(cPine2);
  cockpitGroup.add(dashCharm);

  // Dual animated windshield wipers
  const wiperMat = new THREE.MeshStandardMaterial({ color: '#11161C', roughness: 0.5, metalness: 0.3 });
  const makeWiper = (pivotX: number) => {
    const g = new THREE.Group();
    g.position.set(pivotX, 1.77, 1.07);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.28, 0.014), wiperMat);
    arm.position.y = 0.14;
    g.add(arm);
    const bladeW = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.22, 0.018), wiperMat);
    bladeW.position.y = 0.22;
    g.add(bladeW);
    cockpitGroup.add(g);
    return g;
  };
  const wiperLeft = makeWiper(-0.34);
  const wiperRight = makeWiper(0.14);

  let currentAccessory: AccessoryId = 'none';
  const applyFleet = (vehicleId: VehicleId, accessoryId: AccessoryId) => {
    currentAccessory = accessoryId;
    const isBlower = vehicleId === 'blower';
    const isBulldozer = vehicleId === 'bulldozer';
    if (vehicleId === 'atv') {
      root.scale.set(0.84, 0.86, 0.82);
    } else if (vehicleId === 'titan') {
      root.scale.set(1.16, 1.12, 1.14);
    } else if (isBlower) {
      root.scale.set(1.18, 1.14, 1.16);
    } else if (isBulldozer) {
      root.scale.set(1.22, 1.15, 1.18);
    } else {
      root.scale.set(1, 1, 1);
    }
    crawlerTracksGroup.visible = isBulldozer;
    wheels.forEach((w) => {
      w.pivot.visible = !isBulldozer;
    });
    bladeGroup.visible = !isBlower;
    blowerGroup.visible = isBlower;
    wreathGroup.visible = currentAccessory === 'wreath';
    antlersGroup.visible = currentAccessory === 'antlers';
    beaconBarGroup.visible = currentAccessory === 'beacon_bar';
    flagGroup.visible = currentAccessory === 'flag';
  };

  return {
    root,
    bodyGroup,
    bladeGroup,
    blowerGroup,
    augerDrum,
    chuteGroup,
    salterGroup,
    salterSpinner,
    exhaustGroup,
    beaconLeft,
    beaconRight,
    beaconSpinGroup,
    wheels,
    headlightCones,
    paintMaterials: [paintMat],
    accentMaterials: [accentMat],
    bladeMat,
    turboGlowMat,
    driftRing,
    fpvHidden,
    cockpitGroup,
    steeringWheel,
    dashCharm,
    wiperLeft,
    wiperRight,
    dashTurboBar,
    flagMesh,
    ramGroup,
    crawlerTracksGroup,
    applyUpgrades,
    applyFleet,
  };
}

export function createBuildingMesh(b: BuildingDef, textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();
  group.position.set(b.x, 0, b.z);
  group.rotation.y = b.rotY;

  if (b.kind === 'clocktower') {
    return createClocktower(b, textures, group);
  }
  if (b.kind === 'lighthouse') {
    return createLighthouse(b, group);
  }
  if (b.kind === 'windmill') {
    return createWindmill(b, textures, group);
  }
  if (b.kind === 'garage') {
    return createGarage(b, textures, group);
  }

  const stoneMat = new THREE.MeshStandardMaterial({ color: '#6E7175', roughness: 0.9, metalness: 0.05 });
  const wallMat = new THREE.MeshStandardMaterial({
    color: b.wallColor,
    map: b.kind === 'lodge' || b.kind === 'chalet' ? textures.timberWall : undefined,
    roughness: 0.82,
    metalness: 0.04,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: b.roofColor, roughness: 0.68, metalness: 0.12 });
  const snowMat = new THREE.MeshStandardMaterial({ color: '#F4F8FC', roughness: 0.9, metalness: 0.02 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#4B3726', roughness: 0.78 });
  const winGlowMat = new THREE.MeshStandardMaterial({
    color: '#FFE6A8',
    emissive: '#FFB347',
    emissiveIntensity: 1.05,
    roughness: 0.25,
  });

  // 1. Stone foundation plinth
  const baseH = 0.45;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.28, baseH, b.d + 0.28), stoneMat);
  plinth.position.y = baseH / 2;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // 2. Main timber/plaster body
  const bodyH = b.h - 1.3;
  const body = new THREE.Mesh(new THREE.BoxGeometry(b.w, bodyH, b.d), wallMat);
  body.position.y = baseH + bodyH / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // 3. Corner timber posts
  const postGeo = new THREE.BoxGeometry(0.24, bodyH + 0.08, 0.24);
  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].forEach(([sx, sz]) => {
    const post = new THREE.Mesh(postGeo, trimMat);
    post.position.set(sx * (b.w / 2 - 0.02), baseH + bodyH / 2, sz * (b.d / 2 - 0.02));
    group.add(post);
  });

  // 4. Steep pitched gable roof (ExtrudeGeometry) + overhanging eaves
  const roofOver = 0.55;
  const peakH = 2.05;
  const rShape = new THREE.Shape();
  rShape.moveTo(-(b.d / 2 + roofOver), 0);
  rShape.lineTo(b.d / 2 + roofOver, 0);
  rShape.lineTo(0, peakH);
  rShape.closePath();

  const rGeo = new THREE.ExtrudeGeometry(rShape, {
    depth: b.w + roofOver * 2,
    bevelEnabled: false,
  });
  rGeo.center();
  rGeo.rotateY(Math.PI / 2);
  const roof = new THREE.Mesh(rGeo, roofMat);
  roof.position.y = baseH + bodyH + peakH / 2 - 0.05;
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  // 5. Thick cozy roof snow cap sitting flush above roof slopes
  const sShape = new THREE.Shape();
  sShape.moveTo(-(b.d / 2 + roofOver + 0.08), -0.05);
  sShape.lineTo(-(b.d / 2 + roofOver + 0.08), 0.24);
  sShape.lineTo(0, peakH + 0.34);
  sShape.lineTo(b.d / 2 + roofOver + 0.08, 0.24);
  sShape.lineTo(b.d / 2 + roofOver + 0.08, -0.05);
  sShape.lineTo(0, peakH + 0.02);
  sShape.closePath();

  const sGeo = new THREE.ExtrudeGeometry(sShape, {
    depth: b.w + roofOver * 2 + 0.12,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  sGeo.center();
  sGeo.rotateY(Math.PI / 2);
  const roofSnow = new THREE.Mesh(sGeo, snowMat);
  roofSnow.position.y = baseH + bodyH + peakH / 2 + 0.1;
  roofSnow.castShadow = true;
  roofSnow.receiveShadow = true;
  group.add(roofSnow);

  // 6. Stone chimney with snow rim
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.76, 2.35, 0.76), stoneMat);
  chim.position.set(b.w * 0.28, baseH + bodyH + 1.35, -b.d * 0.18);
  chim.castShadow = true;
  group.add(chim);
  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.18, 0.94), snowMat);
  chimCap.position.set(b.w * 0.28, baseH + bodyH + 2.58, -b.d * 0.18);
  group.add(chimCap);

  // 7. Cozy arched/framed front door
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.48, 0.14), trimMat);
  door.position.set(0, baseH + 0.74, b.d / 2 + 0.04);
  group.add(door);
  const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), new THREE.MeshStandardMaterial({ color: '#E6A93B', metalness: 0.85, roughness: 0.2 }));
  doorKnob.position.set(0.32, baseH + 0.72, b.d / 2 + 0.12);
  group.add(doorKnob);

  // 8. Warm glowing windows on front, back, and sides
  const addWindow = (wx: number, wy: number, wz: number, ry: number, w = 0.88, h = 0.82) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = ry;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.12), trimMat);
    wg.add(frame);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.15), winGlowMat);
    wg.add(pane);
    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, 0.18), trimMat);
    const mullionH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, 0.18), trimMat);
    wg.add(mullionV, mullionH);
    const sillSnow = new THREE.Mesh(new THREE.BoxGeometry(w + 0.26, 0.12, 0.24), snowMat);
    sillSnow.position.set(0, -h / 2 - 0.06, 0.06);
    wg.add(sillSnow);
    group.add(wg);
  };

  addWindow(-b.w * 0.3, baseH + 1.15, b.d / 2 + 0.02, 0);
  addWindow(b.w * 0.3, baseH + 1.15, b.d / 2 + 0.02, 0);
  addWindow(-b.w * 0.26, baseH + 1.15, -b.d / 2 - 0.02, Math.PI);
  addWindow(b.w * 0.26, baseH + 1.15, -b.d / 2 - 0.02, Math.PI);
  addWindow(b.w / 2 + 0.02, baseH + 1.18, 0, Math.PI / 2, 0.96, 0.84);
  addWindow(-b.w / 2 - 0.02, baseH + 1.18, 0, -Math.PI / 2, 0.96, 0.84);

  // 9. Optional striped shopfront awning
  if (b.awning) {
    const awningMat = new THREE.MeshStandardMaterial({
      map: b.awning === 'red' ? textures.awningRed : textures.awningGreen,
      roughness: 0.78,
    });
    const awning = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.78, 0.12, 1.15), awningMat);
    awning.position.set(0, baseH + 1.85, b.d / 2 + 0.56);
    awning.rotation.x = 0.36;
    awning.castShadow = true;
    group.add(awning);
  }

  return group;
}

function createLighthouse(_b: BuildingDef, group: THREE.Group): THREE.Group {
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#6E7F91', roughness: 0.88, metalness: 0.08 });
  const creamMat = new THREE.MeshStandardMaterial({ color: '#F4EFE6', roughness: 0.72 });
  const redMat = new THREE.MeshStandardMaterial({ color: '#C0392B', roughness: 0.58 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#24303C', roughness: 0.42, metalness: 0.65 });
  const snowMat = new THREE.MeshStandardMaterial({ color: '#F3F8FC', roughness: 0.9 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: '#FFF4C8',
    emissive: '#FFD058',
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });

  // Stone dock plinth
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.35, 0.9, 12), stoneMat);
  base.position.y = 0.45;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Tapered alternating red/cream rings
  const segH = 1.65;
  for (let i = 0; i < 5; i++) {
    const rBot = 1.62 - i * 0.14;
    const rTop = 1.48 - i * 0.14;
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBot, segH, 14),
      i % 2 === 0 ? creamMat : redMat,
    );
    seg.position.y = 0.9 + segH * (i + 0.5);
    seg.castShadow = true;
    seg.receiveShadow = true;
    group.add(seg);
  }

  // Gallery balcony ring + snow lip
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.3, 0.24, 14), ironMat);
  deck.position.y = 9.25;
  group.add(deck);
  const deckSnow = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.08, 14), snowMat);
  deckSnow.position.y = 9.4;
  group.add(deckSnow);

  // Lantern room & rotating light beam
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 1.35, 12), glowMat);
  lantern.position.y = 10.1;
  group.add(lantern);

  const beamPivot = new THREE.Group();
  beamPivot.name = 'lighthouseBeacon';
  beamPivot.position.y = 10.1;
  const beamGeo = new THREE.ConeGeometry(2.4, 11.5, 14, 1, true);
  beamGeo.rotateX(Math.PI / 2);
  beamGeo.translate(0, 0, 5.75);
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#FFE9A6',
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const beam1 = new THREE.Mesh(beamGeo, beamMat);
  const beam2 = new THREE.Mesh(beamGeo, beamMat);
  beam2.rotation.y = Math.PI;
  beamPivot.add(beam1, beam2);
  group.add(beamPivot);

  // Red dome cap & finial
  const cap = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.65, 12), redMat);
  cap.position.y = 11.6;
  cap.castShadow = true;
  group.add(cap);
  const spire = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), glowMat);
  spire.position.y = 12.5;
  group.add(spire);

  return group;
}

function createWindmill(_b: BuildingDef, textures: ProceduralTextureSet, group: THREE.Group): THREE.Group {
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#6E7175', roughness: 0.9 });
  const timberMat = new THREE.MeshStandardMaterial({
    map: textures.timberWall,
    color: '#9C704B',
    roughness: 0.82,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#2F4858', roughness: 0.62 });
  const sailClothMat = new THREE.MeshStandardMaterial({ color: '#F5EFE4', roughness: 0.86 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#543A26', roughness: 0.85 });
  const snowMat = new THREE.MeshStandardMaterial({ color: '#F4F8FC', roughness: 0.9 });
  const warmMat = new THREE.MeshStandardMaterial({
    color: '#FFE6A8',
    emissive: '#FFAE38',
    emissiveIntensity: 1.15,
    roughness: 0.25,
  });

  // Octagonal stone plinth
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.35, 1.4, 8), stoneMat);
  base.position.y = 0.7;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Tapered timber mill body
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.95, 6.2, 8), timberMat);
  tower.position.y = 4.5;
  tower.castShadow = true;
  tower.receiveShadow = true;
  group.add(tower);

  // Warm harbor windows
  [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5].forEach((ang) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.82, 0.16), warmMat);
    win.position.set(Math.sin(ang) * 1.72, 4.2, Math.cos(ang) * 1.72);
    win.rotation.y = ang;
    group.add(win);
  });

  // Conical slate cap + snow crust
  const cap = new THREE.Mesh(new THREE.ConeGeometry(1.75, 2.4, 8), roofMat);
  cap.position.y = 8.8;
  cap.castShadow = true;
  group.add(cap);
  const capSnow = new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.15, 8), snowMat);
  capSnow.position.y = 9.55;
  group.add(capSnow);

  // Animated 4-blade harbor windmill sails
  const sailPivot = new THREE.Group();
  sailPivot.name = 'windmillSails';
  sailPivot.position.set(0, 7.2, 1.62);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.45, 10), woodMat);
  hub.rotation.x = Math.PI / 2;
  sailPivot.add(hub);

  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.2, 0.12), woodMat);
    spar.position.y = 2.1;
    spar.castShadow = true;
    arm.add(spar);
    const sail = new THREE.Mesh(new THREE.BoxGeometry(0.92, 3.1, 0.04), sailClothMat);
    sail.position.set(0.46, 2.35, 0.02);
    sail.rotation.y = 0.12;
    sail.castShadow = true;
    arm.add(sail);
    sailPivot.add(arm);
  }
  group.add(sailPivot);

  return group;
}

function createClocktower(b: BuildingDef, textures: ProceduralTextureSet, group: THREE.Group): THREE.Group {
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#787A7C', roughness: 0.88, metalness: 0.05 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#4B392B', roughness: 0.75 });
  const spireMat = new THREE.MeshStandardMaterial({ color: '#2F635B', roughness: 0.42, metalness: 0.35 });
  const snowMat = new THREE.MeshStandardMaterial({ color: '#F4F8FC', roughness: 0.9 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#E8B84B', roughness: 0.22, metalness: 0.88 });
  const dialMat = new THREE.MeshStandardMaterial({
    map: textures.clockFace,
    emissive: '#F2C15A',
    emissiveMap: textures.clockFace,
    emissiveIntensity: 0.42,
    roughness: 0.32,
  });

  // 1. Stepped stone pedestal
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.65, 3.8), stoneMat);
  base1.position.y = 0.325;
  base1.castShadow = true;
  base1.receiveShadow = true;
  group.add(base1);

  const base2 = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.55, 3.15), stoneMat);
  base2.position.y = 0.925;
  base2.castShadow = true;
  group.add(base2);

  // 2. Main stone tower shaft
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(2.55, 5.2, 2.55), stoneMat);
  shaft.position.y = 3.8;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  group.add(shaft);

  // Cornice collar
  const collar = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.36, 2.96), trimMat);
  collar.position.y = 6.55;
  collar.castShadow = true;
  group.add(collar);

  // 3. Upper clock belfry box
  const belfry = new THREE.Mesh(new THREE.BoxGeometry(2.72, 2.45, 2.72), trimMat);
  belfry.position.y = 7.95;
  belfry.castShadow = true;
  group.add(belfry);

  // 4. Four glowing clock dials
  const dialGeo = new THREE.PlaneGeometry(1.72, 1.72);
  [
    [0, 7.95, 1.38, 0],
    [0, 7.95, -1.38, Math.PI],
    [1.38, 7.95, 0, Math.PI / 2],
    [-1.38, 7.95, 0, -Math.PI / 2],
  ].forEach(([dx, dy, dz, ry]) => {
    const dial = new THREE.Mesh(dialGeo, dialMat);
    dial.position.set(dx, dy, dz);
    dial.rotation.y = ry;
    group.add(dial);
  });

  // 5. Steep copper alpine pyramid spire + snow ledge
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.24, 3.25), snowMat);
  ledge.position.y = 9.28;
  group.add(ledge);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(2.15, 3.7, 4), spireMat);
  spire.position.y = 11.2;
  spire.rotation.y = Math.PI / 4;
  spire.castShadow = true;
  group.add(spire);

  // 6. Brass finial spire & glowing lantern orb
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), brassMat);
  orb.position.y = 13.15;
  group.add(orb);
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.9, 6), brassMat);
  needle.position.y = 13.65;
  group.add(needle);

  return group;
}

function createGarage(b: BuildingDef, textures: ProceduralTextureSet, group: THREE.Group): THREE.Group {
  const timberMat = new THREE.MeshStandardMaterial({ map: textures.timberWall, color: '#8A6345', roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#344452', roughness: 0.62, metalness: 0.22 });
  const snowMat = new THREE.MeshStandardMaterial({ color: '#F3F8FC', roughness: 0.9 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#24303B', roughness: 0.55, metalness: 0.45 });
  const bayLightMat = new THREE.MeshStandardMaterial({
    color: '#FFE5A0',
    emissive: '#FFAE3B',
    emissiveIntensity: 1.35,
    roughness: 0.3,
  });

  // Back wall + left/right walls forming a wide welcoming garage bay opening toward -Z (Main St)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(b.w, 3.2, 0.45), timberMat);
  backWall.position.set(0, 1.6, b.d / 2 - 0.22);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(backWall);

  [-b.w / 2 + 0.28, b.w / 2 - 0.28].forEach((sx) => {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.56, 3.2, b.d), timberMat);
    side.position.set(sx, 1.6, 0);
    side.castShadow = true;
    side.receiveShadow = true;
    group.add(side);
  });

  // Cozy warm glowing interior wall panel
  const glowBack = new THREE.Mesh(new THREE.BoxGeometry(b.w - 1.4, 2.2, 0.12), bayLightMat);
  glowBack.position.set(0, 1.4, b.d / 2 - 0.5);
  group.add(glowBack);

  // Header beam across garage opening with hazard trim
  const header = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.2, 0.72, 0.6), steelMat);
  header.position.set(0, 2.95, -b.d / 2 + 0.25);
  header.castShadow = true;
  group.add(header);

  const haz = new THREE.Mesh(
    new THREE.BoxGeometry(b.w - 0.4, 0.26, 0.12),
    new THREE.MeshStandardMaterial({ map: textures.hazardStripe, roughness: 0.5 }),
  );
  haz.position.set(0, 2.66, -b.d / 2 - 0.06);
  group.add(haz);

  // Sloped roof + snow blanket
  const roof = new THREE.Mesh(new THREE.BoxGeometry(b.w + 1.0, 0.36, b.d + 1.2), roofMat);
  roof.position.set(0, 3.62, 0);
  roof.rotation.x = 0.12;
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  const roofSnow = new THREE.Mesh(new THREE.BoxGeometry(b.w + 1.08, 0.26, b.d + 1.24), snowMat);
  roofSnow.position.set(0, 3.9, 0);
  roofSnow.rotation.x = 0.12;
  group.add(roofSnow);

  // Rooftop "PLOW GARAGE" sign board facing Main Street (-Z)
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 1.18, 0.22),
    new THREE.MeshStandardMaterial({ map: textures.garageSign, roughness: 0.42 }),
  );
  signBoard.position.set(0, 4.45, -b.d / 2 + 0.4);
  signBoard.rotation.y = Math.PI;
  signBoard.castShadow = true;
  group.add(signBoard);

  return group;
}

export function createPineInstancedMeshes(trees: TreeDef[]): THREE.Group {
  const group = new THREE.Group();
  const count = trees.length;

  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.32, 1.65, 7);
  trunkGeo.translate(0, 0.825, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#5A3E2B', roughness: 0.92 });

  const tier1Geo = new THREE.ConeGeometry(1.72, 2.1, 8);
  tier1Geo.translate(0, 2.05, 0);
  const tier2Geo = new THREE.ConeGeometry(1.32, 1.95, 8);
  tier2Geo.translate(0, 3.25, 0);
  const tier3Geo = new THREE.ConeGeometry(0.88, 1.65, 8);
  tier3Geo.translate(0, 4.35, 0);

  const snow1Geo = new THREE.ConeGeometry(1.42, 0.82, 8);
  snow1Geo.translate(0, 2.75, 0);
  const snow2Geo = new THREE.ConeGeometry(1.06, 0.78, 8);
  snow2Geo.translate(0, 3.92, 0);
  const snow3Geo = new THREE.ConeGeometry(0.66, 0.72, 8);
  snow3Geo.translate(0, 4.92, 0);

  const foliageMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.88 });
  const snowMat = new THREE.MeshStandardMaterial({ color: '#F3F8FC', roughness: 0.9 });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  const t1 = new THREE.InstancedMesh(tier1Geo, foliageMat, count);
  const t2 = new THREE.InstancedMesh(tier2Geo, foliageMat, count);
  const t3 = new THREE.InstancedMesh(tier3Geo, foliageMat, count);
  const s1 = new THREE.InstancedMesh(snow1Geo, snowMat, count);
  const s2 = new THREE.InstancedMesh(snow2Geo, snowMat, count);
  const s3 = new THREE.InstancedMesh(snow3Geo, snowMat, count);

  trunks.castShadow = true;
  t1.castShadow = true;
  t2.castShadow = true;
  t3.castShadow = true;
  s1.receiveShadow = true;
  s2.receiveShadow = true;
  s3.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const baseGreen = new THREE.Color('#23543E');
  const tmpColor = new THREE.Color();

  trees.forEach((tr, i) => {
    dummy.position.set(tr.x, 0, tr.z);
    dummy.rotation.set(0, tr.rotY, 0);
    dummy.scale.set(tr.scale, tr.scale * (0.94 + Math.abs(tr.tint)), tr.scale);
    dummy.updateMatrix();

    trunks.setMatrixAt(i, dummy.matrix);
    t1.setMatrixAt(i, dummy.matrix);
    t2.setMatrixAt(i, dummy.matrix);
    t3.setMatrixAt(i, dummy.matrix);
    s1.setMatrixAt(i, dummy.matrix);
    s2.setMatrixAt(i, dummy.matrix);
    s3.setMatrixAt(i, dummy.matrix);

    tmpColor.copy(baseGreen).offsetHSL(tr.tint * 0.25, tr.tint * 0.35, tr.tint * 0.45);
    t1.setColorAt(i, tmpColor);
    t2.setColorAt(i, tmpColor);
    t3.setColorAt(i, tmpColor);
  });

  [trunks, t1, t2, t3, s1, s2, s3].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
    group.add(m);
  });
  [t1, t2, t3].forEach((m) => {
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  return group;
}

export function createStreetLamps(lamps: LampDef[]): THREE.Group {
  const group = new THREE.Group();
  if (lamps.length === 0) return group;

  const ironMat = new THREE.MeshStandardMaterial({ color: '#242D38', roughness: 0.45, metalness: 0.72 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#FFF0C2',
    emissive: '#FFAE38',
    emissiveIntensity: 2.0,
    roughness: 0.15,
  });

  const baseGeo = new THREE.CylinderGeometry(0.18, 0.28, 0.45, 8);
  const poleGeo = new THREE.CylinderGeometry(0.065, 0.1, 3.6, 8);
  const armGeo = new THREE.BoxGeometry(0.08, 0.08, 0.56);
  const capGeo = new THREE.ConeGeometry(0.26, 0.26, 4);
  const bulbGeo = new THREE.BoxGeometry(0.24, 0.3, 0.24);

  const count = lamps.length;
  const baseInst = new THREE.InstancedMesh(baseGeo, ironMat, count);
  const poleInst = new THREE.InstancedMesh(poleGeo, ironMat, count);
  const armInst = new THREE.InstancedMesh(armGeo, ironMat, count);
  const bulbInst = new THREE.InstancedMesh(bulbGeo, glassMat, count);
  const capInst = new THREE.InstancedMesh(capGeo, ironMat, count);

  baseInst.castShadow = true;
  poleInst.castShadow = true;

  const parentObj = new THREE.Object3D();
  const childObj = new THREE.Object3D();
  const mat = new THREE.Matrix4();

  for (let i = 0; i < count; i++) {
    const l = lamps[i];
    parentObj.position.set(l.x, 0, l.z);
    parentObj.rotation.set(0, l.rotY, 0);
    parentObj.scale.set(1, 1, 1);
    parentObj.updateMatrix();

    childObj.rotation.set(0, 0, 0);
    childObj.scale.set(1, 1, 1);

    childObj.position.set(0, 0.225, 0);
    childObj.updateMatrix();
    mat.multiplyMatrices(parentObj.matrix, childObj.matrix);
    baseInst.setMatrixAt(i, mat);

    childObj.position.set(0, 2.0, 0);
    childObj.updateMatrix();
    mat.multiplyMatrices(parentObj.matrix, childObj.matrix);
    poleInst.setMatrixAt(i, mat);

    childObj.position.set(0, 3.72, 0.22);
    childObj.updateMatrix();
    mat.multiplyMatrices(parentObj.matrix, childObj.matrix);
    armInst.setMatrixAt(i, mat);

    childObj.position.set(0, 3.48, 0.46);
    childObj.updateMatrix();
    mat.multiplyMatrices(parentObj.matrix, childObj.matrix);
    bulbInst.setMatrixAt(i, mat);

    childObj.position.set(0, 3.74, 0.46);
    childObj.rotation.set(0, Math.PI / 4, 0);
    childObj.updateMatrix();
    mat.multiplyMatrices(parentObj.matrix, childObj.matrix);
    capInst.setMatrixAt(i, mat);
  }

  [baseInst, poleInst, armInst, bulbInst, capInst].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    group.add(m);
  });

  return group;
}

export function createSnowmen(defs: SnowmanDef[]): SnowmanActor[] {
  const snowMat = new THREE.MeshStandardMaterial({ color: '#F7FAFD', roughness: 0.88 });
  const coalMat = new THREE.MeshStandardMaterial({ color: '#1E242B', roughness: 0.7 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: '#C0392B', roughness: 0.9 });
  const carrotMat = new THREE.MeshStandardMaterial({ color: '#E86A1E', roughness: 0.72 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#5A3D28', roughness: 0.92 });

  return defs.map((d) => {
    const group = new THREE.Group();
    group.position.set(d.x, 0.14, d.z);
    group.rotation.y = d.rotY;

    const pivot = new THREE.Group();
    group.add(pivot);

    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 10), snowMat);
    b1.scale.set(1, 0.88, 1);
    b1.position.y = 0.48;
    b1.castShadow = true;
    pivot.add(b1);

    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), snowMat);
    b2.position.y = 1.12;
    b2.castShadow = true;
    pivot.add(b2);

    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.085, 8, 14), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.46;
    pivot.add(scarf);

    const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), snowMat);
    b3.position.y = 1.66;
    b3.castShadow = true;
    pivot.add(b3);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 7), carrotMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 1.66, 0.34);
    pivot.add(nose);

    [-0.09, 0.09].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), coalMat);
      eye.position.set(ex, 1.74, 0.24);
      pivot.add(eye);
    });

    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 12), coalMat);
    hatBrim.position.y = 1.9;
    pivot.add(hatBrim);
    const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.38, 12), coalMat);
    hatTop.position.y = 2.09;
    pivot.add(hatTop);
    const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.08, 12), scarfMat);
    ribbon.position.y = 1.96;
    pivot.add(ribbon);

    [-1, 1].forEach((s) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.65, 5), woodMat);
      arm.position.set(s * 0.56, 1.24, 0);
      arm.rotation.z = s * 1.1;
      pivot.add(arm);
    });

    return {
      group,
      pivot,
      x: d.x,
      z: d.z,
      wobble: 0,
      wobbleVel: 0,
      cooldown: 0,
    };
  });
}

export function createSplitRailFences(segments: FenceSegment[]): THREE.Group {
  const group = new THREE.Group();
  if (segments.length === 0) return group;

  const woodMat = new THREE.MeshStandardMaterial({ color: '#7D5838', roughness: 0.9 });
  const snowMat = new THREE.MeshStandardMaterial({ color: '#F3F8FC', roughness: 0.9 });

  const postGeo = new THREE.BoxGeometry(0.18, 0.96, 0.18);
  const capGeo = new THREE.BoxGeometry(0.22, 0.09, 0.22);
  const railGeo = new THREE.BoxGeometry(0.1, 0.11, 1);

  let totalPosts = 0;
  for (let s = 0; s < segments.length; s++) {
    const seg = segments[s];
    const len = Math.hypot(seg.x2 - seg.x1, seg.z2 - seg.z1);
    const posts = Math.max(2, Math.round(len / 2.6));
    totalPosts += posts + 1;
  }

  const postInst = new THREE.InstancedMesh(postGeo, woodMat, totalPosts);
  const capInst = new THREE.InstancedMesh(capGeo, snowMat, totalPosts);
  const railInst = new THREE.InstancedMesh(railGeo, woodMat, segments.length * 2);

  postInst.castShadow = true;
  railInst.castShadow = true;

  const parentObj = new THREE.Object3D();
  const childObj = new THREE.Object3D();
  const mat = new THREE.Matrix4();
  let postIdx = 0;
  let railIdx = 0;

  for (let s = 0; s < segments.length; s++) {
    const seg = segments[s];
    const dx = seg.x2 - seg.x1;
    const dz = seg.z2 - seg.z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const posts = Math.max(2, Math.round(len / 2.6));

    parentObj.position.set((seg.x1 + seg.x2) / 2, 0.14, (seg.z1 + seg.z2) / 2);
    parentObj.rotation.set(0, angle, 0);
    parentObj.scale.set(1, 1, 1);
    parentObj.updateMatrix();

    childObj.rotation.set(0, 0, 0);
    childObj.scale.set(1, 1, 1);

    for (let i = 0; i <= posts; i++) {
      const pz = -len / 2 + (i / posts) * len;
      childObj.position.set(0, 0.48, pz);
      childObj.updateMatrix();
      mat.multiplyMatrices(parentObj.matrix, childObj.matrix);
      postInst.setMatrixAt(postIdx, mat);

      childObj.position.set(0, 0.99, pz);
      childObj.updateMatrix();
      mat.multiplyMatrices(parentObj.matrix, childObj.matrix);
      capInst.setMatrixAt(postIdx, mat);
      postIdx++;
    }

    childObj.scale.set(1, 1, len);
    for (const ry of [0.36, 0.72]) {
      childObj.position.set(0, ry, 0);
      childObj.updateMatrix();
      mat.multiplyMatrices(parentObj.matrix, childObj.matrix);
      railInst.setMatrixAt(railIdx++, mat);
    }
  }

  [postInst, capInst, railInst].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    group.add(m);
  });

  return group;
}

export function createAlpineBackdrop(): THREE.Group {
  const group = new THREE.Group();

  // Vast surrounding winter valley floor so no floating rectangular edge ever shows
  const basinMat = new THREE.MeshStandardMaterial({ color: '#DDE9F3', roughness: 0.92, metalness: 0.0 });
  const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(460, 460, 1, 1), basinMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.05;
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // Ring of sculpted snow-capped alpine mountain peaks outside the 96m basin + outer forest
  const rockMat = new THREE.MeshStandardMaterial({ color: '#6E8296', roughness: 0.92, flatShading: true });
  const peakSnowMat = new THREE.MeshStandardMaterial({ color: '#EFF5FA', roughness: 0.88, flatShading: true });

  const peakCount = 26;
  for (let i = 0; i < peakCount; i++) {
    const a = (i / peakCount) * Math.PI * 2 + (i % 2) * 0.08;
    const dist = 114 + (i % 3) * 18;
    const h = 28 + ((i * 37) % 32);
    const r = 22 + ((i * 19) % 16);

    const mg = new THREE.Group();
    mg.position.set(Math.cos(a) * dist, -0.5, Math.sin(a) * dist);
    mg.rotation.y = i * 1.1;

    const rock = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), rockMat);
    rock.position.y = h * 0.5;
    mg.add(rock);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.48, h * 0.48, 7), peakSnowMat);
    cap.position.y = h * 0.78;
    mg.add(cap);

    group.add(mg);
  }

  return group;
}

export function createGoldenBellMesh(): THREE.Group {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#F2C14E',
    emissive: '#D98A1A',
    emissiveIntensity: 0.45,
    roughness: 0.2,
    metalness: 0.9,
  });
  const redMat = new THREE.MeshStandardMaterial({ color: '#C0392B', roughness: 0.7 });

  const bellBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, 0.55, 12), goldMat);
  bellBody.position.y = 0.05;
  bellBody.castShadow = true;
  g.add(bellBody);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.06, 8, 14), goldMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = -0.22;
  g.add(rim);

  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), goldMat);
  clapper.position.y = -0.26;
  g.add(clapper);

  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 6, 12), redMat);
  bow.position.y = 0.36;
  g.add(bow);

  return g;
}

export function createBonfireMesh(x: number, z: number): BonfireActor {
  const group = new THREE.Group();
  group.position.set(x, 0.08, z);

  const stoneMat = new THREE.MeshStandardMaterial({ color: '#5A626A', roughness: 0.92 });
  const logMat = new THREE.MeshStandardMaterial({ color: '#5C3A21', roughness: 0.95 });
  const outerMat = new THREE.MeshBasicMaterial({
    color: '#FF6B1A',
    transparent: true,
    opacity: 0.9,
  });
  const innerMat = new THREE.MeshBasicMaterial({
    color: '#FFE066',
    transparent: true,
    opacity: 0.95,
  });
  const haloMat = new THREE.MeshBasicMaterial({
    color: '#FF9F38',
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  // Ring of hearth stones
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), stoneMat);
    st.position.set(Math.cos(a) * 0.85, 0.14, Math.sin(a) * 0.85);
    st.scale.set(1.1, 0.72, 1.0);
    st.castShadow = true;
    group.add(st);
  }

  // Crossed firewood logs
  for (let i = 0; i < 3; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.3, 6), logMat);
    log.position.y = 0.24;
    log.rotation.z = Math.PI / 2 - 0.22;
    log.rotation.y = (i * Math.PI) / 3;
    log.castShadow = true;
    group.add(log);
  }

  // Layered flickering flame cones
  const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.35, 7), outerMat);
  flameOuter.position.y = 0.76;
  group.add(flameOuter);

  const flameInner = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.92, 6), innerMat);
  flameInner.position.y = 0.56;
  group.add(flameInner);

  // Soft warm glow ring on the snow
  const halo = new THREE.Mesh(new THREE.CircleGeometry(3.2, 24), haloMat);
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.04;
  group.add(halo);

  return {
    group,
    flameInner,
    flameOuter,
    halo,
    x,
    z,
    phase: Math.random() * Math.PI * 2,
    cooldown: 0,
    visited: false,
  };
}

export function createFestivalTreeMesh(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0.05, z);

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#5A3E2B', roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#1F5C41', roughness: 0.85 });
  const snowMat = new THREE.MeshStandardMaterial({ color: '#F3F8FC', roughness: 0.9 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.9, 7), trunkMat);
  trunk.position.y = 0.45;
  trunk.castShadow = true;
  g.add(trunk);

  const tiers: [number, number, number][] = [
    [1.45, 1.9, 1.45],
    [1.08, 1.65, 2.55],
    [0.72, 1.35, 3.55],
  ];
  tiers.forEach(([r, h, y]) => {
    const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), leafMat);
    c.position.y = y;
    c.castShadow = true;
    g.add(c);
    const sc = new THREE.Mesh(new THREE.ConeGeometry(r * 0.72, 0.36, 9), snowMat);
    sc.position.y = y + h * 0.28;
    g.add(sc);
  });

  // Glowing festive ornaments around tiers
  const colors = ['#FFD452', '#FF6B5A', '#56CCF2', '#FFE8A3'];
  for (let i = 0; i < 12; i++) {
    const tier = i % 3;
    const ang = (i / 4) * Math.PI * 2 + tier * 0.7;
    const rad = [1.18, 0.88, 0.56][tier];
    const oy = [1.2, 2.35, 3.35][tier];
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 7, 7),
      new THREE.MeshBasicMaterial({ color: colors[i % colors.length] }),
    );
    orb.position.set(Math.cos(ang) * rad, oy, Math.sin(ang) * rad);
    g.add(orb);
  }

  // Golden topper star
  const star = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshStandardMaterial({
      color: '#FFD452',
      emissive: '#FFB822',
      emissiveIntensity: 1.6,
      roughness: 0.2,
    }),
  );
  star.position.y = 4.48;
  g.add(star);

  return g;
}

export function createBiomeLandscapeMesh(_biome: BiomeId, props: LandscapeProp[]): THREE.Group {
  const group = new THREE.Group();
  if (props.length === 0) return group;

  const snowMat = new THREE.MeshStandardMaterial({ color: '#F0F6FB', roughness: 0.92, metalness: 0.0 });
  const iceMat = new THREE.MeshStandardMaterial({
    color: '#9CD4F2',
    roughness: 0.14,
    metalness: 0.12,
    transparent: true,
    opacity: 0.9,
  });
  const glacierMat = new THREE.MeshStandardMaterial({
    color: '#84C3E8',
    roughness: 0.25,
    metalness: 0.08,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#6E4B32', roughness: 0.92 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#4E3422', roughness: 0.94 });
  const cliffMat = new THREE.MeshStandardMaterial({ color: '#6E6662', roughness: 0.94 });
  const cliffSlateMat = new THREE.MeshStandardMaterial({ color: '#58616B', roughness: 0.92 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#27313C', roughness: 0.55, metalness: 0.45 });
  const beaconMat = new THREE.MeshBasicMaterial({ color: '#FFB84A' });

  for (let i = 0; i < props.length; i++) {
    const p = props[i];
    if (p.kind === 'ice_sheet') {
      const sheetMat = p.color
        ? new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.2, metalness: 0.18 })
        : iceMat;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(p.w ?? 20, 0.16, p.d ?? 20), sheetMat);
      mesh.position.set(p.x, 0.04, p.z);
      mesh.rotation.y = p.rotY;
      mesh.receiveShadow = true;
      group.add(mesh);
    } else if (p.kind === 'glacier_spire') {
      const h = (p.h ?? 6) * p.scale;
      const r = 2.6 * p.scale;
      const spire = new THREE.Group();
      spire.position.set(p.x, 0, p.z);
      spire.rotation.y = p.rotY;

      const main = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), glacierMat);
      main.position.y = h * 0.46;
      main.castShadow = true;
      main.receiveShadow = true;
      spire.add(main);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.48, h * 0.36, 5), snowMat);
      cap.position.y = h * 0.78;
      spire.add(cap);

      const side = new THREE.Mesh(new THREE.ConeGeometry(r * 0.6, h * 0.62, 5), glacierMat);
      side.position.set(r * 0.65, h * 0.28, r * 0.15);
      side.rotation.z = -0.22;
      side.castShadow = true;
      spire.add(side);

      group.add(spire);
    } else if (p.kind === 'harbor_pier') {
      const pw = p.w ?? 6;
      const pd = p.d ?? 16;
      const pier = new THREE.Group();
      pier.position.set(p.x, 0, p.z);
      pier.rotation.y = p.rotY;

      const deck = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.4, pd), woodMat);
      deck.position.y = 0.58;
      deck.castShadow = true;
      deck.receiveShadow = true;
      pier.add(deck);

      const snowStrip = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.88, 0.08, pd * 0.92), snowMat);
      snowStrip.position.y = 0.82;
      pier.add(snowStrip);

      // Support pilings
      const pilingGeo = new THREE.CylinderGeometry(0.24, 0.28, 1.5, 6);
      for (const sx of [-pw * 0.42, pw * 0.42]) {
        for (let sz = -pd * 0.42; sz <= pd * 0.42 + 0.1; sz += pd * 0.42) {
          const post = new THREE.Mesh(pilingGeo, darkWoodMat);
          post.position.set(sx, 0.42, sz);
          post.castShadow = true;
          pier.add(post);
        }
      }
      group.add(pier);
    } else if (p.kind === 'cargo_crate') {
      const s = 1.45 * p.scale;
      const crateMat = new THREE.MeshStandardMaterial({ color: p.color ?? '#C04A32', roughness: 0.78 });
      const cg = new THREE.Group();
      cg.position.set(p.x, 0, p.z);
      cg.rotation.y = p.rotY;

      const box = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.85, s * 1.15), crateMat);
      box.position.y = s * 0.425 + 0.06;
      box.castShadow = true;
      box.receiveShadow = true;
      cg.add(box);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(s * 1.02, 0.12, s * 1.17), snowMat);
      cap.position.y = s * 0.85 + 0.1;
      cg.add(cap);
      group.add(cg);
    } else if (p.kind === 'harbor_bollard') {
      const bg = new THREE.Group();
      bg.position.set(p.x, 0, p.z);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.15, 7), ironMat);
      post.position.y = 0.58;
      post.castShadow = true;
      bg.add(post);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 7), beaconMat);
      lamp.position.y = 1.24;
      bg.add(lamp);
      group.add(bg);
    } else if (p.kind === 'canyon_cliff') {
      const h = (p.h ?? 10) * p.scale;
      const r = 4.2 * p.scale;
      const cg = new THREE.Group();
      cg.position.set(p.x, 0, p.z);
      cg.rotation.y = p.rotY;

      const base = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), cliffMat);
      base.scale.set(1.2, h / (r * 1.55), 0.78);
      base.position.y = h * 0.36;
      base.castShadow = true;
      base.receiveShadow = true;
      cg.add(base);

      const snowCap = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.72, 0), snowMat);
      snowCap.scale.set(1.15, 0.42, 0.75);
      snowCap.position.y = h * 0.68;
      cg.add(snowCap);
      group.add(cg);
    } else if (p.kind === 'canyon_boulder') {
      const r = 0.9 * p.scale;
      const bg = new THREE.Group();
      bg.position.set(p.x, 0, p.z);
      bg.rotation.y = p.rotY;

      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), cliffSlateMat);
      rock.scale.set(1.15, 0.72, 0.95);
      rock.position.y = r * 0.42;
      rock.castShadow = true;
      rock.receiveShadow = true;
      bg.add(rock);

      const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 0.72, 7, 5), snowMat);
      cap.scale.set(1.1, 0.35, 0.9);
      cap.position.y = r * 0.74;
      bg.add(cap);
      group.add(bg);
    } else if (p.kind === 'firewood_rack') {
      const fg = new THREE.Group();
      fg.position.set(p.x, 0, p.z);
      fg.rotation.y = p.rotY;

      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 0.65), darkWoodMat);
      frame.position.y = 0.12;
      fg.add(frame);

      const logGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.56, 6);
      logGeo.rotateX(Math.PI * 0.5);
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 4 - (row === 2 ? 1 : 0); col++) {
          const log = new THREE.Mesh(logGeo, woodMat);
          log.position.set(-0.42 + col * 0.27 + (row === 2 ? 0.13 : 0), 0.28 + row * 0.2, 0);
          log.castShadow = true;
          fg.add(log);
        }
      }
      const snowTop = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 0.52), snowMat);
      snowTop.position.y = 0.82;
      fg.add(snowTop);
      group.add(fg);
    } else if (p.kind === 'log_bench') {
      const lg = new THREE.Group();
      lg.position.set(p.x, 0, p.z);
      lg.rotation.y = p.rotY;

      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 0.52), woodMat);
      seat.position.y = 0.48;
      seat.castShadow = true;
      lg.add(seat);

      const legGeo = new THREE.BoxGeometry(0.16, 0.45, 0.42);
      const l1 = new THREE.Mesh(legGeo, darkWoodMat);
      l1.position.set(-0.62, 0.22, 0);
      const l2 = new THREE.Mesh(legGeo, darkWoodMat);
      l2.position.set(0.62, 0.22, 0);
      lg.add(l1, l2);

      const snow = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.07, 0.4), snowMat);
      snow.position.y = 0.58;
      lg.add(snow);
      group.add(lg);
    }
  }

  return group;
}

export function createAuroraBorealis(): AuroraRig {
  const group = new THREE.Group();
  const ribbons: THREE.Mesh[] = [];
  const materials: THREE.MeshBasicMaterial[] = [];

  const configs: { color: string; r: number; y: number; h: number }[] = [
    { color: '#38F2A5', r: 124, y: 46, h: 18 },
    { color: '#47C9FF', r: 138, y: 54, h: 16 },
    { color: '#A78BFA', r: 150, y: 61, h: 13 },
  ];

  configs.forEach((cfg, idx) => {
    const geo = new THREE.CylinderGeometry(cfg.r, cfg.r * 1.04, cfg.h, 40, 1, true, idx * 0.8, Math.PI * 1.35);
    const mat = new THREE.MeshBasicMaterial({
      color: cfg.color,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = cfg.y;
    mesh.rotation.y = idx * 1.2;
    group.add(mesh);
    ribbons.push(mesh);
    materials.push(mat);
  });

  group.visible = false;
  return { group, ribbons, materials };
}


export function createSnowDriftMesh(radius: number): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: '#F6FAFE', roughness: 0.92 });
  const mound = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), mat);
  mound.scale.set(1.15, 0.58, 0.92);
  mound.position.y = 0.04;
  mound.castShadow = true;
  mound.receiveShadow = true;
  g.add(mound);

  const side = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.68, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.55), mat);
  side.scale.set(1.2, 0.5, 0.9);
  side.position.set(radius * 0.42, 0.02, -radius * 0.18);
  side.receiveShadow = true;
  g.add(side);

  return g;
}

export type NpcCarVariant = 'sedan' | 'van' | 'suv';

export function createNpcCarMesh(colorHex: string, variant: NpcCarVariant = 'sedan'): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.42, metalness: 0.18 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1E2730', roughness: 0.72 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#7FA9C9', roughness: 0.18, metalness: 0.4 });
  const snowCapMat = new THREE.MeshStandardMaterial({ color: '#F3F8FC', roughness: 0.92 });
  const rackMat = new THREE.MeshStandardMaterial({ color: '#2E3A46', roughness: 0.6, metalness: 0.4 });
  const headMat = new THREE.MeshBasicMaterial({ color: '#FFF0B8' });
  const tailMat = new THREE.MeshBasicMaterial({ color: '#E74C3C' });

  const isVan = variant === 'van';
  const isSuv = variant === 'suv';
  const bodyW = isVan ? 1.68 : isSuv ? 1.66 : 1.56;
  const bodyH = isVan ? 0.85 : isSuv ? 0.66 : 0.56;
  const bodyL = isVan ? 3.55 : isSuv ? 3.2 : 3.0;
  const bodyY = isVan ? 0.74 : isSuv ? 0.62 : 0.54;

  // Lower chassis body
  const base = new THREE.Mesh(new THREE.BoxGeometry(bodyW, bodyH, bodyL), bodyMat);
  base.position.y = bodyY;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  if (isVan) {
    // Tall boxy cozy delivery/passenger van
    const upper = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.08, 0.72, bodyL - 0.42), bodyMat);
    upper.position.set(0, 1.48, -0.14);
    upper.castShadow = true;
    g.add(upper);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.24, 0.48, 0.08), glassMat);
    windshield.position.set(0, 1.46, bodyL * 0.5 - 0.32);
    g.add(windshield);
    [-1, 1].forEach((s) => {
      const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.4, bodyL * 0.42), glassMat);
      sideWin.position.set(s * ((bodyW - 0.08) * 0.5), 1.48, 0.22);
      g.add(sideWin);
    });
    const snowCap = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.16, 0.1, bodyL - 0.56), snowCapMat);
    snowCap.position.set(0, 1.88, -0.14);
    g.add(snowCap);
  } else {
    // Sedan or tall SUV greenhouse cabin
    const cabL = isSuv ? 2.2 : 1.7;
    const cabH = isSuv ? 0.62 : 0.52;
    const cabZ = isSuv ? -0.25 : -0.15;
    const cabY = bodyY + bodyH * 0.5 + cabH * 0.5 - 0.04;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.18, cabH, cabL), glassMat);
    cabin.position.set(0, cabY, cabZ);
    cabin.castShadow = true;
    g.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.12, 0.12, cabL + 0.06), bodyMat);
    roof.position.set(0, cabY + cabH * 0.5 + 0.03, cabZ);
    g.add(roof);
    const snowCap = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.22, 0.08, cabL - 0.1), snowCapMat);
    snowCap.position.set(0, cabY + cabH * 0.5 + 0.12, cabZ);
    g.add(snowCap);

    if (isSuv) {
      // Rugged winter roof rack bars + spare tire mounted on back!
      [-0.52, 0.52].forEach((rx) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, cabL - 0.2), rackMat);
        rail.position.set(rx, cabY + cabH * 0.5 + 0.14, cabZ);
        g.add(rail);
      });
      const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 12), darkMat);
      spare.rotation.x = Math.PI / 2;
      spare.position.set(0, 0.85, -bodyL * 0.5 - 0.1);
      g.add(spare);
    }
  }

  // 4 Wheels
  const wheelR = isSuv ? 0.38 : isVan ? 0.35 : 0.32;
  const wheelZ = bodyL * 0.33;
  const wheelX = bodyW * 0.5;
  const wheelGeo = new THREE.CylinderGeometry(wheelR, wheelR, 0.24, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  [
    [-wheelX, wheelR, wheelZ],
    [wheelX, wheelR, wheelZ],
    [-wheelX, wheelR, -wheelZ],
    [wheelX, wheelR, -wheelZ],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wheelGeo, darkMat);
    w.position.set(wx, wy, wz);
    g.add(w);
  });

  // Headlights (+Z front) & taillights (-Z rear)
  const lightY = isVan ? 0.72 : 0.58;
  [-bodyW * 0.32, bodyW * 0.32].forEach((sx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.06), headMat);
    hl.position.set(sx, lightY, bodyL * 0.5 + 0.02);
    g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.06), tailMat);
    tl.position.set(sx, lightY, -bodyL * 0.5 - 0.02);
    g.add(tl);
  });

  return g;
}

export interface DeerRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  neckPivot: THREE.Group;
  legs: THREE.Group[];
}

export function createDeerMesh(isStag = false): DeerRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const coatMat = new THREE.MeshStandardMaterial({
    color: isStag ? '#8C5B38' : '#A67248',
    roughness: 0.88,
  });
  const bellyMat = new THREE.MeshStandardMaterial({ color: '#E8D8C2', roughness: 0.9 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: '#2B221D', roughness: 0.9 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: '#D8C9B0', roughness: 0.78 });
  const noseMat = new THREE.MeshBasicMaterial({ color: '#1E1A18' });

  // Ground shadow
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.55, 12),
    new THREE.MeshBasicMaterial({
      color: '#101B28',
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  // Body torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.46, 1.08), coatMat);
  torso.position.y = 0.92;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Cute white tail
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 6), bellyMat);
  tail.rotation.x = -Math.PI * 0.65;
  tail.position.set(0, 1.04, -0.58);
  bodyPivot.add(tail);

  // 4 slender articulated legs
  const legPositions: [number, number][] = [
    [-0.17, 0.38],
    [0.17, 0.38],
    [-0.17, -0.38],
    [0.17, -0.38],
  ];
  const legs = legPositions.map(([lx, lz]) => {
    const pivot = new THREE.Group();
    pivot.position.set(lx, 0.74, lz);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.7, 6), coatMat);
    upper.position.y = -0.35;
    upper.castShadow = true;
    pivot.add(upper);
    const hoof = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.08, 0.1), hoofMat);
    hoof.position.y = -0.7;
    pivot.add(hoof);
    bodyPivot.add(pivot);
    return pivot;
  });

  // Neck + Head pivot for grazing bob
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 1.06, 0.44);
  bodyPivot.add(neckPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.56, 7), coatMat);
  neck.position.set(0, 0.24, 0.12);
  neck.rotation.x = 0.35;
  neck.castShadow = true;
  neckPivot.add(neck);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.38), coatMat);
  head.position.set(0, 0.5, 0.28);
  head.castShadow = true;
  neckPivot.add(head);

  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.13, 0.22), bellyMat);
  muzzle.position.set(0, 0.46, 0.5);
  neckPivot.add(muzzle);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), noseMat);
  nose.position.set(0, 0.49, 0.61);
  neckPivot.add(nose);

  [-0.12, 0.12].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 5), coatMat);
    ear.position.set(ex, 0.66, 0.18);
    ear.rotation.z = ex < 0 ? 0.5 : -0.5;
    ear.rotation.x = -0.25;
    neckPivot.add(ear);
  });

  if (isStag) {
    [-0.1, 0.1].forEach((ax) => {
      const sign = ax < 0 ? -1 : 1;
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.46, 5), antlerMat);
      beam.position.set(ax * 1.4, 0.8, 0.16);
      beam.rotation.z = -sign * 0.48;
      beam.rotation.x = -0.2;
      neckPivot.add(beam);

      const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.24, 5), antlerMat);
      tine.position.set(ax * 2.1, 0.9, 0.24);
      tine.rotation.x = 0.4;
      tine.rotation.z = -sign * 0.25;
      neckPivot.add(tine);
    });
  }

  return { root, bodyPivot, neckPivot, legs };
}

export function createVillagerActor(
  x: number,
  z: number,
  rotY: number,
  coatColor: string,
  beanieColor: string,
): VillagerActor {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;

  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const coatMat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.78 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#F2CCB0', roughness: 0.65 });
  const beanieMat = new THREE.MeshStandardMaterial({ color: beanieColor, roughness: 0.85 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#2B2F36', roughness: 0.8 });

  // Boots
  [-0.14, 0.14].forEach((lx) => {
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.22), bootMat);
    boot.position.set(lx, 0.14, 0);
    bodyPivot.add(boot);
  });

  // Winter coat torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.76, 10), coatMat);
  torso.position.y = 0.64;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Scarf
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 6, 12), beanieMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.02;
  bodyPivot.add(scarf);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), skinMat);
  head.position.y = 1.24;
  head.castShadow = true;
  bodyPivot.add(head);

  // Cozy beanie & pom-pom
  const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.255, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), beanieMat);
  beanie.position.y = 1.27;
  bodyPivot.add(beanie);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshStandardMaterial({ color: '#F5EFE4', roughness: 0.9 }));
  pom.position.y = 1.54;
  bodyPivot.add(pom);

  // Left arm (resting)
  const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.44, 7), coatMat);
  leftArm.position.set(-0.34, 0.76, 0);
  leftArm.rotation.z = 0.28;
  bodyPivot.add(leftArm);

  // Right arm (articulated pivot for waving!)
  const armPivot = new THREE.Group();
  armPivot.position.set(0.3, 0.94, 0);
  bodyPivot.add(armPivot);
  const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.46, 7), coatMat);
  rightArm.position.set(0.04, -0.2, 0);
  armPivot.add(rightArm);
  const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.085, 7, 7), beanieMat);
  mitten.position.set(0.04, -0.44, 0);
  armPivot.add(mitten);

  return {
    group,
    armPivot,
    bodyPivot,
    x,
    z,
    baseRotY: rotY,
    wavePhase: Math.random() * Math.PI * 2,
    cheerTimer: 0,
    tipCooldown: 0,
  };
}

/**
 * Persistent glowing vertical light pillar + floating diamond cap rendered with depthTest: false
 * so objective markers remain visible above/through buildings, trees, and terrain at all times.
 */
export function createObjectiveBeaconPillar(
  colorHex: string,
  height = 13.5,
): THREE.Group {
  const g = new THREE.Group();
  g.renderOrder = 990;

  // Translucent inner light beam
  const beamMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.42, height, 10, 1, true),
    beamMat,
  );
  beam.position.y = height * 0.5 + 0.1;
  beam.renderOrder = 990;
  g.add(beam);

  // Soft wider outer halo column
  const haloMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.1,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const halo = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.72, height, 10, 1, true),
    haloMat,
  );
  halo.position.y = height * 0.5 + 0.1;
  halo.renderOrder = 989;
  g.add(halo);

  // Always-on-top floating diamond cap (never occluded by buildings/pines!)
  const capGroup = new THREE.Group();
  capGroup.name = 'objectiveCap';
  capGroup.position.y = height + 0.65;
  capGroup.userData.baseY = height + 0.65;
  capGroup.renderOrder = 999;

  const outlineMat = new THREE.MeshBasicMaterial({
    color: '#0F1A26',
    transparent: true,
    opacity: 0.85,
    depthTest: false,
    depthWrite: false,
  });
  const outline = new THREE.Mesh(new THREE.OctahedronGeometry(0.76, 0), outlineMat);
  outline.scale.set(0.85, 1.25, 0.85);
  outline.renderOrder = 998;
  capGroup.add(outline);

  const capMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.96,
    depthTest: false,
    depthWrite: false,
  });
  const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), capMat);
  cap.scale.set(0.85, 1.25, 0.85);
  cap.renderOrder = 999;
  capGroup.add(cap);

  const coreMat = new THREE.MeshBasicMaterial({
    color: '#FFFFFF',
    transparent: true,
    opacity: 0.92,
    depthTest: false,
    depthWrite: false,
  });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), coreMat);
  core.renderOrder = 1000;
  capGroup.add(core);

  // Downward pointer chevron beneath diamond
  const pointer = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.58, 6), capMat);
  pointer.rotation.x = Math.PI;
  pointer.position.y = -0.95;
  pointer.renderOrder = 999;
  capGroup.add(pointer);

  g.add(capGroup);
  return g;
}

export interface PlayerRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  armLeft: THREE.Group;
  armRight: THREE.Group;
  legLeft: THREE.Group;
  legRight: THREE.Group;
  fpvHidden: THREE.Object3D[];
  setJacketColor: (hex: string) => void;
  applyAppearance: (appearance: Partial<PlayerAppearance>) => void;
}

export function createPlayerCharacter(
  paintOrAppearance: string | Partial<PlayerAppearance> = '#E07A22',
): PlayerRig {
  const initApp: PlayerAppearance =
    typeof paintOrAppearance === 'string'
      ? { ...DEFAULT_PLAYER_APPEARANCE, jacketColor: paintOrAppearance }
      : { ...DEFAULT_PLAYER_APPEARANCE, ...paintOrAppearance };

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const jacketMat = new THREE.MeshStandardMaterial({ color: initApp.jacketColor, roughness: 0.72 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#243242', roughness: 0.82 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#1A1F26', roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: initApp.skinColor, roughness: 0.65 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: initApp.scarfColor, roughness: 0.88 });
  const hatMat = new THREE.MeshStandardMaterial({ color: initApp.hatColor, roughness: 0.8 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#F5EFE4', roughness: 0.88 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: '#2B3B4E', roughness: 0.78 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#8A5A32', roughness: 0.76 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#DCE6F0', roughness: 0.3, metalness: 0.65 });

  // Soft ground contact shadow ring
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 16),
    new THREE.MeshBasicMaterial({
      color: '#101B28',
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  // Articulated Legs
  const makeLeg = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.14, 0.56, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.42, 8), pantsMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    pivot.add(thigh);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.2, 0.29), bootMat);
    boot.position.set(0, -0.46, 0.05);
    boot.castShadow = true;
    pivot.add(boot);
    bodyPivot.add(pivot);
    return pivot;
  };
  const legLeft = makeLeg(-1);
  const legRight = makeLeg(1);

  // Cozy padded parka torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.33, 0.66, 10), jacketMat);
  torso.position.y = 0.88;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Reflective safety stripe across parka chest/back (matches snowplow crew!)
  const stripeMat = new THREE.MeshStandardMaterial({
    color: '#FFE066',
    emissive: '#B88400',
    emissiveIntensity: 0.35,
    roughness: 0.4,
  });
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.32, 0.09, 10), stripeMat);
  stripe.position.y = 0.78;
  bodyPivot.add(stripe);

  // Backpack
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.4, 0.18), pantsMat);
  pack.position.set(0, 0.9, -0.26);
  pack.castShadow = true;
  bodyPivot.add(pack);

  // Scarf (hidden in FPV walking)
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.075, 6, 12), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.24;
  bodyPivot.add(scarf);

  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.05), scarfMat);
  scarfTail.position.set(0.12, 1.09, -0.24);
  scarfTail.rotation.x = 0.2;
  bodyPivot.add(scarfTail);

  // Head + knit beanie + goggles + pom-pom (hidden in FPV walking)
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.46;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  // Cozy eyes (+Z forward)
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#1A1F26' });
  [-0.08, 0.08].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), eyeMat);
    eye.position.set(ex, 0.03, 0.215);
    headGroup.add(eye);
  });

  // 4 distinct customizable winter hat styles
  const hatBeanie = new THREE.Group();
  const beanieDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hatMat,
  );
  beanieDome.position.y = 0.03;
  hatBeanie.add(beanieDome);
  const beanieBrim = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.048, 6, 12), trimMat);
  beanieBrim.rotation.x = Math.PI / 2;
  beanieBrim.position.y = 0.06;
  hatBeanie.add(beanieBrim);
  const beaniePom = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), trimMat);
  beaniePom.position.y = 0.31;
  hatBeanie.add(beaniePom);
  headGroup.add(hatBeanie);

  const hatUshanka = new THREE.Group();
  const ushankaCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.265, 0.2, 10), hatMat);
  ushankaCrown.position.y = 0.14;
  hatUshanka.add(ushankaCrown);
  const ushankaFront = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), trimMat);
  ushankaFront.position.set(0, 0.14, 0.22);
  hatUshanka.add(ushankaFront);
  [-1, 1].forEach((side) => {
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.16), hatMat);
    flap.position.set(side * 0.25, 0.01, 0);
    flap.rotation.z = side * -0.14;
    hatUshanka.add(flap);
    const fur = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.2, 0.13), trimMat);
    fur.position.set(side * 0.24, -0.02, 0.01);
    hatUshanka.add(fur);
  });
  headGroup.add(hatUshanka);

  const hatHelmet = new THREE.Group();
  const helmetShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.27, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.54),
    hatMat,
  );
  helmetShell.position.y = 0.04;
  hatHelmet.add(helmetShell);
  const helmetVisor = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.29, 0.035, 10, 1, false, -0.7, 1.4), hatMat);
  helmetVisor.position.set(0, 0.055, 0.05);
  hatHelmet.add(helmetVisor);
  const headlamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.065, 0.06),
    new THREE.MeshStandardMaterial({ color: '#FFF7D6', emissive: '#FFD452', emissiveIntensity: 0.75 }),
  );
  headlamp.position.set(0, 0.15, 0.26);
  hatHelmet.add(headlamp);
  headGroup.add(hatHelmet);

  const hatFestive = new THREE.Group();
  const festiveCone = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.44, 10), hatMat);
  festiveCone.position.set(0, 0.25, -0.03);
  festiveCone.rotation.x = -0.22;
  hatFestive.add(festiveCone);
  const festiveRim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.055, 6, 12), trimMat);
  festiveRim.rotation.x = Math.PI / 2;
  festiveRim.position.y = 0.07;
  hatFestive.add(festiveRim);
  const festivePom = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), trimMat);
  festivePom.position.set(0, 0.45, -0.09);
  hatFestive.add(festivePom);
  headGroup.add(hatFestive);

  const applyHatVisibility = (style: HatStyle) => {
    hatBeanie.visible = style === 'beanie';
    hatUshanka.visible = style === 'ushanka';
    hatHelmet.visible = style === 'helmet';
    hatFestive.visible = style === 'festive';
  };
  applyHatVisibility(initApp.hatStyle);

  bodyPivot.add(headGroup);

  // Articulated Arms
  const armLeft = new THREE.Group();
  armLeft.position.set(-0.34, 1.12, 0);
  const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.088, 0.44, 8), jacketMat);
  lSleeve.position.set(0, -0.2, 0);
  lSleeve.castShadow = true;
  armLeft.add(lSleeve);
  const lGlove = new THREE.Mesh(new THREE.SphereGeometry(0.085, 7, 7), gloveMat);
  lGlove.position.set(0, -0.43, 0);
  armLeft.add(lGlove);
  bodyPivot.add(armLeft);

  const armRight = new THREE.Group();
  armRight.position.set(0.34, 1.12, 0);
  const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.088, 0.44, 8), jacketMat);
  rSleeve.position.set(0, -0.2, 0);
  rSleeve.castShadow = true;
  armRight.add(rSleeve);
  const rGlove = new THREE.Mesh(new THREE.SphereGeometry(0.085, 7, 7), gloveMat);
  rGlove.position.set(0, -0.43, 0);
  armRight.add(rGlove);

  // Handy snow shovel carried in right hand so clearing footpaths on foot feels tactile!
  const shovelGroup = new THREE.Group();
  shovelGroup.position.set(0.04, -0.42, 0.14);
  shovelGroup.rotation.x = 0.68;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.18, 7), woodMat);
  handle.position.y = 0.18;
  shovelGroup.add(handle);
  const grip = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.02, 6, 10), bootMat);
  grip.position.y = -0.4;
  shovelGroup.add(grip);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.05), steelMat);
  blade.position.set(0, 0.78, 0.02);
  blade.rotation.x = -0.22;
  blade.castShadow = true;
  shovelGroup.add(blade);
  armRight.add(shovelGroup);

  bodyPivot.add(armRight);

  return {
    root,
    bodyPivot,
    armLeft,
    armRight,
    legLeft,
    legRight,
    fpvHidden: [headGroup, scarf, scarfTail],
    setJacketColor: (hex: string) => {
      jacketMat.color.set(hex);
    },
    applyAppearance: (appearance: Partial<PlayerAppearance>) => {
      if (appearance.jacketColor) jacketMat.color.set(appearance.jacketColor);
      if (appearance.hatColor) hatMat.color.set(appearance.hatColor);
      if (appearance.scarfColor) scarfMat.color.set(appearance.scarfColor);
      if (appearance.skinColor) skinMat.color.set(appearance.skinColor);
      if (appearance.hatStyle) applyHatVisibility(appearance.hatStyle);
    },
  };
}

export function createRescueBeaconMesh(): THREE.Group {
  const g = new THREE.Group();
  const cyanMat = new THREE.MeshBasicMaterial({
    color: '#38BDF8',
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.75, 2.35, 28), cyanMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.09;
  g.add(ring);

  const marker = new THREE.Group();
  marker.position.y = 1.9;
  marker.name = 'beaconMarker';
  const diamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.45, 0),
    new THREE.MeshStandardMaterial({
      color: '#38BDF8',
      emissive: '#0284C7',
      emissiveIntensity: 1.1,
      roughness: 0.25,
    }),
  );
  marker.add(diamond);
  g.add(marker);

  // Persistent tall light pillar + always-visible floating pin
  g.add(createObjectiveBeaconPillar('#38BDF8', 13.0));

  // Pile of blocking driveway snow
  const mound = createSnowDriftMesh(1.45);
  mound.name = 'drivewayMound';
  g.add(mound);

  return g;
}

export function createIcePatchMesh(radiusX: number, radiusZ: number): THREE.Group {
  const g = new THREE.Group();
  const iceMat = new THREE.MeshStandardMaterial({
    color: '#A6E1FA',
    emissive: '#38BDF8',
    emissiveIntensity: 0.22,
    roughness: 0.08,
    metalness: 0.35,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const rimMat = new THREE.MeshBasicMaterial({
    color: '#E0F5FF',
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });

  const patch = new THREE.Mesh(new THREE.CircleGeometry(1, 20), iceMat);
  patch.rotation.x = -Math.PI / 2;
  patch.scale.set(radiusX, radiusZ, 1);
  patch.position.y = 0.05;
  g.add(patch);

  const rim = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.0, 20), rimMat);
  rim.rotation.x = -Math.PI / 2;
  rim.scale.set(radiusX, radiusZ, 1);
  rim.position.y = 0.055;
  g.add(rim);

  return g;
}

export function createTowTargetMesh(colorHex = '#8E64A8'): THREE.Group {
  const g = new THREE.Group();
  const car = createNpcCarMesh(colorHex);
  // Subtle tilt like stalled in a snowdrift
  car.rotation.z = 0.04;
  g.add(car);

  const hazardMat = new THREE.MeshStandardMaterial({
    color: '#FF9F1C',
    emissive: '#FF7B00',
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.18, 12), hazardMat);
  beacon.name = 'towHazard';
  beacon.position.set(0, 1.52, -0.15);
  g.add(beacon);

  const ringMat = new THREE.MeshBasicMaterial({
    color: '#FF8A38',
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.1, 2.6, 28), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.09;
  ring.name = 'towRing';
  g.add(ring);

  // Persistent tall orange pillar + floating pin (hidden once hitched to truck)
  const pillar = createObjectiveBeaconPillar('#FF8A38', 13.5);
  pillar.name = 'towBeacon';
  g.add(pillar);

  return g;
}

export function createDeliveryCrateMesh(): THREE.Group {
  const g = new THREE.Group();
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#FFD452',
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.55, 2.05, 24), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.09;
  g.add(ring);

  const crateGroup = new THREE.Group();
  crateGroup.name = 'crateFloat';
  crateGroup.position.y = 0.95;

  const boxMat = new THREE.MeshStandardMaterial({ color: '#D97724', roughness: 0.65 });
  const tapeMat = new THREE.MeshStandardMaterial({ color: '#F5EFE4', roughness: 0.5 });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: '#FFD452',
    emissive: '#D98A1A',
    emissiveIntensity: 0.65,
    roughness: 0.3,
  });

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.95), boxMat);
  box.castShadow = true;
  crateGroup.add(box);
  const cross1 = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.75, 0.16), tapeMat);
  const cross2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.75, 0.98), tapeMat);
  crateGroup.add(cross1, cross2);
  const topStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), ribbonMat);
  topStar.position.y = 0.62;
  crateGroup.add(topStar);

  g.add(crateGroup);

  // Persistent gold beacon pillar + floating pin
  g.add(createObjectiveBeaconPillar('#FFD452', 12.5));

  return g;
}

export function createDeliveryZoneMesh(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: '#4EA876',
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.1, 2.75, 28), mat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.1;
  g.add(ring);

  const marker = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 0.95, 6),
    new THREE.MeshStandardMaterial({
      color: '#68D391',
      emissive: '#2B6E4E',
      emissiveIntensity: 1.2,
      roughness: 0.25,
    }),
  );
  marker.name = 'dropMarker';
  marker.rotation.x = Math.PI;
  marker.position.y = 2.05;
  g.add(marker);

  // Persistent emerald beacon pillar + floating pin
  g.add(createObjectiveBeaconPillar('#4EA876', 14.0));

  return g;
}

export function createFuelCanMesh(): THREE.Group {
  const g = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({
    color: '#D63B2F',
    roughness: 0.42,
    metalness: 0.18,
    emissive: '#5E120C',
    emissiveIntensity: 0.35,
  });
  const capMat = new THREE.MeshStandardMaterial({ color: '#F2C14E', roughness: 0.4, metalness: 0.35 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#2B2B2E', roughness: 0.65 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.24), redMat);
  body.position.y = 0.28;
  body.castShadow = true;
  g.add(body);

  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.09), darkMat);
  handle.position.set(-0.04, 0.6, 0);
  g.add(handle);

  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.16, 8), capMat);
  spout.position.set(0.13, 0.62, 0);
  spout.rotation.z = -0.35;
  g.add(spout);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.1, 0.26), capMat);
  stripe.position.y = 0.3;
  g.add(stripe);

  return g;
}

export function createHotCocoaStandMesh(): THREE.Group {
  const g = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({ color: '#7A4E2D', roughness: 0.88 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#4E311B', roughness: 0.9 });
  const redAwningMat = new THREE.MeshStandardMaterial({ color: '#C0392B', roughness: 0.72 });
  const creamMat = new THREE.MeshStandardMaterial({ color: '#F7EFE2', roughness: 0.78 });
  const snowMat = new THREE.MeshStandardMaterial({ color: '#EEF5FB', roughness: 0.92 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: '#FFE099',
    emissive: '#FFAE42',
    emissiveIntensity: 1.4,
    roughness: 0.25,
  });

  // Soft warm snow halo ring inviting players
  const haloMat = new THREE.MeshBasicMaterial({
    color: '#FFB84D',
    transparent: true,
    opacity: 0.3,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const halo = new THREE.Mesh(new THREE.CircleGeometry(3.4, 24), haloMat);
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.05;
  g.add(halo);

  // Wooden base & counter
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.05, 1.75), woodMat);
  base.position.y = 0.525;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.14, 1.95), creamMat);
  counter.position.y = 1.1;
  counter.castShadow = true;
  g.add(counter);

  // Corner posts
  const postCoords: [number, number][] = [
    [-1.25, -0.75],
    [1.25, -0.75],
    [-1.25, 0.75],
    [1.25, 0.75],
  ];
  postCoords.forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.45, 0.14), darkWoodMat);
    post.position.set(px, 1.85, pz);
    post.castShadow = true;
    g.add(post);
  });

  // Glowing warm back window panel
  const glowWin = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.9, 0.12), glowMat);
  glowWin.position.set(0, 1.68, -0.68);
  g.add(glowWin);

  // Striped red/cream awning roof
  for (let i = 0; i < 6; i++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.16, 2.35),
      i % 2 === 0 ? redAwningMat : creamMat,
    );
    stripe.position.set(-1.3 + i * 0.52, 2.66, 0.08);
    stripe.rotation.x = 0.16;
    stripe.castShadow = true;
    g.add(stripe);
  }
  const snowCap = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.16, 1.85), snowMat);
  snowCap.position.set(0, 2.78, -0.02);
  snowCap.rotation.x = 0.16;
  g.add(snowCap);

  // Giant charming Hot Cocoa mug sign on the roof!
  const mugGroup = new THREE.Group();
  mugGroup.position.set(0, 3.22, 0.15);
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.3, 0.62, 12), redAwningMat);
  mug.castShadow = true;
  mugGroup.add(mug);
  const cocoa = new THREE.Mesh(
    new THREE.CircleGeometry(0.32, 12),
    new THREE.MeshStandardMaterial({ color: '#4A2B18', roughness: 0.4 }),
  );
  cocoa.rotation.x = -Math.PI / 2;
  cocoa.position.y = 0.315;
  mugGroup.add(cocoa);
  const mallow1 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.11), creamMat);
  mallow1.position.set(-0.08, 0.34, 0.05);
  const mallow2 = mallow1.clone();
  mallow2.position.set(0.1, 0.34, -0.06);
  mugGroup.add(mallow1, mallow2);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 6, 12), creamMat);
  handle.position.set(0.34, 0, 0);
  mugGroup.add(handle);
  g.add(mugGroup);

  return g;
}

export function createFallenTreeMesh(): THREE.Group {
  const g = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({ color: '#5E3E26', roughness: 0.94 });
  const pineMat = new THREE.MeshStandardMaterial({ color: '#26533B', roughness: 0.9 });
  const snowMat = new THREE.MeshStandardMaterial({ color: '#F0F6FC', roughness: 0.92 });
  const coneMat = new THREE.MeshStandardMaterial({ color: '#FF6B1A', roughness: 0.55 });

  // Main fallen pine trunk lying across the lane
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 4.4, 8), barkMat);
  trunk.rotation.z = Math.PI * 0.5;
  trunk.rotation.y = 0.08;
  trunk.position.y = 0.32;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Pine foliage crown on one end + broken branches + snow dusting
  const crownCoords: [number, number, number, number][] = [
    [-1.4, 0.48, 0.15, 0.85],
    [-0.65, 0.52, -0.22, 0.72],
    [0.25, 0.46, 0.25, 0.62],
  ];
  crownCoords.forEach(([bx, by, bz, r]) => {
    const bough = new THREE.Mesh(new THREE.ConeGeometry(r, 1.35, 7), pineMat);
    bough.position.set(bx, by, bz);
    bough.rotation.z = Math.PI * 0.46;
    bough.rotation.y = bz * 1.4;
    bough.castShadow = true;
    g.add(bough);

    const snowPatch = new THREE.Mesh(new THREE.SphereGeometry(r * 0.55, 7, 5), snowMat);
    snowPatch.scale.set(1.2, 0.45, 0.95);
    snowPatch.position.set(bx, by + r * 0.55, bz);
    g.add(snowPatch);
  });

  // Safety orange cone beside the fallen trunk
  const coneBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.42), coneMat);
  coneBase.position.set(1.65, 0.04, 0.72);
  const coneBody = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.52, 8), coneMat);
  coneBody.position.set(1.65, 0.31, 0.72);
  coneBody.castShadow = true;
  const coneStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.1, 8), snowMat);
  coneStripe.position.set(1.65, 0.34, 0.72);
  g.add(coneBase, coneBody, coneStripe);

  // Warning ring on road
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.85, 2.2, 26),
    new THREE.MeshBasicMaterial({
      color: '#FF7A2F',
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.07;
  ring.name = 'obstacleRing';
  g.add(ring);

  return g;
}

export function createStalledObstacleCarMesh(colorHex = '#B94E3E'): THREE.Group {
  const g = new THREE.Group();
  const car = createNpcCarMesh(colorHex);
  car.rotation.z = -0.05;
  car.rotation.x = 0.03;
  g.add(car);

  const snowMat = new THREE.MeshStandardMaterial({ color: '#F2F7FC', roughness: 0.92 });
  // Snowdrift banking front & side tires so player clearly sees it's stuck
  const driftFront = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5),
    snowMat,
  );
  driftFront.scale.set(1.35, 0.48, 0.75);
  driftFront.position.set(0, 0.03, 1.45);
  g.add(driftFront);

  const driftSide = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.5),
    snowMat,
  );
  driftSide.scale.set(0.75, 0.42, 1.4);
  driftSide.position.set(-0.92, 0.03, 0);
  g.add(driftSide);

  // Blinking amber hazard beacon on roof
  const hazardMat = new THREE.MeshStandardMaterial({
    color: '#FFB830',
    emissive: '#FF8800',
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.14, 10), hazardMat);
  beacon.position.set(0, 1.5, -0.15);
  beacon.name = 'stalledHazard';
  g.add(beacon);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.9, 2.28, 26),
    new THREE.MeshBasicMaterial({
      color: '#FFB02E',
      transparent: true,
      opacity: 0.74,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.07;
  ring.name = 'obstacleRing';
  g.add(ring);

  return g;
}

export interface PlayerHomeCornerRig {
  group: THREE.Group;
  coffeeRing: THREE.Mesh;
  mailRing: THREE.Mesh;
  mailFlag: THREE.Mesh;
  hearthRing: THREE.Mesh;
  hearthGlow: THREE.Mesh;
  doorRing: THREE.Mesh;
  lanternMat: THREE.MeshStandardMaterial;
}

/**
 * Builds the player's cozy Alpine Home Porch Corner with interactive morning/evening props:
 * - Warm porch deck, roof awning, glowing lantern & welcome mat
 * - Steaming morning coffee table
 * - Village mailbox with hinged red flag (flips down when read)
 * - Firewood rack & glowing hearth brazier
 * - Front door return ring for evening rest
 */
export function createPlayerHomeCorner(): PlayerHomeCornerRig {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#7D5030', roughness: 0.85 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#4E311E', roughness: 0.88 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#2F4858', roughness: 0.72 });
  const snowMat = new THREE.MeshStandardMaterial({ color: '#F2F7FC', roughness: 0.92 });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#394652', roughness: 0.45, metalness: 0.55 });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: '#FFE6A8',
    emissive: '#FFAA3B',
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });

  // Compact wooden porch deck & front cabin facade (local -Z is back wall, +Z faces yard/street)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.2, 2.8), woodMat);
  deck.position.set(0, 0.1, 0);
  deck.receiveShadow = true;
  group.add(deck);

  // Cozy cabin front wall & warm window
  const wall = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.8, 0.35), new THREE.MeshStandardMaterial({ color: '#C89F72', roughness: 0.84 }));
  wall.position.set(0, 1.5, -1.22);
  wall.castShadow = true;
  group.add(wall);

  // Gabled porch awning roof with thick snow cap
  const awning = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.22, 2.95), roofMat);
  awning.position.set(0, 2.92, -0.02);
  awning.rotation.x = 0.16;
  group.add(awning);

  const roofSnow = new THREE.Mesh(new THREE.BoxGeometry(5.96, 0.14, 2.85), snowMat);
  roofSnow.position.set(0, 3.06, -0.02);
  roofSnow.rotation.x = 0.16;
  group.add(roofSnow);

  // Timber porch posts
  for (const px of [-2.45, 2.45]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.65, 0.18), darkWoodMat);
    post.position.set(px, 1.48, 1.16);
    post.castShadow = true;
    group.add(post);
  }

  // Front wooden door + warm welcome mat
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.95, 0.12), darkWoodMat);
  door.position.set(0, 1.18, -1.0);
  group.add(door);

  const mat = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.04, 0.72), new THREE.MeshStandardMaterial({ color: '#A84232', roughness: 0.94 }));
  mat.position.set(0, 0.22, -0.42);
  group.add(mat);

  // Warm cabin windows on both sides of the door
  const winMat = new THREE.MeshStandardMaterial({
    color: '#FFE7B3',
    emissive: '#FFAE42',
    emissiveIntensity: 1.45,
    roughness: 0.25,
  });
  for (const wx of [-1.62, 1.62]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.72, 0.08), winMat);
    win.position.set(wx, 1.65, -1.02);
    group.add(win);
  }

  // Hanging porch lantern right above door
  const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.26), lanternMat);
  lantern.position.set(0, 2.48, 0.78);
  group.add(lantern);

  // Small welcoming sign beam
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.32, 0.08), darkWoodMat);
  signBoard.position.set(0, 2.74, 1.24);
  group.add(signBoard);

  // Helper ring generator for crisp interactive ground indicators
  const makeSpotRing = (color: string, rInner = 0.62, rOuter = 0.84) => {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(rInner, rOuter, 24),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.24;
    return m;
  };

  // 1. Morning Coffee Table (left porch corner)
  const coffeeX = -1.65;
  const coffeeZ = 0.45;
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 14), woodMat);
  tableTop.position.set(coffeeX, 0.78, coffeeZ);
  group.add(tableTop);
  const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.56, 10), darkWoodMat);
  tableLeg.position.set(coffeeX, 0.48, coffeeZ);
  group.add(tableLeg);
  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.095, 0.18, 12),
    new THREE.MeshStandardMaterial({ color: '#F5EFE4', roughness: 0.3 }),
  );
  mug.position.set(coffeeX, 0.91, coffeeZ);
  group.add(mug);
  const coffeeRing = makeSpotRing('#FFD452', 0.56, 0.76);
  coffeeRing.position.set(coffeeX, 0.24, coffeeZ);
  group.add(coffeeRing);

  // 2. Village Mailbox with animated red flag (front-right yard edge)
  const mailX = 2.42;
  const mailZ = 1.98;
  const mailPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.92, 0.14), darkWoodMat);
  mailPost.position.set(mailX, 0.46, mailZ);
  group.add(mailPost);
  const mailBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.28, 0.54),
    new THREE.MeshStandardMaterial({ color: '#3B5C7A', roughness: 0.42, metalness: 0.4 }),
  );
  mailBox.position.set(mailX, 0.98, mailZ);
  group.add(mailBox);
  const mailFlag = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.28, 0.12),
    new THREE.MeshStandardMaterial({ color: '#E0483E', roughness: 0.4 }),
  );
  mailFlag.position.set(mailX + 0.21, 1.12, mailZ + 0.08);
  group.add(mailFlag);
  const mailRing = makeSpotRing('#6CB4EE', 0.54, 0.74);
  mailRing.position.set(mailX, 0.09, mailZ);
  group.add(mailRing);

  // 3. Firewood Rack & Warm Hearth Brazier (right porch corner)
  const hearthX = 1.55;
  const hearthZ = 0.45;
  const brazier = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.44, 12), metalMat);
  brazier.position.set(hearthX, 0.42, hearthZ);
  group.add(brazier);
  const hearthGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 10, 8),
    new THREE.MeshStandardMaterial({
      color: '#FFB84D',
      emissive: '#FF6B1A',
      emissiveIntensity: 2.0,
      roughness: 0.3,
    }),
  );
  hearthGlow.scale.set(1.2, 0.55, 1.2);
  hearthGlow.position.set(hearthX, 0.66, hearthZ);
  group.add(hearthGlow);
  const hearthRing = makeSpotRing('#FF8A38', 0.56, 0.76);
  hearthRing.position.set(hearthX, 0.24, hearthZ);
  group.add(hearthRing);

  // 4. Door / Return Home Ring (center porch entrance)
  const doorRing = makeSpotRing('#FFD452', 0.78, 1.06);
  doorRing.position.set(0, 0.25, 0.25);
  doorRing.visible = false;
  group.add(doorRing);

  return {
    group,
    coffeeRing,
    mailRing,
    mailFlag,
    hearthRing,
    hearthGlow,
    doorRing,
    lanternMat,
  };
}

export interface CabinInteriorRig {
  group: THREE.Group;
  fireplaceGlow: THREE.Mesh;
  firePointLight: THREE.PointLight;
}

export function createCabinInteriorRig(): CabinInteriorRig {
  const group = new THREE.Group();

  const woodWallMat = new THREE.MeshStandardMaterial({
    color: '#654321',
    roughness: 0.85,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    color: '#4a2f13',
    roughness: 0.7,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#555555',
    roughness: 0.9,
  });
  const fabricMat = new THREE.MeshStandardMaterial({
    color: '#3B6E8C',
    roughness: 0.8,
  });

  const roomW = 6.0;
  const roomD = 6.0;
  const roomH = 3.2;

  // Floor
  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, 0, 0);
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  // Rug
  const rugMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 3.2),
    new THREE.MeshStandardMaterial({ color: '#8B2500', roughness: 0.9 })
  );
  rugMesh.rotation.x = -Math.PI / 2;
  rugMesh.position.set(0, 0.01, 0.2);
  group.add(rugMesh);

  // Back Wall
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomH), woodWallMat);
  backWall.position.set(0, roomH / 2, -roomD / 2);
  backWall.receiveShadow = true;
  group.add(backWall);

  // Left Wall
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(roomD, roomH), woodWallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-roomW / 2, roomH / 2, 0);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  // Right Wall
  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(roomD, roomH), woodWallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(roomW / 2, roomH / 2, 0);
  rightWall.receiveShadow = true;
  group.add(rightWall);

  // Ceiling
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), woodWallMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, roomH, 0);
  group.add(ceiling);

  // Fireplace
  const fpX = -1.5;
  const fpZ = -roomD / 2 + 0.5;
  const fpGroup = new THREE.Group();
  fpGroup.position.set(fpX, 0, fpZ);

  const mantle = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.6, 0.9), stoneMat);
  mantle.position.set(0, 0.8, 0);
  mantle.castShadow = true;
  fpGroup.add(mantle);

  const firebox = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.9, 0.6),
    new THREE.MeshStandardMaterial({ color: '#111111', roughness: 1.0 })
  );
  firebox.position.set(0, 0.5, 0.1);
  fpGroup.add(firebox);

  const log1 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.8, 8), woodWallMat);
  log1.rotation.z = Math.PI / 2;
  log1.position.set(0, 0.25, 0.1);
  fpGroup.add(log1);

  const fireplaceGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 12, 10),
    new THREE.MeshStandardMaterial({
      color: '#FF8800',
      emissive: '#FF4400',
      emissiveIntensity: 3.0,
      roughness: 0.2,
    })
  );
  fireplaceGlow.position.set(0, 0.45, 0.1);
  fpGroup.add(fireplaceGlow);

  const firePointLight = new THREE.PointLight('#FF7722', 2.4, 7.0);
  firePointLight.position.set(fpX, 0.8, fpZ + 0.6);
  group.add(firePointLight);

  group.add(fpGroup);

  // Armchair
  const chairGroup = new THREE.Group();
  chairGroup.position.set(-1.4, 0, 1.2);
  chairGroup.rotation.y = Math.PI / 5;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.9), fabricMat);
  seat.position.set(0, 0.25, 0);
  chairGroup.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.3), fabricMat);
  back.position.set(0, 0.8, -0.3);
  chairGroup.add(back);
  group.add(chairGroup);

  // Bookshelf
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.2, 1.6), woodWallMat);
  shelf.position.set(roomW / 2 - 0.4, 1.1, -1.0);
  group.add(shelf);

  // Coffee Table
  const table = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 0.8), woodWallMat);
  table.position.set(0.6, 0.25, 0.6);
  group.add(table);

  // Mug
  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.07, 0.18, 12),
    new THREE.MeshStandardMaterial({ color: '#F5F5DC', roughness: 0.4 })
  );
  mug.position.set(0.4, 0.59, 0.6);
  group.add(mug);

  // Ambient Warm Light for room
  const roomLight = new THREE.PointLight('#FFEEDD', 1.2, 8.0);
  roomLight.position.set(0, roomH - 0.5, 0);
  group.add(roomLight);

  return {
    group,
    fireplaceGlow,
    firePointLight,
  };
}



