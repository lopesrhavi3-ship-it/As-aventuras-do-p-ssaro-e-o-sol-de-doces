import { useState } from 'react';
import { Check, Copy, Link2, Play, Users, X } from 'lucide-react';
import { BirdPreview } from './BirdPreview';
import { MpLobbyState } from '../game/multiplayerClient';
import { normalizeRoomCode } from '../game/mpTypes';
import { SaveData } from '../game/types';

interface MultiplayerModalProps {
  save: SaveData;
  lobby: MpLobbyState;
  initialJoinCode?: string;
  onCreateRoom: (customCode?: string) => void;
  onJoinRoom: (code: string) => void;
  onStartMatch: () => void;
  onClose: () => void;
}

export function MultiplayerModal({
  save,
  lobby,
  initialJoinCode = '',
  onCreateRoom,
  onJoinRoom,
  onStartMatch,
  onClose,
}: MultiplayerModalProps) {
  const [customCode, setCustomCode] = useState('');
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);

  const inRoom = Boolean(lobby.roomCode);
  const hasTwoPlayers = lobby.players.length === 2;
  const p0 = lobby.players.find((p) => p.slot === 0);
  const p1 = lobby.players.find((p) => p.slot === 1);

  const roomLink = inRoom
    ? `${window.location.origin}${window.location.pathname}?sala=${lobby.roomCode}`
    : '';

  const copy = async (text: string, mode: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(mode);
      window.setTimeout(() => setCopied(null), 2200);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-3">
      <div className="animate-pop-in w-full max-w-md overflow-hidden rounded-3xl border border-amber-300/35 bg-[#0f1d3a] text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Users className="h-5 w-5 text-amber-300" />
            <h2 className="font-display text-xl font-bold">Multiplayer · Corda</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar multiplayer"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <p className="text-center text-xs leading-relaxed text-sky-100 sm:text-sm">
            Dois pássaros <strong>amarrados numa corda</strong>! Se um cair no mar,
            o outro é puxado e cai junto. Combine seus pulos até o Universo!
          </p>

          {lobby.error && (
            <div className="rounded-xl border border-red-300/40 bg-red-500/20 px-3 py-2 text-center text-xs font-bold text-red-200">
              {lobby.error}
            </div>
          )}

          {!inRoom ? (
            <div className="space-y-4">
              {/* Criar Sala com código próprio opcional */}
              <div className="rounded-2xl border border-white/12 bg-slate-900/65 p-4 space-y-2.5">
                <div className="font-display text-sm font-bold text-amber-300">
                  Criar nova sala
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={8}
                    value={customCode}
                    onChange={(e) => setCustomCode(normalizeRoomCode(e.target.value))}
                    placeholder="Seu código (opcional)"
                    className="flex-1 rounded-xl border border-white/20 bg-slate-950/70 px-3 py-2 font-mono text-sm font-bold uppercase tracking-widest text-white placeholder:text-slate-400 outline-none focus:border-amber-300"
                  />
                  <button
                    type="button"
                    onClick={() => onCreateRoom(customCode)}
                    className="shrink-0 rounded-xl bg-amber-400 px-4 py-2 font-display text-sm font-bold text-slate-950 transition-transform active:scale-95 hover:bg-amber-300"
                  >
                    Criar Sala
                  </button>
                </div>
                <p className="text-[11px] text-slate-400">
                  Deixe em branco para gerar um código automático ou digite o seu (ex.: DOCE, RAVI, 1234).
                </p>
              </div>

              {/* Entrar com Código */}
              <div className="rounded-2xl border border-white/12 bg-slate-900/65 p-4 space-y-2.5">
                <div className="font-display text-sm font-bold text-sky-300">
                  Entrar com código de um amigo
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={8}
                    value={joinCode}
                    onChange={(e) => setJoinCode(normalizeRoomCode(e.target.value))}
                    placeholder="Digite o código"
                    className="flex-1 rounded-xl border border-white/20 bg-slate-950/70 px-3 py-2 font-mono text-sm font-bold uppercase tracking-widest text-white placeholder:text-slate-400 outline-none focus:border-sky-300"
                  />
                  <button
                    type="button"
                    disabled={joinCode.length < 3}
                    onClick={() => onJoinRoom(joinCode)}
                    className="shrink-0 rounded-xl bg-sky-400 px-4 py-2 font-display text-sm font-bold text-slate-950 transition-transform active:scale-95 hover:bg-sky-300 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
                  >
                    Entrar
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Room Code Banner */}
              <div className="rounded-2xl border border-amber-300/45 bg-amber-400/12 p-4 text-center">
                <div className="text-[11px] font-bold text-amber-200">
                  Código da sala multiplayer
                </div>
                <div className="mt-1 font-mono text-3xl font-extrabold tracking-[0.22em] text-amber-300">
                  {lobby.roomCode}
                </div>
                <div className="mt-3 flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => void copy(lobby.roomCode, 'code')}
                    className="flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 font-display text-xs font-bold text-white hover:bg-white/25"
                  >
                    {copied === 'code' ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied === 'code' ? 'Copiado!' : 'Copiar Código'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void copy(roomLink, 'link')}
                    className="flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 font-display text-xs font-bold text-white hover:bg-white/25"
                  >
                    {copied === 'link' ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Link2 className="h-3.5 w-3.5" />}
                    <span>{copied === 'link' ? 'Link copiado!' : 'Copiar Link'}</span>
                  </button>
                </div>
              </div>

              {/* Linked Birds Preview Stage */}
              <div className="relative flex items-center justify-around rounded-2xl border border-white/12 bg-sky-500/15 px-3 py-4">
                {/* Decorative rope connecting P1 and P2 */}
                <svg
                  className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-10 w-full"
                  viewBox="0 0 300 40"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M 78 20 Q 150 38 222 20"
                    fill="none"
                    stroke={hasTwoPlayers ? '#FDE68A' : 'rgba(255,255,255,0.28)'}
                    strokeWidth="5"
                    strokeDasharray={hasTwoPlayers ? '8 6' : '5 8'}
                    strokeLinecap="round"
                  />
                </svg>

                <div className="relative z-10 flex flex-col items-center">
                  <BirdPreview
                    skinId={p0?.skinId ?? save.equippedBird}
                    outfitId={p0?.outfitId ?? save.equippedOutfit}
                    size={76}
                    scale={1.08}
                  />
                  <span className="font-display text-xs font-bold text-amber-300">
                    P1 {lobby.slot === 0 ? '(Você)' : p0 ? '(Conectado)' : ''}
                  </span>
                </div>

                <div className="relative z-10 flex flex-col items-center">
                  {p1 ? (
                    <BirdPreview
                      skinId={p1.skinId}
                      outfitId={p1.outfitId}
                      size={76}
                      scale={1.08}
                    />
                  ) : (
                    <div className="flex h-[76px] w-[76px] items-center justify-center rounded-full border-2 border-dashed border-white/30 bg-slate-900/40 font-display text-xs font-bold text-slate-300">
                      ?
                    </div>
                  )}
                  <span className="font-display text-xs font-bold text-sky-300">
                    P2 {lobby.slot === 1 ? '(Você)' : p1 ? '(Conectado)' : 'Aguardando...'}
                  </span>
                </div>
              </div>

              {/* Start button */}
              <button
                type="button"
                disabled={!hasTwoPlayers}
                onClick={onStartMatch}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-400 font-display text-base font-bold text-slate-950 shadow-md transition-transform active:scale-97 hover:bg-emerald-300 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-300"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>
                  {hasTwoPlayers
                    ? 'Começar Juntos!'
                    : 'Aguardando 2º pássaro entrar...'}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
