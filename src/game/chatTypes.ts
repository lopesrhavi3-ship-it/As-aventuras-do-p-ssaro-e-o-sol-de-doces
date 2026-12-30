export interface ChatMessage {
  id: string;
  channel: string; // 'global' or 'mp:ROOMCODE'
  senderId: string;
  senderName: string;
  skinId: string;
  outfitId: string;
  text: string;
  timestamp: number;
}

export type ChatClientMessage =
  | {
      type: 'chat:join';
      channel: string;
      senderId: string;
      senderName: string;
      skinId: string;
      outfitId: string;
    }
  | {
      type: 'chat:send';
      channel: string;
      senderId: string;
      senderName: string;
      skinId: string;
      outfitId: string;
      text: string;
    }
  | {
      type: 'chat:leave';
      channel: string;
    };

export type ChatServerMessage =
  | {
      type: 'chat:history';
      channel: string;
      messages: ChatMessage[];
      online: number;
    }
  | {
      type: 'chat:message';
      channel: string;
      message: ChatMessage;
    }
  | {
      type: 'chat:presence';
      channel: string;
      online: number;
    }
  | {
      type: 'chat:error';
      channel: string;
      message: string;
    };

export const CHAT_GLOBAL_CHANNEL = 'global';
export const CHAT_MAX_TEXT_LEN = 200;
export const CHAT_MAX_NAME_LEN = 18;
