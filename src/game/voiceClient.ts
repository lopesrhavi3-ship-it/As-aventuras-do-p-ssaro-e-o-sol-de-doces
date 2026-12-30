import { getChatSenderId } from './chatClient';
import {
  VoiceClientMessage,
  VoicePeerInfo,
  VoiceServerMessage,
} from './voiceTypes';

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export interface VoiceStateSnapshot {
  inCall: boolean;
  connecting: boolean;
  muted: boolean;
  channel: string;
  peers: VoicePeerInfo[];
  speakingPeerIds: string[];
  localSpeaking: boolean;
  error: string | null;
}

interface PeerConnectionEntry {
  pc: RTCPeerConnection;
  audioEl: HTMLAudioElement;
  info: VoicePeerInfo;
  analyser?: AnalyserNode;
  source?: MediaStreamAudioSourceNode;
  freqData?: Uint8Array<ArrayBuffer>;
}

export class GameVoiceClient {
  private ws: WebSocket | null = null;
  private localStream: MediaStream | null = null;
  private audioCtx: AudioContext | null = null;
  private localAnalyser: AnalyserNode | null = null;
  private localSource: MediaStreamAudioSourceNode | null = null;
  private localFreqData: Uint8Array<ArrayBuffer> | null = null;
  private meterTimer: number | null = null;

  private peers = new Map<string, PeerConnectionEntry>();
  private selfId: string;
  private channel = 'global';
  private profile: { name: string; skinId: string; outfitId: string };
  private inCall = false;
  private connecting = false;
  private muted = false;
  private error: string | null = null;
  private localSpeaking = false;
  private speakingPeerIds = new Set<string>();
  private onChange: (snap: VoiceStateSnapshot) => void;
  private audioContainer: HTMLDivElement | null = null;

  constructor(
    profile: { name: string; skinId: string; outfitId: string },
    onChange: (snap: VoiceStateSnapshot) => void
  ) {
    this.selfId = getChatSenderId();
    this.profile = profile;
    this.onChange = onChange;
  }

  public updateProfile(name: string, skinId: string, outfitId: string): void {
    this.profile = { name: name.trim() || 'Jogador', skinId, outfitId };
  }

  public async joinCall(channel: string): Promise<void> {
    if (this.inCall && this.channel === channel) return;
    if (this.inCall) {
      this.leaveCall();
    }

    this.channel = channel;
    this.connecting = true;
    this.error = null;
    this.muted = false;
    this.emit();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.connecting = false;
      this.error = 'Este navegador não suporta chamada de voz.';
      this.emit();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      this.localStream = stream;
      this.setupLocalAnalyser(stream);
    } catch {
      this.connecting = false;
      this.error = 'Permita o acesso ao microfone para entrar na chamada.';
      this.emit();
      return;
    }

    try {
      await this.ensureSocket();
    } catch {
      this.stopLocalMedia();
      this.connecting = false;
      this.error = 'Não foi possível conectar ao servidor de voz.';
      this.emit();
      return;
    }

    this.ensureAudioContainer();
    this.inCall = true;
    this.connecting = false;

    this.sendRaw({
      type: 'voice:join',
      channel: this.channel,
      peerId: this.selfId,
      name: this.profile.name,
      skinId: this.profile.skinId,
      outfitId: this.profile.outfitId,
      muted: this.muted,
    });

