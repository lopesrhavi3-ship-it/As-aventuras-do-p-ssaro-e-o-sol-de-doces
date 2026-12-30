import {
  TvClientMessage,
  TvCommandPayload,
  TvHudSyncPayload,
  TvRole,
  TvServerMessage,
  TvSessionInfo,
} from './tvMirrorTypes';

export interface TvMirrorSnapshot {
  connected: boolean;
  session: TvSessionInfo | null;
  error: string | null;
}

export interface TvMirrorCallbacks {
  onSnapshot?: (snap: TvMirrorSnapshot) => void;
  onCommand?: (command: TvCommandPayload) => void;
  onHud?: (hud: TvHudSyncPayload) => void;
}

export class TvMirrorClient {
  private ws: WebSocket | null = null;
  private role: TvRole;
  private code: string;
  private callbacks: TvMirrorCallbacks;
  private destroyed = false;
  private reconnectTimer: number | null = null;
  private connected = false;
  private session: TvSessionInfo | null = null;
  private error: string | null = null;

  constructor(role: TvRole, code: string, callbacks: TvMirrorCallbacks) {
    this.role = role;
    this.code = code.toUpperCase();
    this.callbacks = callbacks;
  }

  public setCallbacks(callbacks: TvMirrorCallbacks): void {
    this.callbacks = callbacks;
  }

  public getCode(): string {
    return this.code;
  }

  public connect(): void {
    if (this.destroyed) return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.addEventListener('open', () => {
      if (this.destroyed || this.ws !== ws) return;
      this.connected = true;
      this.error = null;
      if (this.role === 'tv') {
        this.send({ type: 'tv:join-tv', code: this.code });
      } else {
        this.send({ type: 'tv:join-controller', code: this.code });
      }
      this.emit();
    });

    ws.addEventListener('message', (event) => {
      if (this.destroyed || this.ws !== ws) return;
      let msg: TvServerMessage;
      try {
        msg = JSON.parse(String(event.data)) as TvServerMessage;
      } catch {
        return;
      }
      if (msg.type === 'tv:state') {
        this.session = msg.session;
        this.code = msg.session.code;
        this.error = null;
        this.emit();
        if (msg.session.hud) {
          this.callbacks.onHud?.(msg.session.hud);
        }
      } else if (msg.type === 'tv:command') {
        this.callbacks.onCommand?.(msg.command);
      } else if (msg.type === 'tv:hud') {
        if (this.session) {
          this.session = { ...this.session, hud: msg.hud };
        }
        this.callbacks.onHud?.(msg.hud);
        this.emit();
      } else if (msg.type === 'tv:error') {
        this.error = msg.message;
        this.emit();
      }
    });

    ws.addEventListener('close', () => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.connected = false;
      this.emit();
      if (!this.destroyed) {
        this.reconnectTimer = window.setTimeout(() => this.connect(), 1600);
      }
    });

    ws.addEventListener('error', () => {
      // Close event handles reconnect
    });
  }

  public sendCommand(command: TvCommandPayload): boolean {
    if (!this.code) return false;
    return this.send({
      type: 'tv:command',
      code: this.code,
      command,
    });
  }

  public syncHud(hud: TvHudSyncPayload): void {
    if (!this.code || this.role !== 'tv') return;
    this.send({
      type: 'tv:sync-hud',
      code: this.code,
      hud,
    });
  }

  private send(msg: TvClientMessage): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    try {
      this.ws.send(JSON.stringify(msg));
      return true;
    } catch {
      return false;
    }
  }

  private emit(): void {
    this.callbacks.onSnapshot?.({
      connected: this.connected,
      session: this.session,
      error: this.error,
    });
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      try {
        this.send({ type: 'tv:leave' });
        this.ws.close();
      } catch {
        // Ignore close errors
      }
      this.ws = null;
    }
  }
}
