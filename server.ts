import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { WebSocket, WebSocketServer } from 'ws';

interface PlayerAppearancePayload {
  name: string;
  jacketColor: string;
  hatStyle: 'beanie' | 'ushanka' | 'helmet' | 'festive';
  hatColor: string;
  scarfColor: string;
  skinColor: string;
}

interface RoomPlayerState {
  id: string;
  name: string;
  appearance: PlayerAppearancePayload;
  x: number;
  z: number;
  heading: number;
  speed: number;
  onFoot: boolean;
  vehicleId: string;
  paintId: string;
  shovelSwing: number;
  walkPhase: number;
  lastSeen: number;
}

interface SnowClearDelta {
  x: number;
  z: number;
  r: number;
  dx: number;
  dz: number;
  s: boolean;
}

interface CoopRoom {
  code: string;
  hostId: string;
  started: boolean;
  playMode: string;
  mapPreset: string;
  difficulty: string;
  stormLevel: number;
  players: Map<string, { ws: WebSocket; state: RoomPlayerState }>;
  snowLog: SnowClearDelta[];
  createdAt: number;
}

const MAX_ROOM_PLAYERS = 4;
const MAX_SNOW_LOG = 8000;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const rooms = new Map<string, CoopRoom>();
const socketMeta = new WeakMap<WebSocket, { playerId: string; roomCode: string | null }>();

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 40; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return `SN${Date.now().toString(36).slice(-4).toUpperCase()}`;
}

function generatePlayerId(): string {
  return `p_${Math.random().toString(36).slice(2, 10)}`;
}

function sanitizeHex(val: unknown, fallback: string): string {
  return typeof val === 'string' && /^#[0-9A-Fa-f]{6}$/.test(val) ? val : fallback;
}

function sanitizeAppearance(raw: unknown, fallbackName = 'Player'): PlayerAppearancePayload {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const hatRaw = obj.hatStyle;
  const hatStyle =
    hatRaw === 'ushanka' || hatRaw === 'helmet' || hatRaw === 'festive' ? hatRaw : 'beanie';
  const nameRaw = typeof obj.name === 'string' ? obj.name.trim().slice(0, 18) : '';
  return {
    name: nameRaw || fallbackName,
    jacketColor: sanitizeHex(obj.jacketColor, '#E07A22'),
    hatStyle,
    hatColor: sanitizeHex(obj.hatColor, '#FFD452'),
    scarfColor: sanitizeHex(obj.scarfColor, '#F5EFE4'),
    skinColor: sanitizeHex(obj.skinColor, '#F2CCB0'),
  };
}

