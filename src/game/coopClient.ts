import type { PlayerAppearance } from './types';

export interface CoopRemotePlayer {
  id: string;
  name: string;
  appearance: PlayerAppearance;
  x: number;
  z: number;
  heading: number;
  speed: number;
  onFoot: boolean;
  vehicleId: string;
  paintId: string;
  shovelSwing: number;
  walkPhase: number;
}

export interface CoopRoomInfo {
  code: string;
  hostId: string;
  started: boolean;
  maxPlayers: number;
  playMode: string;
  mapPreset: string;
  difficulty: string;
  stormLevel: number;
  players: CoopRemotePlayer[];
}

export interface CoopSnowDelta {
  x: number;
  z: number;
  r: number;
  dx: number;
  dz: number;
  s: boolean;
}

export interface CoopClientCallbacks {
  onStatusChange?: (connected: boolean, playerId: string | null) => void;
  onRoomUpdate?: (room: CoopRoomInfo | null) => void;
  onGameStarted?: (room: CoopRoomInfo) => void;
  onRemotePlayerMoved?: (player: CoopRemotePlayer) => void;
  onRemotePlayerLeft?: (playerId: string, room: CoopRoomInfo) => void;
  onRemoteSnowClear?: (delta: CoopSnowDelta, fromId: string) => void;
  onSnowLogReplay?: (log: CoopSnowDelta[]) => void;
  onRemoteSnowReset?: (room: CoopRoomInfo) => void;
  onError?: (code: string, message: string) => void;
}

export class CoopClient {
  private ws: WebSocket | null = null;
  private connectPromise: Promise<void> | null = null;
  private pingTimer: number | null = null;
  private lastStateSentAt = 0;

  public playerId: string | null = null;
  public room: CoopRoomInfo | null = null;
  public connected = false;

  private callbacks: CoopClientCallbacks;

  constructor(callbacks: CoopClientCallbacks) {
    this.callbacks = callbacks;
  }

  public setCallbacks(callbacks: CoopClientCallbacks): void {
    this.callbacks = callbacks;
  }

