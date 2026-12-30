import * as THREE from 'three';
import { BellSpot, TOWN_HALF_SIZE, TOWN_SIZE, TownMap } from './townLayout';

const GRID_RES = 144; // snow simulation cells per side (0.67m per cell across 96m)
const TEX_RES = 768; // crisp snow & wet asphalt overlay texture
const MESH_SEGS = 120; // displaced snow blanket vertices

export const CELL_AREA_SQM = (TOWN_SIZE / GRID_RES) * (TOWN_SIZE / GRID_RES);

export interface PlowSampleResult {
  clearedAmount: number;
  clearedCells: number;
  maxDepthHit: number;
  ridgeCreated: number;
}

/**
 * High-performance real-time deformable snow system:
 * 1) Crisp 1536x1536 procedural base town road/cobble/garage CanvasTexture
 * 2) 144x144 simulation grid tracking snowDepth & plowable roadMask
 * 3) Displaced 120x120 snow blanket mesh with dirty-rect vertex & alpha-map updates
 */
export class SnowSystem {
  public readonly group = new THREE.Group();
  public readonly groundMesh: THREE.Mesh;
  public readonly snowMesh: THREE.Mesh;

  private readonly roadMask = new Uint8Array(GRID_RES * GRID_RES);
  private readonly snowDepth = new Float32Array(GRID_RES * GRID_RES);
  private readonly initialDepth = new Float32Array(GRID_RES * GRID_RES);
  private readonly ridgeHeight = new Float32Array(GRID_RES * GRID_RES);
  private readonly clearedFlag = new Uint8Array(GRID_RES * GRID_RES);

  private totalRoadCells = 0;
  private clearedRoadCells = 0;

  private readonly snowGeo: THREE.PlaneGeometry;
  private readonly snowAlphaCanvas: HTMLCanvasElement;
  private readonly snowAlphaCtx: CanvasRenderingContext2D;
  private readonly snowAlphaImageData: ImageData;
  private readonly snowAlphaTex: THREE.CanvasTexture;
  private readonly snowSurfaceCanvas: HTMLCanvasElement;
  private readonly snowSurfaceTex: THREE.CanvasTexture;
  private readonly snowRoughnessCanvas: HTMLCanvasElement;
  private readonly snowRoughnessTex: THREE.CanvasTexture;
  private readonly groundCanvas: HTMLCanvasElement;
  private readonly groundTex: THREE.CanvasTexture;
  private currentMap: TownMap;

  private readonly snowPosAttr: THREE.BufferAttribute;
  private readonly snowColorAttr: THREE.BufferAttribute;

  private dirtyMinX = GRID_RES;
  private dirtyMaxX = -1;
  private dirtyMinZ = GRID_RES;
  private dirtyMaxZ = -1;
  private normalsDirty = false;
  private normalCooldown = 0;

  private readonly colorFresh = new THREE.Color('#F6FAFD');
  private readonly colorRidge = new THREE.Color('#FFFFFF');
  private readonly colorSlush = new THREE.Color('#8BA4BD');
  private readonly colorBank = new THREE.Color('#FFFFFF');
  private readonly tmpColor = new THREE.Color();
  private readonly minimapBgCanvas: HTMLCanvasElement;
  private readonly minimapBgCtx: CanvasRenderingContext2D;
  private readonly minimapBgImage: ImageData;
  private minimapBgDirty = true;

