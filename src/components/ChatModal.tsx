import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  MessageCircle,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Send,
  Users,
  X,
} from 'lucide-react';
import {
  CHAT_GLOBAL_CHANNEL,
  CHAT_MAX_NAME_LEN,
  CHAT_MAX_TEXT_LEN,
  ChatMessage,
} from '../game/chatTypes';
import { ChatSnapshot, saveChatName } from '../game/chatClient';
import { VoiceStateSnapshot } from '../game/voiceClient';
import { SaveData } from '../game/types';
import { BirdPreview } from './BirdPreview';

interface ChatModalProps {
  save: SaveData;
  snapshot: ChatSnapshot;
  voice: VoiceStateSnapshot;
  senderId: string;
  playerName: string;
  activeChannel: string;
  mpRoomCode: string;
  onNameChange: (name: string) => void;
  onSwitchChannel: (channel: string) => void;
  onSendMessage: (text: string) => boolean;
  onJoinVoice: () => void;
  onToggleMute: () => void;
  onLeaveVoice: () => void;
  onClose: () => void;
}

const QUICK_PHRASES = ['Oi!', 'Bora jogar!', 'Boa!', 'Haha!', 'GG!', '🦄', '🔥', '🎉', '❤️'];

function formatTime(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function ChatModal({
  save,
  snapshot,
  voice,
  senderId,
  playerName,
  activeChannel,
  mpRoomCode,
  onNameChange,
  onSwitchChannel,
  onSendMessage,
  onJoinVoice,
  onToggleMute,
  onLeaveVoice,
  onClose,
}: ChatModalProps) {
  const [draft, setDraft] = useState('');
  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [snapshot.messages.length, activeChannel]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    const cleanName = playerName.trim();
    if (cleanName) saveChatName(cleanName);
    if (onSendMessage(text)) {
      setDraft('');
    }
  };

  const handleQuickSend = (phrase: string) => {
    const cleanName = playerName.trim();
    if (cleanName) saveChatName(cleanName);
    onSendMessage(phrase);
  };

  const mpChannel = mpRoomCode ? `mp:${mpRoomCode}` : '';
  const inThisChannelCall = voice.inCall && voice.channel === activeChannel;

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-2.5">
      <div className="animate-pop-in flex h-[90dvh] max-h-[700px] w-full max-w-[440px] flex-col overflow-hidden rounded-3xl border border-emerald-300/35 bg-[#0f1d3a] text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-gradient-to-r from-emerald-500/20 via-sky-500/15 to-indigo-500/20 px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <MessageCircle className="h-5 w-5 shrink-0 text-emerald-300" />
            <h2 className="font-display text-lg font-bold truncate">Bate-Papo</h2>
            <span className="flex items-center gap-1 rounded-full bg-emerald-500/25 px-2 py-0.5 text-[11px] font-bold text-emerald-200 tabular-nums">
              <Users className="h-3 w-3" />
              {Math.max(1, snapshot.online)}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar bate-papo"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Voice Call Bar (Chamada de Voz WebRTC) */}
        <div className="border-b border-white/10 bg-slate-950/55 px-3.5 py-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                  inThisChannelCall
                    ? 'bg-emerald-500/30 text-emerald-300'
                    : 'bg-sky-500/25 text-sky-300'
                }`}
              >
                <PhoneCall className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-xs font-bold leading-tight text-white">
                  Chamada de Voz
                </div>
                <div className="text-[10px] text-slate-300 truncate">
                  {voice.connecting
                    ? 'Conectando microfone...'
                    : inThisChannelCall
                      ? `${voice.peers.length + 1} na chamada ao vivo`
                      : 'Fale com seus amigos jogando!'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {inThisChannelCall ? (
                <>
                  <button
                    type="button"
                    onClick={onToggleMute}
                    aria-label={voice.muted ? 'Ativar microfone' : 'Mutar microfone'}
                    className={`flex h-8 items-center gap-1 rounded-xl px-2.5 font-display text-[11px] font-bold transition-colors ${
                      voice.muted
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                    }`}
                  >
                    {voice.muted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                    <span>{voice.muted ? 'Mudo' : 'Mic'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onLeaveVoice}
                    aria-label="Desligar chamada"
                    className="flex h-8 items-center gap-1 rounded-xl bg-rose-500 px-2.5 font-display text-[11px] font-bold text-white hover:bg-rose-400"
                  >
                    <PhoneOff className="h-3.5 w-3.5" />
                    <span>Sair</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={voice.connecting}
                  onClick={onJoinVoice}
                  className="flex h-8 items-center gap-1.5 rounded-xl bg-emerald-400 px-3 font-display text-xs font-bold text-slate-950 transition-transform active:scale-95 hover:bg-emerald-300 disabled:opacity-60"
                >
                  <PhoneCall className="h-3.5 w-3.5" />
                  <span>{voice.connecting ? '...' : 'Ligar'}</span>
                </button>
              )}
            </div>
          </div>

          {inThisChannelCall && (
            <div className="mt-2 flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
              {/* Self Avatar */}
              <div
                className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                  voice.localSpeaking
                    ? 'border-emerald-300 bg-emerald-500/25 text-emerald-100'
                    : 'border-white/15 bg-white/10 text-slate-200'
                }`}
              >
                <BirdPreview
                  skinId={save.equippedBird}
                  outfitId={save.equippedOutfit}
                  size={20}
                  scale={0.32}
                />
                <span>Você</span>
                {voice.muted && <MicOff className="h-2.5 w-2.5 text-amber-300" />}
              </div>

              {/* Remote Friends in Call */}
              {voice.peers.map((peer) => {
                const speaking = voice.speakingPeerIds.includes(peer.peerId);
                return (
                  <div
                    key={peer.peerId}
                    className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                      speaking
                        ? 'border-emerald-300 bg-emerald-500/25 text-emerald-100'
                        : 'border-white/15 bg-white/10 text-slate-200'
                    }`}
                  >
                    <BirdPreview
                      skinId={peer.skinId}
                      outfitId={peer.outfitId}
                      size={20}
                      scale={0.32}
                    />
                    <span className="max-w-[78px] truncate">{peer.name}</span>
                    {peer.muted && <MicOff className="h-2.5 w-2.5 text-amber-300" />}
                  </div>
                );
              })}
            </div>
          )}

          {voice.error && (
            <div className="mt-1.5 rounded-lg bg-rose-500/20 px-2 py-1 text-[10px] font-bold text-rose-200">
              {voice.error}
            </div>
          )}
        </div>

        {/* Channel Switcher + Player Name */}
        <div className="flex flex-col gap-2 border-b border-white/10 px-3.5 py-2">
          {mpChannel && (
            <div className="flex gap-1 rounded-xl bg-slate-900/75 p-1">
              <button
                type="button"
                onClick={() => onSwitchChannel(CHAT_GLOBAL_CHANNEL)}
                className={`flex-1 rounded-lg px-3 py-1 font-display text-xs font-bold transition-colors ${
                  activeChannel === CHAT_GLOBAL_CHANNEL
                    ? 'bg-emerald-400 text-slate-950'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                Geral (Amigos)
              </button>
              <button
                type="button"
                onClick={() => onSwitchChannel(mpChannel)}
                className={`flex-1 rounded-lg px-3 py-1 font-display text-xs font-bold transition-colors ${
                  activeChannel === mpChannel
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                Sala {mpRoomCode}
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/20 bg-sky-500/20">
              <BirdPreview
                skinId={save.equippedBird}
                outfitId={save.equippedOutfit}
                size={32}
                scale={0.48}
              />
            </div>
            <input
              type="text"
              maxLength={CHAT_MAX_NAME_LEN}
              value={playerName}
              onChange={(e) => {
                onNameChange(e.target.value);
                saveChatName(e.target.value);
              }}
              placeholder="Seu nome no bate-papo..."
              className="min-w-0 flex-1 rounded-xl border border-white/20 bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-white placeholder-slate-400 outline-none focus:border-emerald-400"
            />
          </div>
        </div>

        {/* Messages Area */}
        <div className="custom-scroll flex-1 space-y-2.5 overflow-y-auto px-3.5 py-2.5">
          {!snapshot.connected && (
            <div className="rounded-xl border border-amber-300/30 bg-amber-500/15 px-3 py-1.5 text-center text-[11px] font-bold text-amber-200">
              Conectando ao bate-papo...
            </div>
          )}

          {snapshot.messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-6 text-center">
              <MessageCircle className="h-9 w-9 text-emerald-300/40" />
              <p className="mt-2 font-display text-sm font-bold text-slate-200">
                Nenhuma mensagem ainda!
              </p>
              <p className="mt-0.5 max-w-[240px] text-xs text-slate-400">
                Mande um oi ou ligue a chamada de voz para conversar jogando.
              </p>
            </div>
          ) : (
            snapshot.messages.map((msg: ChatMessage) => {
              const isMine = msg.senderId === senderId;
              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2 ${isMine ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/20 bg-slate-900/80">
                    <BirdPreview
                      skinId={msg.skinId}
                      outfitId={msg.outfitId}
                      size={32}
                      scale={0.5}
                    />
                  </div>
                  <div
                    className={`max-w-[76%] rounded-2xl px-3 py-2 text-xs shadow-sm ${
                      isMine
                        ? 'rounded-br-sm bg-emerald-400 text-slate-950'
                        : 'rounded-bl-sm border border-white/10 bg-slate-800/90 text-white'
                    }`}
                  >
                    <div
                      className={`mb-0.5 flex items-center gap-1.5 text-[10px] font-bold ${
                        isMine ? 'text-emerald-950/80' : 'text-sky-300'
                      }`}
                    >
                      <span className="truncate max-w-[130px]">{msg.senderName}</span>
                      <span className="opacity-70 font-normal tabular-nums">
                        {formatTime(msg.timestamp)}
                      </span>
                    </div>
                    <p className="break-words leading-snug font-medium">{msg.text}</p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={listEndRef} />
        </div>

        {/* Error banner */}
        {snapshot.error && (
          <div className="border-t border-rose-400/20 bg-rose-500/20 px-3.5 py-1 text-center text-[11px] font-bold text-rose-200">
            {snapshot.error}
          </div>
        )}

        {/* Quick Phrases / Emojis */}
        <div className="flex gap-1.5 overflow-x-auto border-t border-white/10 bg-slate-950/40 px-3 py-1.5 no-scrollbar">
          {QUICK_PHRASES.map((phrase) => (
            <button
              key={phrase}
              type="button"
              onClick={() => handleQuickSend(phrase)}
              className="shrink-0 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white transition-colors hover:bg-emerald-400/30 active:scale-95"
            >
              {phrase}
            </button>
          ))}
        </div>

        {/* Compose Form */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t border-white/10 bg-slate-900/90 px-3 py-2.5"
        >
          <input
            type="text"
            maxLength={CHAT_MAX_TEXT_LEN}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Escreva uma mensagem..."
            className="min-w-0 flex-1 rounded-xl border border-white/20 bg-slate-950/75 px-3 py-2 text-xs text-white placeholder-slate-400 outline-none focus:border-emerald-400"
          />
          <button
            type="submit"
            aria-label="Enviar mensagem"
            disabled={!draft.trim() || !snapshot.connected}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-400 text-slate-950 transition-transform active:scale-95 hover:bg-emerald-300 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