function sendJson(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function serializeRoom(room: CoopRoom) {
  return {
    code: room.code,
    hostId: room.hostId,
    started: room.started,
    maxPlayers: MAX_ROOM_PLAYERS,
    playMode: room.playMode,
    mapPreset: room.mapPreset,
    difficulty: room.difficulty,
    stormLevel: room.stormLevel,
    players: Array.from(room.players.values()).map((entry) => entry.state),
  };
}

function broadcastRoom(room: CoopRoom, payload: unknown, excludeId?: string): void {
  const msg = JSON.stringify(payload);
  for (const [id, entry] of room.players) {
    if (excludeId && id === excludeId) continue;
    if (entry.ws.readyState === WebSocket.OPEN) {
      entry.ws.send(msg);
    }
  }
}

function removePlayerFromRoom(ws: WebSocket): void {
  const meta = socketMeta.get(ws);
  if (!meta || !meta.roomCode) return;
  const room = rooms.get(meta.roomCode);
  meta.roomCode = null;
  if (!room) return;

  room.players.delete(meta.playerId);
  if (room.players.size === 0) {
    rooms.delete(room.code);
    return;
  }

  if (room.hostId === meta.playerId) {
    const nextHost = room.players.keys().next().value;
    if (nextHost) {
      room.hostId = nextHost;
    }
  }

  broadcastRoom(room, {
    type: 'room:player_left',
    playerId: meta.playerId,
    room: serializeRoom(room),
  });
}

async function startServer(): Promise<void> {
  const app = express();
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', (req, socket, head) => {
    try {
      const pathname = new URL(req.url || '/', 'http://localhost').pathname;
      if (pathname === '/ws') {
        wss.handleUpgrade(req, socket, head, (ws) => {
          wss.emit('connection', ws, req);
        });
      }
    } catch {
      socket.destroy();
    }
  });

  wss.on('connection', (ws) => {
    const playerId = generatePlayerId();
    socketMeta.set(ws, { playerId, roomCode: null });
    sendJson(ws, { type: 'welcome', playerId });

    ws.on('message', (rawData) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(rawData));
      } catch {
        return;
      }

      const meta = socketMeta.get(ws);
      if (!meta) return;
      const type = msg.type;

      if (type === 'ping') {
        sendJson(ws, { type: 'pong', ts: Date.now() });
        return;
      }

      if (type === 'room:create') {
        removePlayerFromRoom(ws);
        const code = generateRoomCode();
        const appearance = sanitizeAppearance(msg.appearance, 'Host');
        const playerName =
          typeof msg.playerName === 'string' && msg.playerName.trim()
            ? msg.playerName.trim().slice(0, 18)
            : appearance.name;
        appearance.name = playerName;

        const playMode = msg.playMode === 'zen' ? 'zen' : 'shift';
        const mapPreset = typeof msg.mapPreset === 'string' ? msg.mapPreset : 'auto';
        const difficulty =
          msg.difficulty === 'easy' || msg.difficulty === 'hard' ? msg.difficulty : 'normal';
        const stormLevel = Math.max(1, Math.min(99, Number(msg.stormLevel) || 1));

        const room: CoopRoom = {
          code,
          hostId: meta.playerId,
          started: false,
          playMode,
          mapPreset,
          difficulty,
          stormLevel,
          players: new Map(),
          snowLog: [],
          createdAt: Date.now(),
        };

        const state: RoomPlayerState = {
          id: meta.playerId,
          name: playerName,
          appearance,
          x: -14,
          z: 0,
          heading: Math.PI / 2,
          speed: 0,
          onFoot: false,
          vehicleId: typeof msg.vehicleId === 'string' ? msg.vehicleId : 'utility',
          paintId: typeof msg.paintId === 'string' ? msg.paintId : 'amber',
          shovelSwing: 0,
          walkPhase: 0,
          lastSeen: Date.now(),
        };

        room.players.set(meta.playerId, { ws, state });
        rooms.set(code, room);
        meta.roomCode = code;

        sendJson(ws, {
          type: 'room:joined',
          playerId: meta.playerId,
          room: serializeRoom(room),
          snowLog: [],
        });
        return;
      }

      if (type === 'room:join') {
        const code = typeof msg.code === 'string' ? msg.code.trim().toUpperCase() : '';
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'room:error', code: 'NOT_FOUND', message: 'Room not found' });
          return;
        }
        if (room.players.size >= MAX_ROOM_PLAYERS && !room.players.has(meta.playerId)) {
          sendJson(ws, { type: 'room:error', code: 'ROOM_FULL', message: 'Room is full (max 4)' });
          return;
        }

        if (meta.roomCode && meta.roomCode !== code) {
          removePlayerFromRoom(ws);
        }

        const appearance = sanitizeAppearance(msg.appearance, `P${room.players.size + 1}`);
        const playerName =
          typeof msg.playerName === 'string' && msg.playerName.trim()
            ? msg.playerName.trim().slice(0, 18)
            : appearance.name;
        appearance.name = playerName;

        const spawnOffset = (room.players.size % 4) * 3.2 - 3.2;
        const state: RoomPlayerState = {
          id: meta.playerId,
          name: playerName,
          appearance,
          x: -14 + spawnOffset,
          z: spawnOffset * 0.5,
          heading: Math.PI / 2,
          speed: 0,
          onFoot: false,
          vehicleId: typeof msg.vehicleId === 'string' ? msg.vehicleId : 'utility',
          paintId: typeof msg.paintId === 'string' ? msg.paintId : 'amber',
          shovelSwing: 0,
          walkPhase: 0,
          lastSeen: Date.now(),
        };

        room.players.set(meta.playerId, { ws, state });
        meta.roomCode = code;

        sendJson(ws, {
          type: 'room:joined',
          playerId: meta.playerId,
          room: serializeRoom(room),
          snowLog: room.snowLog,
        });

        broadcastRoom(
          room,
          {
            type: 'room:state',
            room: serializeRoom(room),
          },
          meta.playerId,
        );
        return;
      }

      if (type === 'room:leave') {
        removePlayerFromRoom(ws);
        sendJson(ws, { type: 'room:left' });
        return;
      }

      const room = meta.roomCode ? rooms.get(meta.roomCode) : undefined;
      if (!room) return;
      const entry = room.players.get(meta.playerId);
      if (!entry) return;

      if (type === 'room:start') {
        if (room.hostId !== meta.playerId) return;
        if (typeof msg.mapPreset === 'string') room.mapPreset = msg.mapPreset;
        if (msg.playMode === 'zen' || msg.playMode === 'shift') room.playMode = msg.playMode;
        if (msg.difficulty === 'easy' || msg.difficulty === 'normal' || msg.difficulty === 'hard') {
          room.difficulty = msg.difficulty;
        }
        if (typeof msg.stormLevel === 'number' && Number.isFinite(msg.stormLevel)) {
          room.stormLevel = Math.max(1, Math.min(99, Math.round(msg.stormLevel)));
        }
        room.started = true;
        broadcastRoom(room, {
          type: 'room:started',
          room: serializeRoom(room),
        });
        return;
      }

      if (type === 'room:update_profile') {
        const appearance = sanitizeAppearance(msg.appearance, entry.state.name);
        const playerName =
          typeof msg.playerName === 'string' && msg.playerName.trim()
            ? msg.playerName.trim().slice(0, 18)
            : appearance.name;
        appearance.name = playerName;
        entry.state.name = playerName;
        entry.state.appearance = appearance;
        if (typeof msg.vehicleId === 'string') entry.state.vehicleId = msg.vehicleId;
        if (typeof msg.paintId === 'string') entry.state.paintId = msg.paintId;
        broadcastRoom(room, {
          type: 'room:state',
          room: serializeRoom(room),
        });
        return;
      }

      if (type === 'player:state') {
        entry.state.x = Number(msg.x) || 0;
        entry.state.z = Number(msg.z) || 0;
        entry.state.heading = Number(msg.heading) || 0;
        entry.state.speed = Number(msg.speed) || 0;
        entry.state.onFoot = Boolean(msg.onFoot);
        if (typeof msg.vehicleId === 'string') entry.state.vehicleId = msg.vehicleId;
        if (typeof msg.paintId === 'string') entry.state.paintId = msg.paintId;
        entry.state.shovelSwing = Number(msg.shovelSwing) || 0;
        entry.state.walkPhase = Number(msg.walkPhase) || 0;
        entry.state.lastSeen = Date.now();

        broadcastRoom(
          room,
          {
            type: 'player:moved',
            player: entry.state,
          },
          meta.playerId,
        );
        return;
      }

      if (type === 'snow:clear') {
        const x = Number(msg.x);
        const z = Number(msg.z);
        const r = Number(msg.r);
        if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(r) || r <= 0 || r > 8) {
          return;
        }
        const delta: SnowClearDelta = {
          x: Math.round(x * 100) / 100,
          z: Math.round(z * 100) / 100,
          r: Math.round(r * 100) / 100,
          dx: Math.round((Number(msg.dx) || 0) * 100) / 100,
          dz: Math.round((Number(msg.dz) || 0) * 100) / 100,
          s: Boolean(msg.s),
        };
        if (room.snowLog.length >= MAX_SNOW_LOG) {
          room.snowLog.shift();
        }
        room.snowLog.push(delta);
        broadcastRoom(
          room,
          {
            type: 'snow:cleared',
            fromId: meta.playerId,
            delta,
          },
          meta.playerId,
        );
        return;
      }

      if (type === 'snow:reset') {
        if (room.hostId !== meta.playerId) return;
        room.snowLog = [];
        if (typeof msg.stormLevel === 'number' && Number.isFinite(msg.stormLevel)) {
          room.stormLevel = Math.max(1, Math.min(99, Math.round(msg.stormLevel)));
        }
        if (typeof msg.mapPreset === 'string') {
          room.mapPreset = msg.mapPreset;
        }
        broadcastRoom(room, {
          type: 'snow:reset',
          room: serializeRoom(room),
        });
      }
    });

    ws.on('close', () => {
      removePlayerFromRoom(ws);
    });
    ws.on('error', () => {
      removePlayerFromRoom(ws);
    });
  });

  if (!isProd) {
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: !disableHmr,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found');
      }
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`[Pinecrest Server] Listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