    this.startSpeakingMeter();
    this.emit();
  }

  public toggleMute(): void {
    if (!this.inCall) return;
    this.muted = !this.muted;
    if (this.localStream) {
      for (const track of this.localStream.getAudioTracks()) {
        track.enabled = !this.muted;
      }
    }
    this.sendRaw({
      type: 'voice:mute',
      channel: this.channel,
      peerId: this.selfId,
      muted: this.muted,
    });
    if (this.muted) this.localSpeaking = false;
    this.emit();
  }

  public leaveCall(): void {
    if (this.inCall) {
      this.sendRaw({
        type: 'voice:leave',
        channel: this.channel,
        peerId: this.selfId,
      });
    }
    this.inCall = false;
    this.connecting = false;
    this.muted = false;
    this.localSpeaking = false;
    this.speakingPeerIds.clear();

    if (this.meterTimer !== null) {
      window.clearInterval(this.meterTimer);
      this.meterTimer = null;
    }

    for (const peerId of Array.from(this.peers.keys())) {
      this.closePeer(peerId);
    }

    this.stopLocalMedia();

    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore close error
      }
      this.ws = null;
    }

    if (this.audioContainer) {
      this.audioContainer.remove();
      this.audioContainer = null;
    }

    this.emit();
  }

  public destroy(): void {
    this.leaveCall();
  }

  private ensureAudioContainer(): void {
    if (this.audioContainer) return;
    const div = document.createElement('div');
    div.style.display = 'none';
    div.setAttribute('aria-hidden', 'true');
    document.body.appendChild(div);
    this.audioContainer = div;
  }

  private setupLocalAnalyser(stream: MediaStream): void {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.audioCtx = new AudioCtx();
      this.localSource = this.audioCtx.createMediaStreamSource(stream);
      this.localAnalyser = this.audioCtx.createAnalyser();
      this.localAnalyser.fftSize = 256;
      this.localFreqData = new Uint8Array(this.localAnalyser.frequencyBinCount);
      this.localSource.connect(this.localAnalyser);
    } catch {
      // Optional speaking meter
    }
  }

  private stopLocalMedia(): void {
    if (this.localStream) {
      for (const track of this.localStream.getTracks()) {
        track.stop();
      }
      this.localStream = null;
    }
    try {
      this.localSource?.disconnect();
    } catch {
      // ignore
    }
    this.localSource = null;
    this.localAnalyser = null;
    this.localFreqData = null;
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
  }

  private ensureSocket(): Promise<void> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      this.ws = ws;
      let settled = false;

      ws.onopen = () => {
        if (!settled) {
          settled = true;
          resolve();
        }
      };

      ws.onmessage = (ev) => {
        let msg: VoiceServerMessage;
        try {
          msg = JSON.parse(String(ev.data)) as VoiceServerMessage;
        } catch {
          return;
        }
        if (!msg || typeof msg.type !== 'string' || !msg.type.startsWith('voice:')) return;
        this.handleSignalMessage(msg);
      };

      ws.onerror = () => {
        if (!settled) {
          settled = true;
          reject(new Error('Voice signaling error'));
        }
      };

      ws.onclose = () => {
        if (this.inCall) {
          this.error = 'Conexão de voz encerrada.';
          this.leaveCall();
        }
      };
    });
  }

  private sendRaw(msg: VoiceClientMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  private async handleSignalMessage(msg: VoiceServerMessage): Promise<void> {
    if (msg.channel !== this.channel) return;

    if (msg.type === 'voice:peers') {
      // Connect to all existing peers in the channel (we act as offerer!)
      for (const peer of msg.peers) {
        if (peer.peerId === this.selfId) continue;
        await this.ensurePeerConnection(peer, true);
      }
      this.emit();
      return;
    }

    if (msg.type === 'voice:peer-joined') {
      if (msg.peer.peerId === this.selfId) return;
      // Wait for their offer (they will initiate since they joined after us)
      await this.ensurePeerConnection(msg.peer, false);
      this.emit();
      return;
    }

    if (msg.type === 'voice:peer-left') {
      this.closePeer(msg.peerId);
      this.speakingPeerIds.delete(msg.peerId);
      this.emit();
      return;
    }

    if (msg.type === 'voice:peer-muted') {
      const entry = this.peers.get(msg.peerId);
      if (entry) {
        entry.info = { ...entry.info, muted: msg.muted };
        if (msg.muted) this.speakingPeerIds.delete(msg.peerId);
        this.emit();
      }
      return;
    }

    if (msg.type === 'voice:signal') {
      const entry = this.peers.get(msg.fromPeerId);
      const pc = entry?.pc;
      if (!pc) return;
      try {
        if (msg.data.sdp) {
          await pc.setRemoteDescription(new RTCSessionDescription(msg.data.sdp));
          if (msg.data.sdp.type === 'offer') {
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            this.sendRaw({
              type: 'voice:signal',
              channel: this.channel,
              fromPeerId: this.selfId,
              toPeerId: msg.fromPeerId,
              data: { sdp: pc.localDescription ?? answer },
            });
          }
        } else if (msg.data.candidate) {
          await pc.addIceCandidate(new RTCIceCandidate(msg.data.candidate));
        }
      } catch {
        // Ignore transient WebRTC negotiation races
      }
    }
  }

  private async ensurePeerConnection(peer: VoicePeerInfo, initiateOffer: boolean): Promise<PeerConnectionEntry> {
    const existing = this.peers.get(peer.peerId);
    if (existing) {
      existing.info = peer;
      return existing;
    }

    const pc = new RTCPeerConnection(ICE_SERVERS);
    const audioEl = document.createElement('audio');
    audioEl.autoplay = true;
    audioEl.setAttribute('playsinline', 'true');
    this.ensureAudioContainer();
    this.audioContainer?.appendChild(audioEl);

    const entry: PeerConnectionEntry = {
      pc,
      audioEl,
      info: peer,
    };
    this.peers.set(peer.peerId, entry);

    if (this.localStream) {
      for (const track of this.localStream.getAudioTracks()) {
        pc.addTrack(track, this.localStream);
      }
    }

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        this.sendRaw({
          type: 'voice:signal',
          channel: this.channel,
          fromPeerId: this.selfId,
          toPeerId: peer.peerId,
          data: { candidate: ev.candidate.toJSON() },
        });
      }
    };

    pc.ontrack = (ev) => {
      const [remoteStream] = ev.streams;
      if (!remoteStream) return;
      audioEl.srcObject = remoteStream;
      audioEl.play().catch(() => {});

      if (this.audioCtx && !entry.analyser) {
        try {
          const source = this.audioCtx.createMediaStreamSource(remoteStream);
          const analyser = this.audioCtx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          entry.source = source;
          entry.analyser = analyser;
          entry.freqData = new Uint8Array(analyser.frequencyBinCount);
        } catch {
          // Optional meter
        }
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        this.closePeer(peer.peerId);
        this.emit();
      }
    };

    if (initiateOffer) {
      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        this.sendRaw({
          type: 'voice:signal',
          channel: this.channel,
          fromPeerId: this.selfId,
          toPeerId: peer.peerId,
          data: { sdp: pc.localDescription ?? offer },
        });
      } catch {
        // Ignore offer failure
      }
    }

    return entry;
  }

  private closePeer(peerId: string): void {
    const entry = this.peers.get(peerId);
    if (!entry) return;
    try {
      entry.source?.disconnect();
    } catch {
      // ignore
    }
    try {
      entry.pc.close();
    } catch {
      // ignore
    }
    entry.audioEl.srcObject = null;
    entry.audioEl.remove();
    this.peers.delete(peerId);
  }

  private startSpeakingMeter(): void {
    if (this.meterTimer !== null) window.clearInterval(this.meterTimer);
    this.meterTimer = window.setInterval(() => {
      let changed = false;

      if (this.localAnalyser && this.localFreqData && !this.muted) {
        this.localAnalyser.getByteFrequencyData(this.localFreqData);
        let sum = 0;
        for (let i = 0; i < this.localFreqData.length; i += 1) sum += this.localFreqData[i];
        const speaking = sum / this.localFreqData.length > 18;
        if (speaking !== this.localSpeaking) {
          this.localSpeaking = speaking;
          changed = true;
        }
      } else if (this.localSpeaking) {
        this.localSpeaking = false;
        changed = true;
      }

      for (const [peerId, entry] of this.peers.entries()) {
        if (!entry.analyser || !entry.freqData || entry.info.muted) {
          if (this.speakingPeerIds.delete(peerId)) changed = true;
          continue;
        }
        entry.analyser.getByteFrequencyData(entry.freqData);
        let sum = 0;
        for (let i = 0; i < entry.freqData.length; i += 1) sum += entry.freqData[i];
        const speaking = sum / entry.freqData.length > 16;
        if (speaking && !this.speakingPeerIds.has(peerId)) {
          this.speakingPeerIds.add(peerId);
          changed = true;
        } else if (!speaking && this.speakingPeerIds.delete(peerId)) {
          changed = true;
        }
      }

      if (changed) this.emit();
    }, 150);
  }

  private emit(): void {
    this.onChange({
      inCall: this.inCall,
      connecting: this.connecting,
      muted: this.muted,
      channel: this.channel,
      peers: Array.from(this.peers.values()).map((p) => p.info),
      speakingPeerIds: Array.from(this.speakingPeerIds),
      localSpeaking: this.localSpeaking,
      error: this.error,
    });
  }
}
