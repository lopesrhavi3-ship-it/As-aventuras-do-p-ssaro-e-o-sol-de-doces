export interface VoicePeerInfo {
  peerId: string;
  name: string;
  skinId: string;
  outfitId: string;
  muted: boolean;
}

export type VoiceClientMessage =
  | {
      type: 'voice:join';
      channel: string;
      peerId: string;
      name: string;
      skinId: string;
      outfitId: string;
      muted: boolean;
    }
  | {
      type: 'voice:leave';
      channel: string;
      peerId: string;
    }
  | {
      type: 'voice:mute';
      channel: string;
      peerId: string;
      muted: boolean;
    }
  | {
      type: 'voice:signal';
      channel: string;
      fromPeerId: string;
      toPeerId: string;
      data: {
        sdp?: RTCSessionDescriptionInit;
        candidate?: RTCIceCandidateInit;
      };
    };

export type VoiceServerMessage =
  | {
      type: 'voice:peers';
      channel: string;
      peers: VoicePeerInfo[];
    }
  | {
      type: 'voice:peer-joined';
      channel: string;
      peer: VoicePeerInfo;
    }
  | {
      type: 'voice:peer-left';
      channel: string;
      peerId: string;
    }
  | {
      type: 'voice:peer-muted';
      channel: string;
      peerId: string;
      muted: boolean;
    }
  | {
      type: 'voice:signal';
      channel: string;
      fromPeerId: string;
      data: {
        sdp?: RTCSessionDescriptionInit;
        candidate?: RTCIceCandidateInit;
      };
    };