  private getWsUrl(): string {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/ws`;
  }

  public ensureConnected(): Promise<void> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve();
    }
    if (this.connectPromise) {
      return this.connectPromise;
    }

    this.connectPromise = new Promise<void>((resolve, reject) => {
      const ws = new WebSocket(this.getWsUrl());
      this.ws = ws;
      let settled = false;

      const failTimer = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          this.connectPromise = null;
          try {
            ws.close();
          } catch {
            // ignore
          }
          reject(new Error('WebSocket connection timeout'));
        }
      }, 8000);

      ws.onopen = () => {
        window.clearTimeout(failTimer);
        this.connected = true;
        this.startPing();
        this.callbacks.onStatusChange?.(true, this.playerId);
        if (!settled) {
          settled = true;
          this.connectPromise = null;
          resolve();
        }
      };

      ws.onmessage = (event) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(event.data));
        } catch {
          return;
        }
        this.handleMessage(msg);
      };

      ws.onclose = () => {
        window.clearTimeout(failTimer);
        this.stopPing();
        this.connected = false;
        this.ws = null;
        this.connectPromise = null;
        const wasInRoom = this.room !== null;
        this.room = null;
        this.callbacks.onStatusChange?.(false, null);
        if (wasInRoom) {
          this.callbacks.onRoomUpdate?.(null);
        }
        if (!settled) {
          settled = true;
          reject(new Error('WebSocket closed'));
        }
      };

      ws.onerror = () => {
        if (!settled) {
          window.clearTimeout(failTimer);
          settled = true;
          this.connectPromise = null;
          reject(new Error('WebSocket connection failed'));
        }
      };
    });

    return this.connectPromise;
  }

  private startPing(): void {
    this.stopPing();
    this.pingTimer = window.setInterval(() => {
      this.send({ type: 'ping' });
    }, 20000);
  }

  private stopPing(): void {
    if (this.pingTimer !== null) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private send(payload: unknown): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  private handleMessage(msg: Record<string, unknown>): void {
    const type = msg.type;
    if (type === 'welcome') {
      this.playerId = typeof msg.playerId === 'string' ? msg.playerId : null;
      this.callbacks.onStatusChange?.(true, this.playerId);
      return;
    }
    if (type === 'room:joined') {
      if (typeof msg.playerId === 'string') {
        this.playerId = msg.playerId;
      }
      this.room = msg.room as CoopRoomInfo;
      this.callbacks.onStatusChange?.(true, this.playerId);
      this.callbacks.onRoomUpdate?.(this.room);
      if (Array.isArray(msg.snowLog) && msg.snowLog.length > 0) {
        this.callbacks.onSnowLogReplay?.(msg.snowLog as CoopSnowDelta[]);
      }
      if (this.room?.started) {
        this.callbacks.onGameStarted?.(this.room);
      }
      return;
    }
    if (type === 'room:state') {
      this.room = msg.room as CoopRoomInfo;
      this.callbacks.onRoomUpdate?.(this.room);
      return;
    }
    if (type === 'room:started') {
      this.room = msg.room as CoopRoomInfo;
      this.callbacks.onRoomUpdate?.(this.room);
      if (this.room) {
        this.callbacks.onGameStarted?.(this.room);
      }
      return;
    }
    if (type === 'room:player_left') {
      const leftId = typeof msg.playerId === 'string' ? msg.playerId : '';
      this.room = msg.room as CoopRoomInfo;
      this.callbacks.onRoomUpdate?.(this.room);
      if (leftId && this.room) {
        this.callbacks.onRemotePlayerLeft?.(leftId, this.room);
      }
      return;
    }
    if (type === 'room:left') {
      this.room = null;
      this.callbacks.onRoomUpdate?.(null);
      return;
    }
    if (type === 'room:error') {
      const code = typeof msg.code === 'string' ? msg.code : 'ERROR';
      const message = typeof msg.message === 'string' ? msg.message : 'Room error';
      this.callbacks.onError?.(code, message);
      return;
    }
    if (type === 'player:moved') {
      const player = msg.player as CoopRemotePlayer | undefined;
      if (player) {
        if (this.room) {
          const idx = this.room.players.findIndex((p) => p.id === player.id);
          if (idx >= 0) {
            this.room.players[idx] = player;
          } else {
            this.room.players.push(player);
          }
        }
        this.callbacks.onRemotePlayerMoved?.(player);
      }
      return;
    }
    if (type === 'snow:cleared') {
      const delta = msg.delta as CoopSnowDelta | undefined;
      const fromId = typeof msg.fromId === 'string' ? msg.fromId : '';
      if (delta) {
        this.callbacks.onRemoteSnowClear?.(delta, fromId);
      }
      return;
    }
    if (type === 'snow:reset') {
      this.room = msg.room as CoopRoomInfo;
      this.callbacks.onRoomUpdate?.(this.room);
      if (this.room) {
        this.callbacks.onRemoteSnowReset?.(this.room);
      }
    }
  }

  public async createRoom(params: {
    playerName: string;
    appearance: PlayerAppearance;
    playMode: string;
    mapPreset: string;
    difficulty: string;
    stormLevel: number;
    vehicleId: string;
    paintId: string;
  }): Promise<void> {
    await this.ensureConnected();
    this.send({ type: 'room:create', ...params });
  }

  public async joinRoom(params: {
    code: string;
    playerName: string;
    appearance: PlayerAppearance;
    vehicleId: string;
    paintId: string;
  }): Promise<void> {
    await this.ensureConnected();
    this.send({ type: 'room:join', ...params });
  }

  public startRoom(params?: {
    playMode?: string;
    mapPreset?: string;
    difficulty?: string;
    stormLevel?: number;
  }): void {
    this.send({ type: 'room:start', ...params });
  }

  public updateProfile(params: {
    playerName: string;
    appearance: PlayerAppearance;
    vehicleId: string;
    paintId: string;
  }): void {
    if (!this.room) return;
    this.send({ type: 'room:update_profile', ...params });
  }

  public sendPlayerState(state: {
    x: number;
    z: number;
    heading: number;
    speed: number;
    onFoot: boolean;
    vehicleId: string;
    paintId: string;
    shovelSwing: number;
    walkPhase: number;
  }): void {
    if (!this.room || !this.connected) return;
    const now = performance.now();
    if (now - this.lastStateSentAt < 55) return; // ~18 Hz smooth sync
    this.lastStateSentAt = now;
    this.send({ type: 'player:state', ...state });
  }

  public sendSnowClear(delta: CoopSnowDelta): void {
    if (!this.room || !this.connected) return;
    this.send({ type: 'snow:clear', ...delta });
  }

  public sendSnowReset(params: { stormLevel: number; mapPreset: string }): void {
    if (!this.room || !this.connected) return;
    this.send({ type: 'snow:reset', ...params });
  }

  public leaveRoom(): void {
    if (this.room) {
      this.send({ type: 'room:leave' });
      this.room = null;
      this.callbacks.onRoomUpdate?.(null);
    }
  }

  public dispose(): void {
    this.stopPing();
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
    this.room = null;
    this.connected = false;
  }
}