  constructor(maxAnisotropy: number, snowBumpTex: THREE.CanvasTexture, initialMap: TownMap) {
    this.currentMap = initialMap;

    // 1. Build crisp base ground/road texture (16 px/m across 96m)
    this.groundCanvas = document.createElement('canvas');
    this.groundCanvas.width = 1536;
    this.groundCanvas.height = 1536;
    this.drawGroundCanvas(initialMap);
    this.groundTex = new THREE.CanvasTexture(this.groundCanvas);
    this.groundTex.colorSpace = THREE.SRGBColorSpace;
    this.groundTex.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
    this.groundTex.needsUpdate = true;

    const groundGeo = new THREE.PlaneGeometry(TOWN_SIZE, TOWN_SIZE, 1, 1);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      map: this.groundTex,
      roughness: 0.72,
      metalness: 0.04,
    });
    this.groundMesh = new THREE.Mesh(groundGeo, groundMat);
    this.groundMesh.receiveShadow = true;
    this.groundMesh.position.y = 0;
    this.groundMesh.updateMatrix();
    this.groundMesh.matrixAutoUpdate = false;
    this.group.add(this.groundMesh);

    // 2. Build snow alpha CanvasTexture for razor-sharp plowed road edges
    this.snowAlphaCanvas = document.createElement('canvas');
    this.snowAlphaCanvas.width = TEX_RES;
    this.snowAlphaCanvas.height = TEX_RES;
    this.snowAlphaCtx = this.snowAlphaCanvas.getContext('2d')!;
    this.snowAlphaImageData = this.snowAlphaCtx.createImageData(TEX_RES, TEX_RES);
    const initAlphaData = this.snowAlphaImageData.data;
    for (let i = 3; i < initAlphaData.length; i += 4) {
      initAlphaData[i] = 255;
    }
    this.snowAlphaTex = new THREE.CanvasTexture(this.snowAlphaCanvas);
    this.snowAlphaTex.colorSpace = THREE.NoColorSpace;
    this.snowAlphaTex.anisotropy = Math.max(1, Math.min(4, maxAnisotropy));

    // 2b. Build high-contrast natural snow surface albedo & roughness maps (road vs. bank)
    this.snowSurfaceCanvas = document.createElement('canvas');
    this.snowSurfaceCanvas.width = 1024;
    this.snowSurfaceCanvas.height = 1024;
    this.snowRoughnessCanvas = document.createElement('canvas');
    this.snowRoughnessCanvas.width = 1024;
    this.snowRoughnessCanvas.height = 1024;
    this.drawSnowSurfaceCanvases(initialMap);

    this.snowSurfaceTex = new THREE.CanvasTexture(this.snowSurfaceCanvas);
    this.snowSurfaceTex.colorSpace = THREE.SRGBColorSpace;
    this.snowSurfaceTex.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
    this.snowSurfaceTex.needsUpdate = true;

    this.snowRoughnessTex = new THREE.CanvasTexture(this.snowRoughnessCanvas);
    this.snowRoughnessTex.colorSpace = THREE.NoColorSpace;
    this.snowRoughnessTex.anisotropy = Math.max(1, Math.min(4, maxAnisotropy));
    this.snowRoughnessTex.needsUpdate = true;

    // 3. Displaced 3D snow blanket mesh
    this.snowGeo = new THREE.PlaneGeometry(TOWN_SIZE, TOWN_SIZE, MESH_SEGS, MESH_SEGS);
    this.snowGeo.rotateX(-Math.PI / 2);
    const vertCount = this.snowGeo.attributes.position.count;
    const colors = new Float32Array(vertCount * 3);
    this.snowGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.snowPosAttr = this.snowGeo.attributes.position as THREE.BufferAttribute;
    this.snowColorAttr = this.snowGeo.attributes.color as THREE.BufferAttribute;

    const snowMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.snowSurfaceTex,
      roughnessMap: this.snowRoughnessTex,
      vertexColors: true,
      alphaMap: this.snowAlphaTex,
      transparent: true,
      alphaTest: 0.04,
      depthWrite: true,
      roughness: 1.0,
      metalness: 0.02,
      bumpMap: snowBumpTex,
      bumpScale: 0.032,
    });

    this.snowMesh = new THREE.Mesh(this.snowGeo, snowMat);
    this.snowMesh.receiveShadow = true;
    this.snowMesh.position.y = 0.03;
    this.snowMesh.updateMatrix();
    this.snowMesh.matrixAutoUpdate = false;
    this.group.add(this.snowMesh);

    // Offscreen 56x56 cached minimap snow/road layer (zero-GC ImageData blit)
    const miniRes = GRID_RES >> 1;
    this.minimapBgCanvas = document.createElement('canvas');
    this.minimapBgCanvas.width = miniRes;
    this.minimapBgCanvas.height = miniRes;
    this.minimapBgCtx = this.minimapBgCanvas.getContext('2d')!;
    this.minimapBgImage = this.minimapBgCtx.createImageData(miniRes, miniRes);

    // Build road mask once for initial map
    this.buildRoadMask(initialMap);
    this.resetStorm(0.76);
  }

  public applyMap(map: TownMap, baseDepth: number): void {
    this.currentMap = map;
    this.drawGroundCanvas(map);
    this.groundTex.needsUpdate = true;
    this.drawSnowSurfaceCanvases(map);
    this.snowSurfaceTex.needsUpdate = true;
    this.snowRoughnessTex.needsUpdate = true;
    this.buildRoadMask(map);
    this.resetStorm(baseDepth);
  }

  private drawGroundCanvas(map: TownMap): void {
    const size = 1536;
    const canvas = this.groundCanvas;
    const ctx = canvas.getContext('2d')!;

    const toPx = (world: number) => ((world + TOWN_HALF_SIZE) / TOWN_SIZE) * size;
    const scale = size / TOWN_SIZE;

    // Base winter meadow snow beneath non-road areas (matches level theme!)
    ctx.fillStyle = map.theme.meadowHex;
    ctx.fillRect(0, 0, size, size);

    // 1. Stone curbs beneath all roads and plazas
    ctx.fillStyle = '#9BA7B2';
    for (const r of map.roads) {
      ctx.fillRect(
        toPx(r.cx - r.w / 2 - 0.35),
        toPx(r.cz - r.d / 2 - 0.35),
        (r.w + 0.7) * scale,
        (r.d + 0.7) * scale,
      );
    }
    for (const p of map.plazas) {
      ctx.beginPath();
      ctx.arc(toPx(p.x), toPx(p.z), (p.outerR + 0.38) * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Wet dark alpine asphalt roads
    ctx.fillStyle = '#333F4C';
    for (const r of map.roads) {
      ctx.fillRect(
        toPx(r.cx - r.w / 2),
        toPx(r.cz - r.d / 2),
        r.w * scale,
        r.d * scale,
      );
    }

    // Subtle asphalt grit speckles (deterministic pseudo-random)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    let s = map.seed | 0;
    for (let i = 0; i < 5200; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) | 0;
      const rx = ((s >>> 0) / 4294967296) * size;
      s = (Math.imul(s, 1664525) + 1013904223) | 0;
      const ry = ((s >>> 0) / 4294967296) * size;
      ctx.fillRect(rx, ry, 2, 2);
    }

    // 3. Garage apron bay (warm concrete + painted yellow chevrons)
    const ga = map.garageApron;
    const gx = toPx(ga.cx - ga.w * 0.5);
    const gz = toPx(ga.cz - ga.d * 0.5);
    const gw = ga.w * scale;
    const gd = ga.d * scale;
    ctx.fillStyle = '#4A545E';
    ctx.fillRect(gx, gz, gw, gd);
    ctx.strokeStyle = '#E6A93B';
    ctx.lineWidth = 4;
    ctx.strokeRect(gx + 6, gz + 6, gw - 12, gd - 12);
    ctx.fillStyle = 'rgba(230, 169, 59, 0.52)';
    const stripes = Math.max(2, Math.floor(gd / 30));
    for (let i = 0; i < stripes; i++) {
      const yy = gz + 18 + i * ((gd - 36) / Math.max(1, stripes));
      ctx.fillRect(gx + 20, yy, gw - 40, 5);
    }
    ctx.fillStyle = '#F2C15A';
    ctx.font = 'bold 19px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GARAGE', toPx(ga.cx), toPx(ga.cz + ga.d * 0.14));

    // 4. Cobblestone plaza rings & snow center islands
    for (const p of map.plazas) {
      ctx.fillStyle = '#4D555E';
      ctx.beginPath();
      ctx.arc(toPx(p.x), toPx(p.z), p.outerR * scale, 0, Math.PI * 2);
      ctx.fill();

      for (let r = p.innerR + 0.6; r < p.outerR - 0.35; r += 0.95) {
        const count = Math.floor(r * 7.2);
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + (Math.round(r) % 2) * 0.12;
          const sx = toPx(p.x + Math.cos(a) * r);
          const sz = toPx(p.z + Math.sin(a) * r);
          const shade = 74 + ((i * 19 + Math.floor(r * 7)) % 22);
          ctx.fillStyle = `rgb(${shade}, ${shade + 5}, ${shade + 11})`;
          ctx.beginPath();
          ctx.arc(sx, sz, 5.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Inner stone border & snow cap
      ctx.fillStyle = '#8F9AA4';
      ctx.beginPath();
      ctx.arc(toPx(p.x), toPx(p.z), (p.innerR + 0.35) * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#DCE8F2';
      ctx.beginPath();
      ctx.arc(toPx(p.x), toPx(p.z), p.innerR * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Painted cozy amber center dashed lane lines along roads
    ctx.strokeStyle = 'rgba(232, 180, 74, 0.72)';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([14, 14]);
    for (const r of map.roads) {
      ctx.beginPath();
      if (r.dashedAxis === 'z') {
        ctx.moveTo(toPx(r.cx), toPx(r.cz - r.d * 0.48));
        ctx.lineTo(toPx(r.cx), toPx(r.cz + r.d * 0.48));
      } else {
        ctx.moveTo(toPx(r.cx - r.w * 0.48), toPx(r.cz));
        ctx.lineTo(toPx(r.cx + r.w * 0.48), toPx(r.cz));
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // 6. Cozy crosswalk stripes at main plaza entrances
    if (map.plazas.length > 0) {
      const p0 = map.plazas[0];
      ctx.fillStyle = 'rgba(235, 240, 246, 0.65)';
      const off = p0.outerR + 1.0;
      for (let i = -3; i <= 3; i++) {
        if (Math.abs(p0.x - off) < TOWN_HALF_SIZE - 6.5) {
          ctx.fillRect(toPx(p0.x - off), toPx(p0.z + i * 0.85 - 0.18), 12, 4);
        }
        if (Math.abs(p0.x + off) < TOWN_HALF_SIZE - 6.5) {
          ctx.fillRect(toPx(p0.x + off - 0.5), toPx(p0.z + i * 0.85 - 0.18), 12, 4);
        }
        if (Math.abs(p0.z - off) < TOWN_HALF_SIZE - 6.5) {
          ctx.fillRect(toPx(p0.x + i * 0.85 - 0.18), toPx(p0.z - off), 4, 12);
        }
        if (Math.abs(p0.z + off) < TOWN_HALF_SIZE - 6.5) {
          ctx.fillRect(toPx(p0.x + i * 0.85 - 0.18), toPx(p0.z + off - 0.5), 4, 12);
        }
      }
    }
  }

  /**
   * Paints crisp, natural snow-surface albedo and roughness textures differentiating
   * compacted plowable road snow (straights, curves, garage apron, plaza rings)
   * from bright fluffy untouched snowbanks—readable in morning, sunset, night, and aurora.
   */
  private drawSnowSurfaceCanvases(map: TownMap): void {
    const size = this.snowSurfaceCanvas.width;
    const ctx = this.snowSurfaceCtx();
    const rCtx = this.snowRoughnessCtx();

    const toPx = (world: number) => ((world + TOWN_HALF_SIZE) / TOWN_SIZE) * size;
    const scale = size / TOWN_SIZE;

    // Seeded deterministic PRNG for wind drifts & road grit
    let s = (map.seed ^ 0x5bd1e995) | 0;
    const rand = () => {
      s = (Math.imul(s, 1664525) + 1013904223) | 0;
      return (s >>> 0) / 4294967296;
    };

    // 1. Bright untouched powder snowbank base
    ctx.fillStyle = '#F3F8FD';
    ctx.fillRect(0, 0, size, size);

    // Matte powder roughness (~0.94 -> 240/255)
    rCtx.fillStyle = 'rgb(240, 240, 240)';
    rCtx.fillRect(0, 0, size, size);

    // Soft organic wind-blown drift ripples on untouched snowbanks
    for (let i = 0; i < 420; i++) {
      const rx = rand() * size;
      const ry = rand() * size;
      const rw = 26 + rand() * 78;
      const rh = 6 + rand() * 16;
      const ang = (rand() - 0.5) * 0.35 + 0.18;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(ang);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 255, 255, 0.42)' : 'rgba(216, 230, 244, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 0, rw, rh, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const ga = map.garageApron;

    // 2. Soft outer curb shadow halo beneath all roads, garage apron & plazas
    // Drawn BEFORE fills so intersections merge cleanly without internal seam lines.
    ctx.fillStyle = 'rgba(72, 98, 128, 0.16)';
    for (const r of map.roads) {
      ctx.fillRect(
        toPx(r.cx - r.w / 2 - 0.65),
        toPx(r.cz - r.d / 2 - 0.65),
        (r.w + 1.3) * scale,
        (r.d + 1.3) * scale,
      );
    }
    ctx.fillRect(
      toPx(ga.cx - ga.w * 0.5 - 0.65),
      toPx(ga.cz - ga.d * 0.5 - 0.65),
      (ga.w + 1.3) * scale,
      (ga.d + 1.3) * scale,
    );
    for (const p of map.plazas) {
      ctx.beginPath();
      ctx.arc(toPx(p.x), toPx(p.z), (p.outerR + 0.68) * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tight crisp recessed curb trough line right at the snowbank drop-off
    ctx.fillStyle = 'rgba(42, 64, 92, 0.34)';
    for (const r of map.roads) {
      ctx.fillRect(
        toPx(r.cx - r.w / 2 - 0.28),
        toPx(r.cz - r.d / 2 - 0.28),
        (r.w + 0.56) * scale,
        (r.d + 0.56) * scale,
      );
    }
    ctx.fillRect(
      toPx(ga.cx - ga.w * 0.5 - 0.28),
      toPx(ga.cz - ga.d * 0.5 - 0.28),
      (ga.w + 0.56) * scale,
      (ga.d + 0.56) * scale,
    );
    for (const p of map.plazas) {
      ctx.beginPath();
      ctx.arc(toPx(p.x), toPx(p.z), (p.outerR + 0.3) * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Compacted slate-blue road snow fill (clear ~22% luminance step below powder banks)
    ctx.fillStyle = '#B3C6D9';
    rCtx.fillStyle = 'rgb(166, 166, 166)'; // ~0.65 roughness (damp packed snow)
    for (const r of map.roads) {
      const rx = toPx(r.cx - r.w / 2);
      const rz = toPx(r.cz - r.d / 2);
      const rw = r.w * scale;
      const rd = r.d * scale;
      ctx.fillRect(rx, rz, rw, rd);
      rCtx.fillRect(rx, rz, rw, rd);
    }

    // Garage apron compacted snow (slightly deeper cool-slate tint + soft amber hint)
    const gx = toPx(ga.cx - ga.w * 0.5);
    const gz = toPx(ga.cz - ga.d * 0.5);
    const gw = ga.w * scale;
    const gd = ga.d * scale;
    ctx.fillStyle = '#A1B3C4';
    ctx.fillRect(gx, gz, gw, gd);
    rCtx.fillStyle = 'rgb(156, 156, 156)'; // ~0.61 roughness
    rCtx.fillRect(gx, gz, gw, gd);

    // Subtle buried amber apron border & stripes
    ctx.strokeStyle = 'rgba(226, 174, 68, 0.24)';
    ctx.lineWidth = 3;
    ctx.strokeRect(gx + 5, gz + 5, gw - 10, gd - 10);
    ctx.fillStyle = 'rgba(226, 174, 68, 0.14)';
    const stripes = Math.max(2, Math.floor(gd / 22));
    for (let i = 0; i < stripes; i++) {
      const yy = gz + 12 + i * ((gd - 24) / Math.max(1, stripes));
      ctx.fillRect(gx + 14, yy, gw - 28, 3.5);
    }

    // Plaza ring compacted snow fill (cool stone-slate tint)
    for (const p of map.plazas) {
      const px = toPx(p.x);
      const pz = toPx(p.z);
      ctx.fillStyle = '#ACBFCE';
      ctx.beginPath();
      ctx.arc(px, pz, p.outerR * scale, 0, Math.PI * 2);
      ctx.fill();

      rCtx.fillStyle = 'rgb(162, 162, 162)'; // ~0.635 roughness
      rCtx.beginPath();
      rCtx.arc(px, pz, p.outerR * scale, 0, Math.PI * 2);
      rCtx.fill();

      // Subtle cobblestone ring pattern peeking beneath compacted plaza snow
      for (let rad = p.innerR + 0.58; rad < p.outerR - 0.35; rad += 0.92) {
        const count = Math.floor(rad * 7.2);
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + (Math.round(rad) % 2) * 0.12;
          const sx = toPx(p.x + Math.cos(a) * rad);
          const sz = toPx(p.z + Math.sin(a) * rad);
          const isDark = (i + Math.round(rad)) % 2 === 0;
          ctx.fillStyle = isDark ? 'rgba(72, 94, 118, 0.18)' : 'rgba(220, 232, 244, 0.16)';
          ctx.beginPath();
          ctx.arc(sx, sz, 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Faint circular tire tracks around plaza ring
      const midR = (p.innerR + p.outerR) * 0.5;
      const trackSpan = Math.max(0.65, (p.outerR - p.innerR) * 0.18);
      for (const offset of [-trackSpan, trackSpan]) {
        const tr = (midR + offset) * scale;
        ctx.strokeStyle = 'rgba(88, 112, 138, 0.24)';
        ctx.lineWidth = 0.72 * scale;
        ctx.beginPath();
        ctx.arc(px, pz, tr, 0, Math.PI * 2);
        ctx.stroke();

        rCtx.strokeStyle = 'rgb(126, 126, 126)'; // ~0.49 roughness inside worn track
        rCtx.lineWidth = 0.68 * scale;
        rCtx.beginPath();
        rCtx.arc(px, pz, tr, 0, Math.PI * 2);
        rCtx.stroke();
      }
    }

    // 4. Subtle dual tire-track ruts & compacted grit along all road segments
    for (const r of map.roads) {
      const rx = toPx(r.cx - r.w / 2);
      const rz = toPx(r.cz - r.d / 2);
      const rw = r.w * scale;
      const rd = r.d * scale;

      ctx.save();
      ctx.beginPath();
      ctx.rect(rx, rz, rw, rd);
      ctx.clip();

      rCtx.save();
      rCtx.beginPath();
      rCtx.rect(rx, rz, rw, rd);
      rCtx.clip();

      // Subtle mottled compaction texture inside road
      const blotches = Math.max(18, Math.floor((r.w * r.d) * 0.22));
      for (let i = 0; i < blotches; i++) {
        const bx = rx + rand() * rw;
        const bz = rz + rand() * rd;
        const br = 8 + rand() * 20;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(92, 114, 138, 0.08)' : 'rgba(220, 232, 245, 0.08)';
        ctx.beginPath();
        ctx.ellipse(bx, bz, br, br * 0.6, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }

      // Fine dark road grit & salt flecks peeking through packed snow
      const specks = Math.max(30, Math.floor((r.w * r.d) * 1.1));
      ctx.fillStyle = 'rgba(54, 72, 92, 0.16)';
      for (let i = 0; i < specks; i++) {
        ctx.fillRect(rx + rand() * rw, rz + rand() * rd, 1.8, 1.8);
      }

      // Subtle brushed dual wheel ruts aligned with travel axis
      const halfWidth = (r.dashedAxis === 'z' ? r.w : r.d) * 0.5;
      const trackOffsets = halfWidth >= 3.2
        ? [-halfWidth * 0.56, -halfWidth * 0.28, halfWidth * 0.28, halfWidth * 0.56]
        : [-halfWidth * 0.36, halfWidth * 0.36];

      for (const off of trackOffsets) {
        if (r.dashedAxis === 'z') {
          const tx = toPx(r.cx + off);
          const pad = 0.35 * scale;
          ctx.fillStyle = 'rgba(84, 108, 136, 0.22)';
          ctx.fillRect(tx - 0.34 * scale, rz + pad, 0.68 * scale, rd - pad * 2);
          ctx.fillStyle = 'rgba(224, 236, 248, 0.14)';
          ctx.fillRect(tx + 0.34 * scale, rz + pad, 0.18 * scale, rd - pad * 2);

          rCtx.fillStyle = 'rgb(126, 126, 126)'; // slicker compressed tire rut (~0.49)
          rCtx.fillRect(tx - 0.32 * scale, rz + pad, 0.64 * scale, rd - pad * 2);
        } else {
          const tz = toPx(r.cz + off);
          const pad = 0.35 * scale;
          ctx.fillStyle = 'rgba(84, 108, 136, 0.22)';
          ctx.fillRect(rx + pad, tz - 0.34 * scale, rw - pad * 2, 0.68 * scale);
          ctx.fillStyle = 'rgba(224, 236, 248, 0.14)';
          ctx.fillRect(rx + pad, tz + 0.34 * scale, rw - pad * 2, 0.18 * scale);

          rCtx.fillStyle = 'rgb(126, 126, 126)';
          rCtx.fillRect(rx + pad, tz - 0.32 * scale, rw - pad * 2, 0.64 * scale);
        }
      }

      ctx.restore();
      rCtx.restore();
    }

    // 5. Soft ghosted amber center lane dashes peeking thinly through road snow
    ctx.strokeStyle = 'rgba(218, 168, 72, 0.26)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([10, 12]);
    for (const r of map.roads) {
      ctx.beginPath();
      if (r.dashedAxis === 'z') {
        ctx.moveTo(toPx(r.cx), toPx(r.cz - r.d * 0.46));
        ctx.lineTo(toPx(r.cx), toPx(r.cz + r.d * 0.46));
      } else {
        ctx.moveTo(toPx(r.cx - r.w * 0.46), toPx(r.cz));
        ctx.lineTo(toPx(r.cx + r.w * 0.46), toPx(r.cz));
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // 6. Faint crosswalk bar impressions at main plaza entrances
    if (map.plazas.length > 0) {
      const p0 = map.plazas[0];
      ctx.fillStyle = 'rgba(236, 242, 248, 0.28)';
      const off = p0.outerR + 1.0;
      for (let i = -3; i <= 3; i++) {
        if (Math.abs(p0.x - off) < TOWN_HALF_SIZE - 6.5) {
          ctx.fillRect(toPx(p0.x - off), toPx(p0.z + i * 0.85 - 0.18), 8, 2.8);
        }
        if (Math.abs(p0.x + off) < TOWN_HALF_SIZE - 6.5) {
          ctx.fillRect(toPx(p0.x + off - 0.5), toPx(p0.z + i * 0.85 - 0.18), 8, 2.8);
        }
        if (Math.abs(p0.z - off) < TOWN_HALF_SIZE - 6.5) {
          ctx.fillRect(toPx(p0.x + i * 0.85 - 0.18), toPx(p0.z - off), 2.8, 8);
        }
        if (Math.abs(p0.z + off) < TOWN_HALF_SIZE - 6.5) {
          ctx.fillRect(toPx(p0.x + i * 0.85 - 0.18), toPx(p0.z + off - 0.5), 2.8, 8);
        }
      }
    }

    // 7. Restore unplowable plaza center islands cleanly to bright powder snow + curb shadow ring
    for (const p of map.plazas) {
      const px = toPx(p.x);
      const pz = toPx(p.z);

      // Soft shadow where island bank meets the compacted plaza ring
      ctx.fillStyle = 'rgba(42, 64, 92, 0.34)';
      ctx.beginPath();
      ctx.arc(px, pz, (p.innerR + 0.34) * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#F3F8FD';
      ctx.beginPath();
      ctx.arc(px, pz, p.innerR * scale, 0, Math.PI * 2);
      ctx.fill();

      rCtx.fillStyle = 'rgb(240, 240, 240)'; // back to matte powder
      rCtx.beginPath();
      rCtx.arc(px, pz, p.innerR * scale, 0, Math.PI * 2);
      rCtx.fill();
    }
  }

  private snowSurfaceCtx(): CanvasRenderingContext2D {
    return this.snowSurfaceCanvas.getContext('2d')!;
  }

  private snowRoughnessCtx(): CanvasRenderingContext2D {
    return this.snowRoughnessCanvas.getContext('2d')!;
  }

  private buildRoadMask(map: TownMap): void {
    this.totalRoadCells = 0;
    for (let gz = 0; gz < GRID_RES; gz++) {
      const wz = ((gz + 0.5) / GRID_RES) * TOWN_SIZE - TOWN_HALF_SIZE;
      for (let gx = 0; gx < GRID_RES; gx++) {
        const wx = ((gx + 0.5) / GRID_RES) * TOWN_SIZE - TOWN_HALF_SIZE;
        const idx = gz * GRID_RES + gx;
        const surface = map.getRoadSurfaceAt(wx, wz);
        if (surface !== 'snow') {
          this.roadMask[idx] = 1;
          this.totalRoadCells++;
        } else {
          this.roadMask[idx] = 0;
        }
      }
    }
  }

  public resetStorm(baseDepth: number): void {
    this.clearedRoadCells = 0;
    for (let gz = 0; gz < GRID_RES; gz++) {
      const wz = ((gz + 0.5) / GRID_RES) * TOWN_SIZE - TOWN_HALF_SIZE;
      for (let gx = 0; gx < GRID_RES; gx++) {
        const wx = ((gx + 0.5) / GRID_RES) * TOWN_SIZE - TOWN_HALF_SIZE;
        const idx = gz * GRID_RES + gx;
        // Organic gentle snow wave variation
        const wave =
          Math.sin(wx * 0.24) * 0.08 +
          Math.cos(wz * 0.28 + wx * 0.14) * 0.07 +
          Math.sin(wx * 0.65 - wz * 0.55) * 0.04;

        if (this.roadMask[idx] === 1) {
          const d = Math.max(0.55, Math.min(1.0, baseDepth + wave));
          this.snowDepth[idx] = d;
          this.initialDepth[idx] = d;
          this.ridgeHeight[idx] = 0;
          this.clearedFlag[idx] = 0;
        } else {
          // Deeper cozy untouched snowbanks outside roads
          this.snowDepth[idx] = 1.0 + Math.max(0, wave) * 0.6;
          this.initialDepth[idx] = this.snowDepth[idx];
          this.ridgeHeight[idx] = 0;
          this.clearedFlag[idx] = 0;
        }
      }
    }

    // Small welcoming clear apron directly under spawn truck & garage pad so player sees dark asphalt immediately
    this.clearCircle(this.currentMap.truckSpawn.x, this.currentMap.truckSpawn.z, 2.35, 0, 0, false);
    this.clearCircle(this.currentMap.garagePad.x, this.currentMap.garagePad.z, 2.2, 0, 0, false);

    this.minimapBgDirty = true;
    this.markDirty(0, GRID_RES - 1, 0, GRID_RES - 1);
    this.flushUpdates(true);
  }

  public getClearedPct(): number {
    if (this.totalRoadCells <= 0) return 0;
    return Math.min(100, (this.clearedRoadCells / this.totalRoadCells) * 100);
  }

  public getDepthAt(wx: number, wz: number): number {
    const gx = Math.floor(((wx + TOWN_HALF_SIZE) / TOWN_SIZE) * GRID_RES);
    const gz = Math.floor(((wz + TOWN_HALF_SIZE) / TOWN_SIZE) * GRID_RES);
    if (gx < 0 || gx >= GRID_RES || gz < 0 || gz >= GRID_RES) return 0.6;
    const idx = gz * GRID_RES + gx;
    return this.roadMask[idx] === 1 ? this.snowDepth[idx] : 0.9;
  }

  /**
   * Clears snow along the plow blade circle/strip and pushes a crisp snowbank ridge sideways.
   */
  public clearCircle(
    wx: number,
    wz: number,
    radius: number,
    pushDirX = 0,
    pushDirZ = 0,
    allowRidge = true,
  ): PlowSampleResult {
    const cellSize = TOWN_SIZE / GRID_RES;
    const reach = radius + (allowRidge ? 1.1 : 0);
    const minGx = Math.max(0, Math.floor(((wx - reach + TOWN_HALF_SIZE) / TOWN_SIZE) * GRID_RES));
    const maxGx = Math.min(GRID_RES - 1, Math.floor(((wx + reach + TOWN_HALF_SIZE) / TOWN_SIZE) * GRID_RES));
    const minGz = Math.max(0, Math.floor(((wz - reach + TOWN_HALF_SIZE) / TOWN_SIZE) * GRID_RES));
    const maxGz = Math.min(GRID_RES - 1, Math.floor(((wz + reach + TOWN_HALF_SIZE) / TOWN_SIZE) * GRID_RES));

    const rSq = radius * radius;
    let clearedAmount = 0;
    let clearedCells = 0;
    let maxDepthHit = 0;
    let ridgeCreated = 0;
    let changed = false;

    for (let gz = minGz; gz <= maxGz; gz++) {
      const cz = (gz + 0.5) * cellSize - TOWN_HALF_SIZE;
      const dz = cz - wz;
      for (let gx = minGx; gx <= maxGx; gx++) {
        const cx = (gx + 0.5) * cellSize - TOWN_HALF_SIZE;
        const dx = cx - wx;
        const dSq = dx * dx + dz * dz;
        const idx = gz * GRID_RES + gx;

        if (dSq <= rSq) {
          if (this.roadMask[idx] === 1) {
            const cur = this.snowDepth[idx];
            if (cur > 0.015) {
              const distNorm = Math.sqrt(dSq) / Math.max(0.01, radius);
              const strength = distNorm < 0.78 ? 1.0 : (1.0 - distNorm) / 0.22;
              const removed = cur * Math.min(1, strength * 1.15);
              const next = Math.max(0, cur - removed);
              this.snowDepth[idx] = next;
              this.ridgeHeight[idx] = Math.max(0, this.ridgeHeight[idx] - removed * 0.8);
              clearedAmount += removed;
              if (cur > maxDepthHit) maxDepthHit = cur;
              changed = true;

              if (this.clearedFlag[idx] === 0 && next < 0.16) {
                this.clearedFlag[idx] = 1;
                this.clearedRoadCells++;
                clearedCells++;
                this.minimapBgDirty = true;
              }
            }
          }
        } else if (allowRidge && dSq <= (radius + 0.95) * (radius + 0.95)) {
          // Push subtle snow ridge along side of blade outside cleared swath
          if (this.roadMask[idx] === 1 && this.clearedFlag[idx] === 0) {
            const dot = dx * pushDirX + dz * pushDirZ;
            if (dot > 0.15) {
              const add = Math.min(0.045, clearedAmount * 0.0025);
              if (add > 0.002 && this.ridgeHeight[idx] < 0.45) {
                this.ridgeHeight[idx] += add;
                ridgeCreated += add;
                changed = true;
              }
            }
          }
        }
      }
    }

    if (changed) {
      this.markDirty(minGx, maxGx, minGz, maxGz);
    }

    return { clearedAmount, clearedCells, maxDepthHit, ridgeCreated };
  }

  /**
   * Adds a light localized snow-squall dusting on road cells without erasing hard-earned player progress harshly.
   */
  public addLightSnowfall(wx: number, wz: number, radius: number, amount: number): void {
    const cellSize = TOWN_SIZE / GRID_RES;
    const minGx = Math.max(0, Math.floor(((wx - radius + TOWN_HALF_SIZE) / TOWN_SIZE) * GRID_RES));
    const maxGx = Math.min(GRID_RES - 1, Math.floor(((wx + radius + TOWN_HALF_SIZE) / TOWN_SIZE) * GRID_RES));
    const minGz = Math.max(0, Math.floor(((wz - radius + TOWN_HALF_SIZE) / TOWN_SIZE) * GRID_RES));
    const maxGz = Math.min(GRID_RES - 1, Math.floor(((wz + radius + TOWN_HALF_SIZE) / TOWN_SIZE) * GRID_RES));
    const rSq = radius * radius;
    let changed = false;

    for (let gz = minGz; gz <= maxGz; gz++) {
      const cz = (gz + 0.5) * cellSize - TOWN_HALF_SIZE;
      const dz = cz - wz;
      for (let gx = minGx; gx <= maxGx; gx++) {
        const cx = (gx + 0.5) * cellSize - TOWN_HALF_SIZE;
        const dx = cx - wx;
        const dSq = dx * dx + dz * dz;
        if (dSq > rSq) continue;
        const idx = gz * GRID_RES + gx;
        if (this.roadMask[idx] !== 1) continue;
        const falloff = 1 - Math.sqrt(dSq) / Math.max(0.01, radius);
        const add = amount * falloff;
        if (add < 0.01) continue;
        const next = Math.min(0.68, this.snowDepth[idx] + add);
        if (next > this.snowDepth[idx] + 0.005) {
          this.snowDepth[idx] = next;
          changed = true;
          if (this.clearedFlag[idx] === 1 && next >= 0.28) {
            this.clearedFlag[idx] = 0;
            this.clearedRoadCells = Math.max(0, this.clearedRoadCells - 1);
            this.minimapBgDirty = true;
          }
        }
      }
    }

    if (changed) {
      this.markDirty(minGx, maxGx, minGz, maxGz);
    }
  }

  /**
   * Returns a direction vector toward the nearest uncleared road cell (for subtle edge hint when >65% cleared).
   */
  public findNearestUncleared(fromX: number, fromZ: number): { x: number; z: number } | null {
    const cellSize = TOWN_SIZE / GRID_RES;
    let bestDistSq = Infinity;
    let bestX = 0;
    let bestZ = 0;
    let found = false;

    // Step by 2 for ultra-fast scan
    for (let gz = 0; gz < GRID_RES; gz += 2) {
      const wz = (gz + 0.5) * cellSize - TOWN_HALF_SIZE;
      for (let gx = 0; gx < GRID_RES; gx += 2) {
        const idx = gz * GRID_RES + gx;
        if (this.roadMask[idx] === 1 && this.clearedFlag[idx] === 0) {
          const wx = (gx + 0.5) * cellSize - TOWN_HALF_SIZE;
          const dx = wx - fromX;
          const dz = wz - fromZ;
          const dSq = dx * dx + dz * dz;
          if (dSq > 16 && dSq < bestDistSq) {
            bestDistSq = dSq;
            bestX = wx;
            bestZ = wz;
            found = true;
          }
        }
      }
    }

    return found ? { x: bestX, z: bestZ } : null;
  }

  private markDirty(minX: number, maxX: number, minZ: number, maxZ: number): void {
    this.dirtyMinX = Math.min(this.dirtyMinX, Math.max(0, minX - 1));
    this.dirtyMaxX = Math.max(this.dirtyMaxX, Math.min(GRID_RES - 1, maxX + 1));
    this.dirtyMinZ = Math.min(this.dirtyMinZ, Math.max(0, minZ - 1));
    this.dirtyMaxZ = Math.max(this.dirtyMaxZ, Math.min(GRID_RES - 1, maxZ + 1));
    this.normalsDirty = true;
  }

  /**
   * Flushes only the modified bounding rect into the alphaMap CanvasTexture & vertex heights/colors.
   */
  public flushUpdates(forceAll = false, dt = 0.016, recomputeNormals = true): void {
    if (this.dirtyMaxX < this.dirtyMinX || this.dirtyMaxZ < this.dirtyMinZ) {
      if (this.normalsDirty) {
        if (!recomputeNormals) {
          this.normalsDirty = false;
          return;
        }
        this.normalCooldown -= dt;
        if (this.normalCooldown <= 0) {
          this.snowGeo.computeVertexNormals();
          this.normalsDirty = false;
          this.normalCooldown = 0.16;
        }
      }
      return;
    }

    const gMinX = forceAll ? 0 : this.dirtyMinX;
    const gMaxX = forceAll ? GRID_RES - 1 : this.dirtyMaxX;
    const gMinZ = forceAll ? 0 : this.dirtyMinZ;
    const gMaxZ = forceAll ? GRID_RES - 1 : this.dirtyMaxZ;

    // 1. Update alpha CanvasTexture in dirty rect using persistent ImageData (zero GC)
    const texMinX = Math.max(0, Math.floor((gMinX / GRID_RES) * TEX_RES) - 2);
    const texMaxX = Math.min(TEX_RES - 1, Math.ceil(((gMaxX + 1) / GRID_RES) * TEX_RES) + 2);
    const texMinY = Math.max(0, Math.floor((gMinZ / GRID_RES) * TEX_RES) - 2);
    const texMaxY = Math.min(TEX_RES - 1, Math.ceil(((gMaxZ + 1) / GRID_RES) * TEX_RES) + 2);
    const w = texMaxX - texMinX + 1;
    const h = texMaxY - texMinY + 1;

    if (w > 0 && h > 0) {
      const data = this.snowAlphaImageData.data;

      for (let py = 0; py < h; py++) {
        const ty = texMinY + py;
        const gzF = (ty / TEX_RES) * (GRID_RES - 1);
        const gz0 = Math.floor(gzF);
        const gz1 = Math.min(GRID_RES - 1, gz0 + 1);
        const fz = gzF - gz0;
        const rowOffset = ty * TEX_RES;

        for (let px = 0; px < w; px++) {
          const tx = texMinX + px;
          const gxF = (tx / TEX_RES) * (GRID_RES - 1);
          const gx0 = Math.floor(gxF);
          const gx1 = Math.min(GRID_RES - 1, gx0 + 1);
          const fx = gxF - gx0;

          const i00 = gz0 * GRID_RES + gx0;
          const i10 = gz0 * GRID_RES + gx1;
          const i01 = gz1 * GRID_RES + gx0;
          const i11 = gz1 * GRID_RES + gx1;

          const d0 = this.snowDepth[i00] * (1 - fx) + this.snowDepth[i10] * fx;
          const d1 = this.snowDepth[i01] * (1 - fx) + this.snowDepth[i11] * fx;
          const depth = d0 * (1 - fz) + d1 * fz;

          // Smooth crisp transition at plowed edge
          let alpha = 0;
          if (depth >= 0.24) alpha = 255;
          else if (depth > 0.05) {
            const t = (depth - 0.05) / 0.19;
            alpha = Math.round(t * t * (3 - 2 * t) * 255);
          }

          const o = (rowOffset + tx) * 4;
          data[o] = alpha;
          data[o + 1] = alpha;
          data[o + 2] = alpha;
        }
      }
      this.snowAlphaCtx.putImageData(this.snowAlphaImageData, 0, 0, texMinX, texMinY, w, h);
      this.snowAlphaTex.needsUpdate = true;
    }

    // 2. Update displaced 3D snow blanket vertices in dirty rect
    const vMinX = Math.max(0, Math.floor((gMinX / GRID_RES) * MESH_SEGS) - 1);
    const vMaxX = Math.min(MESH_SEGS, Math.ceil((gMaxX / GRID_RES) * MESH_SEGS) + 1);
    const vMinZ = Math.max(0, Math.floor((gMinZ / GRID_RES) * MESH_SEGS) - 1);
    const vMaxZ = Math.min(MESH_SEGS, Math.ceil((gMaxZ / GRID_RES) * MESH_SEGS) + 1);

    const stride = MESH_SEGS + 1;
    for (let vz = vMinZ; vz <= vMaxZ; vz++) {
      const gz = Math.min(GRID_RES - 1, Math.round((vz / MESH_SEGS) * (GRID_RES - 1)));
      for (let vx = vMinX; vx <= vMaxX; vx++) {
        const gx = Math.min(GRID_RES - 1, Math.round((vx / MESH_SEGS) * (GRID_RES - 1)));
        const idx = gz * GRID_RES + gx;
        const vIdx = vz * stride + vx;
        const depth = this.snowDepth[idx];
        const ridge = this.ridgeHeight[idx];
        const isRoad = this.roadMask[idx] === 1;

        const yHeight = isRoad
          ? Math.max(-0.02, depth * 0.21 + ridge * 0.34)
          : 0.3 + Math.min(0.25, (depth - 0.9) * 0.35);

        this.snowPosAttr.setY(vIdx, yHeight);

        if (!isRoad) {
          this.tmpColor.copy(this.colorBank);
        } else if (ridge > 0.08) {
          this.tmpColor.copy(this.colorFresh).lerp(this.colorRidge, Math.min(1, ridge * 2.5));
        } else if (depth < 0.38) {
          this.tmpColor.copy(this.colorSlush).lerp(this.colorFresh, Math.max(0, (depth - 0.06) / 0.32));
        } else {
          this.tmpColor.copy(this.colorFresh);
        }
        this.snowColorAttr.setXYZ(vIdx, this.tmpColor.r, this.tmpColor.g, this.tmpColor.b);
      }
    }

    this.snowPosAttr.needsUpdate = true;
    this.snowColorAttr.needsUpdate = true;

    if (forceAll) {
      this.snowGeo.computeVertexNormals();
      this.normalsDirty = false;
    } else if (recomputeNormals) {
      this.normalsDirty = true;
      this.normalCooldown = 0.16;
    } else {
      this.normalsDirty = false;
    }

    this.dirtyMinX = GRID_RES;
    this.dirtyMaxX = -1;
    this.dirtyMinZ = GRID_RES;
    this.dirtyMaxZ = -1;
  }

  /**
   * Draws a crisp real-time radar minimap straight from the snow simulation grid.
   */
  public drawMinimap(
    ctx: CanvasRenderingContext2D,
    size: number,
    truckX: number,
    truckZ: number,
    heading: number,
    bells: (BellSpot & { collected: boolean })[],
    cars?: { x: number; z: number }[],
    rescues?: { x: number; z: number; completed: boolean }[],
    towTarget?: { x: number; z: number; active: boolean; hitched: boolean } | null,
    deliveryTarget?: { x: number; z: number; carrying: boolean } | null,
    obstacles?: { x: number; z: number; cleared: boolean; kind: 'fallen_tree' | 'stalled_car' }[],
  ): void {
    ctx.clearRect(0, 0, size, size);

    if (this.minimapBgDirty) {
      this.minimapBgDirty = false;
      const miniRes = this.minimapBgCanvas.width;
      const img = this.minimapBgImage.data;
      let p = 0;
      for (let gz = 0; gz < GRID_RES; gz += 2) {
        const rowBase = gz * GRID_RES;
        for (let gx = 0; gx < GRID_RES; gx += 2) {
          const idx = rowBase + gx;
          if (this.roadMask[idx] === 1) {
            if (this.clearedFlag[idx] === 1) {
              // #394B5E
              img[p] = 0x39;
              img[p + 1] = 0x4b;
              img[p + 2] = 0x5e;
            } else {
              // #DCEAF6
              img[p] = 0xdc;
              img[p + 1] = 0xea;
              img[p + 2] = 0xf6;
            }
          } else {
            // #192432
            img[p] = 0x19;
            img[p + 1] = 0x24;
            img[p + 2] = 0x32;
          }
          img[p + 3] = 255;
          p += 4;
        }
      }
      this.minimapBgCtx.putImageData(this.minimapBgImage, 0, 0, 0, 0, miniRes, miniRes);
    }

    const prevSmooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.minimapBgCanvas, 0, 0, size, size);
    ctx.imageSmoothingEnabled = prevSmooth;

    const toPx = (w: number) => ((w + TOWN_HALF_SIZE) / TOWN_SIZE) * size;

    // Garage pad marker
    const gp = this.currentMap.garagePad;
    ctx.fillStyle = '#E6A93B';
    ctx.fillRect(toPx(gp.x) - 3, toPx(gp.z) - 3, 6, 6);

    // Remaining golden bells
    ctx.fillStyle = '#FFD452';
    for (let i = 0; i < bells.length; i++) {
      const b = bells[i];
      if (b.collected) continue;
      ctx.beginPath();
      ctx.arc(toPx(b.x), toPx(b.z), 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Active driveway rescues (cyan diamonds)
    if (rescues) {
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#0E1822';
      ctx.lineWidth = 0.8;
      for (let i = 0; i < rescues.length; i++) {
        const r = rescues[i];
        if (r.completed) continue;
        const rx = toPx(r.x);
        const rz = toPx(r.z);
        ctx.beginPath();
        ctx.moveTo(rx, rz - 4);
        ctx.lineTo(rx + 4, rz);
        ctx.lineTo(rx, rz + 4);
        ctx.lineTo(rx - 4, rz);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Road obstacles (fallen trees & stalled cars — amber/orange hazard triangles)
    if (obstacles) {
      ctx.strokeStyle = '#111820';
      ctx.lineWidth = 0.8;
      for (let i = 0; i < obstacles.length; i++) {
        const ob = obstacles[i];
        if (ob.cleared) continue;
        const ox = toPx(ob.x);
        const oz = toPx(ob.z);
        ctx.fillStyle = ob.kind === 'fallen_tree' ? '#F97316' : '#FACC15';
        ctx.beginPath();
        ctx.moveTo(ox, oz - 3.6);
        ctx.lineTo(ox + 3.4, oz + 2.8);
        ctx.lineTo(ox - 3.4, oz + 2.8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Moving AI traffic dots
    if (cars) {
      ctx.fillStyle = '#F8FAFC';
      for (let i = 0; i < cars.length; i++) {
        const c = cars[i];
        ctx.beginPath();
        ctx.arc(toPx(c.x), toPx(c.z), 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Active towing job marker (orange ring + dot)
    if (towTarget && towTarget.active) {
      const tx = toPx(towTarget.hitched ? gp.x : towTarget.x);
      const tz = toPx(towTarget.hitched ? gp.z : towTarget.z);
      ctx.strokeStyle = '#FF8A38';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(tx, tz, 4.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#FF8A38';
      ctx.beginPath();
      ctx.arc(tx, tz, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Active delivery job marker (gold/green square)
    if (deliveryTarget) {
      const dx = toPx(deliveryTarget.x);
      const dz = toPx(deliveryTarget.z);
      ctx.fillStyle = deliveryTarget.carrying ? '#4EA876' : '#FFD452';
      ctx.strokeStyle = '#0E1822';
      ctx.lineWidth = 1;
      ctx.fillRect(dx - 3.2, dz - 3.2, 6.4, 6.4);
      ctx.strokeRect(dx - 3.2, dz - 3.2, 6.4, 6.4);
    }

    // Truck directional arrow
    ctx.save();
    ctx.translate(toPx(truckX), toPx(truckZ));
    // heading = 0 faces +Z (down on minimap), Math.PI/2 faces +X (right)
    ctx.rotate(-heading + Math.PI);
    ctx.fillStyle = '#FF6F2C';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(3.8, 4);
    ctx.lineTo(0, 2);
    ctx.lineTo(-3.8, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  public dispose(): void {
    this.groundMesh.geometry.dispose();
    (this.groundMesh.material as THREE.Material).dispose();
    this.snowGeo.dispose();
    (this.snowMesh.material as THREE.Material).dispose();
    this.snowAlphaTex.dispose();
    this.snowSurfaceTex.dispose();
    this.snowRoughnessTex.dispose();
    this.groundTex.dispose();
  }
}
