import {
  CHAT_GLOBAL_CHANNEL,
  ChatClientMessage,
  ChatMessage,
  ChatServerMessage,
} from './chatTypes';

const CLIENT_ID_KEY = 'ceu-dos-doces-chat-id';
const NAME_STORAGE_KEY = 'ceu-dos-doces-player-name';

export function getChatSenderId(): string {
  try {
    const existing = window.localStorage.getItem(CLIENT_ID_KEY);
    if (existing && existing.length >= 6) return existing;
    const next = `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    window.localStorage.setItem(CLIENT_ID_KEY, next);
    return next;
  } catch {
    return `u_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function getSavedChatName(): string {
  try {
    return window.localStorage.getItem(NAME_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveChatName(name: string): void {
  try {
    window.localStorage.setItem(NAME_STORAGE_KEY, name.trim().slice(0, 18));
  } catch {
    // ignore storage errors
  }
}

export interface ChatSnapshot {
  connected: boolean;
  messages: ChatMessage[];
  online: number;
  error: string | null;
}

export class GameChatClient {
  private ws: WebSocket | null = null;
  private reconnectTimer: number | null = null;
  private disposed = false;
  private channel: string = CHAT_GLOBAL_CHANNEL;
  private senderId: string;
  private senderName: string;
  private skinId: string;
  private outfitId: string;

  private messagesByChannel = new Map<string, ChatMessage[]>();
  private onlineByChannel = new Map<string, number>();
  private connected = false;
  private error: string | null = null;
  private onChange: (snap: ChatSnapshot) => void;
  private onNewIncoming?: (msg: ChatMessage) => void;

  constructor(
    opts: {
      channel: string;
      senderName: string;
      skinId: string;
      outfitId: string;
    },
    onChange: (snap: ChatSnapshot) => void,
    onNewIncoming?: (msg: ChatMessage) => void
  ) {
    this.senderId = getChatSenderId();
    this.channel = opts.channel || CHAT_GLOBAL_CHANNEL;
    this.senderName = opts.senderName || 'Jogador';
    this.skinId = opts.skinId;
    this.outfitId = opts.outfitId;
    this.onChange = onChange;
    this.onNewIncoming = onNewIncoming;
  }

  public connect(): void {
    this.disposed = false;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
    this.ws = ws;

    ws.onopen = () => {
      if (this.disposed) {
        ws.close();
        return;
      }
      this.connected = true;
      this.error = null;
      this.sendRaw({
        type: 'chat:join',
        channel: this.channel,
        senderId: this.senderId,
        senderName: this.senderName,
        skinId: this.skinId,
        outfitId: this.outfitId,
      });
      this.emit();
    };

    ws.onmessage = (ev) => {
      let msg: ChatServerMessage;
      try {
        msg = JSON.parse(String(ev.data)) as ChatServerMessage;
      } catch {
        return;
      }
      if (!msg || typeof msg.type !== 'string' || !msg.type.startsWith('chat:')) return;
      this.handleMessage(msg);
    };

    ws.onclose = () => {
      this.connected = false;
      this.ws = null;
      this.emit();
      if (!this.disposed) {
        this.scheduleReconnect();
      }
    };

    ws.onerror = () => {
      this.error = 'Sem conexão com o bate-papo.';
      this.emit();
    };
  }

  public switchChannel(channel: string, profile?: { senderName?: string; skinId?: string; outfitId?: string }): void {
    if (profile?.senderName) this.senderName = profile.senderName;
    if (profile?.skinId) this.skinId = profile.skinId;
    if (profile?.outfitId) this.outfitId = profile.outfitId;
    if (this.channel === channel) return;

    const prev = this.channel;
    this.channel = channel;
    this.error = null;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.sendRaw({ type: 'chat:leave', channel: prev });
      this.sendRaw({
        type: 'chat:join',
        channel,
        senderId: this.senderId,
        senderName: this.senderName,
        skinId: this.skinId,
        outfitId: this.outfitId,
      });
    }
    this.emit();
  }

  public updateProfile(senderName: string, skinId: string, outfitId: string): void {
    this.senderName = senderName.trim() || 'Jogador';
    this.skinId = skinId;
    this.outfitId = outfitId;
  }

  public sendMessage(text: string): boolean {
    const clean = text.trim();
    if (!clean) return false;
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      this.error = 'Conectando ao servidor... tente novamente.';
      this.emit();
      return false;
    }
    this.error = null;
    this.sendRaw({
      type: 'chat:send',
      channel: this.channel,
      senderId: this.senderId,
      senderName: this.senderName.trim() || 'Jogador',
      skinId: this.skinId,
      outfitId: this.outfitId,
      text: clean.slice(0, 200),
    });
    return true;
  }

  public getSenderId(): string {
    return this.senderId;
  }

  public destroy(): void {
    this.disposed = true;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      try {
        if (this.ws.readyState === WebSocket.OPEN) {
          this.sendRaw({ type: 'chat:leave', channel: this.channel });
        }
        this.ws.close();
      } catch {
        // ignore close errors
      }
      this.ws = null;
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer !== null || this.disposed) return;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.disposed) this.connect();
    }, 2200);
  }

  private sendRaw(msg: ChatClientMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  private handleMessage(msg: ChatServerMessage): void {
    if (msg.type === 'chat:history') {
      this.messagesByChannel.set(msg.channel, msg.messages.slice(-100));
      this.onlineByChannel.set(msg.channel, msg.online);
      if (msg.channel === this.channel) this.emit();
      return;
    }

    if (msg.type === 'chat:presence') {
      this.onlineByChannel.set(msg.channel, msg.online);
      if (msg.channel === this.channel) this.emit();
      return;
    }

    if (msg.type === 'chat:error') {
      if (msg.channel === this.channel) {
        this.error = msg.message;
        this.emit();
      }
      return;
    }

    if (msg.type === 'chat:message') {
      const list = this.messagesByChannel.get(msg.channel) ?? [];
      // Idempotent guard against duplicate delivery
      if (list.some((m) => m.id === msg.message.id)) return;
      const next = [...list, msg.message].slice(-100);
      this.messagesByChannel.set(msg.channel, next);
      if (msg.channel === this.channel) {
        this.emit();
      }
      if (msg.message.senderId !== this.senderId && this.onNewIncoming) {
        this.onNewIncoming(msg.message);
      }
    }
  }

  private emit(): void {
    this.onChange({
      connected: this.connected,
      messages: this.messagesByChannel.get(this.channel) ?? [],
      online: this.onlineByChannel.get(this.channel) ?? 0,
      error: this.error,
    });
  }
}
