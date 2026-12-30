import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Coins,
  Droplets,
  Feather,
  Gamepad2,
  Home,
  Pause,
  Play,
  RotateCcw,
  Tv,
  Trophy,
  Wifi,
  Zap,
} from 'lucide-react';
import { GamepadManager } from '../game/gamepad';
import { TvMirrorClient, TvMirrorSnapshot } from '../game/tvMirrorClient';
import { TvCommandAction, TvHudSyncPayload } from '../game/tvMirrorTypes';

interface PhoneControllerViewProps {
  code: string;
  onExit: () => void;
}

function vibrate(ms = 12): void {
  try {
    navigator?.vibrate?.(ms);
  } catch {
    // Ignore unsupported vibration API
  }
}

export function PhoneControllerView({ code, onExit }: PhoneControllerViewProps) {
  const clientRef = useRef<TvMirrorClient | null>(null);
  const activeDirsRef = useRef({ left: false, right: false, up: false, down: false });
  const [snap, setSnap] = useState<TvMirrorSnapshot>({
    connected: false,
    session: null,
    error: null,
  });
  const [hud, setHud] = useState<TvHudSyncPayload | null>(null);
  const [padInfo, setPadInfo] = useState<{ connected: boolean; label: string }>({
    connected: false,
    label: '',
  });

  useEffect(() => {
    const client = new TvMirrorClient('controller', code, {
      onSnapshot: (next) => {
        setSnap(next);
        if (next.session?.hud) setHud(next.session.hud);
      },
      onHud: (nextHud) => setHud(nextHud),
    });
    clientRef.current = client;
    client.connect();

    const gamepad = new GamepadManager({
      onStatusChange: (connected, label) => setPadInfo({ connected, label }),
      onMove: (moveX, moveY) => {
        client.sendCommand({ action: 'move', moveX, moveY, source: 'gamepad' });
      },
      onFlap: () => client.sendCommand({ action: 'flap', source: 'gamepad' }),
      onPlay: () => client.sendCommand({ action: 'play', source: 'gamepad' }),
      onPause: () => client.sendCommand({ action: 'pause', source: 'gamepad' }),
      onBack: () => client.sendCommand({ action: 'resume', source: 'gamepad' }),
    });

    return () => {
      gamepad.destroy();
      client.destroy();
      clientRef.current = null;
    };
  }, [code]);

  const sendAction = (action: TvCommandAction, ms = 14) => {
    vibrate(ms);
    clientRef.current?.sendCommand({ action, source: 'phone' });
  };

  const emitDir = () => {
    const d = activeDirsRef.current;
    const moveX = (d.right ? 1 : 0) - (d.left ? 1 : 0);
    const moveY = (d.up ? 1 : 0) - (d.down ? 1 : 0);
    clientRef.current?.sendCommand({ action: 'move', moveX, moveY, source: 'phone' });
  };

  const setDir = (key: 'left' | 'right' | 'up' | 'down', pressed: boolean) => {
    if (pressed) vibrate(10);
    activeDirsRef.current[key] = pressed;
    emitDir();
  };

  const tvConnected = Boolean(snap.session?.tvConnected);
  const mode = hud?.mode ?? 'TITLE';
  const isPlaying = mode === 'PLAYING';
  const isPaused = mode === 'PAUSED';
  const isGameOver = mode === 'GAME_OVER';
  const isBonus = Boolean(hud?.bonusActive);

  return (
    <div className="flex h-[100dvh] w-screen items-center justify-center overflow-hidden bg-gradient-to-b from-[#06285a] via-[#0b1f44] to-[#061124] select-none touch-none text-white">
      <div className="flex h-[100dvh] w-full max-w-[min(100vw,56.25dvh)] flex-col justify-between px-4 py-4">
        {/* Top Status Header */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-emerald-300/45 bg-emerald-400/20 text-emerald-300">
                <Gamepad2 className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-base font-bold leading-tight truncate">
                  Controle · TV {code}
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-bold">
                  <Wifi
                    className={`h-3 w-3 ${
                      tvConnected ? 'text-emerald-300' : snap.connected ? 'text-amber-300' : 'text-rose-300'
                    }`}
                  />
                  <span
                    className={
                      tvConnected ? 'text-emerald-300' : snap.connected ? 'text-amber-200' : 'text-rose-200'
                    }
                  >
                    {tvConnected
                      ? 'Conectado à TV'
                      : snap.connected
                        ? 'Aguardando TV abrir o código...'
                        : 'Reconectando...'}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onExit}
              aria-label="Voltar ao jogo normal"
              className="flex h-9 items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 font-display text-xs font-bold text-white hover:bg-white/20"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Sair</span>
            </button>
          </div>

          {padInfo.connected && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-300/45 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-200">
              <Gamepad2 className="h-4 w-4" />
              <span>Controle físico conectado: {padInfo.label} (enviando para a TV)</span>
            </div>
          )}

          {snap.error && (
            <div className="rounded-xl border border-rose-300/40 bg-rose-500/20 px-3 py-1.5 text-center text-xs font-bold text-rose-200">
              {snap.error}
            </div>
          )}

          {/* Synced Live TV Readout */}
          <div className="grid grid-cols-3 gap-2 rounded-2xl border border-white/15 bg-slate-950/60 p-3 text-center">
            <div>
              <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-amber-200">
                <Trophy className="h-3 w-3" />
                <span>Pontos</span>
              </div>
              <div className="font-display text-xl font-bold tabular-nums text-white">
                {hud?.score ?? 0}
              </div>
            </div>
            <div>
              <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-sky-200">
                <Tv className="h-3 w-3" />
                <span>Nível</span>
              </div>
              <div className="font-display text-xl font-bold tabular-nums text-sky-200">
                {hud?.level ?? 1}
              </div>
            </div>
            <div>
              <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-yellow-200">
                <Coins className="h-3 w-3" />
                <span>Moedas</span>
              </div>
              <div className="font-display text-xl font-bold tabular-nums text-yellow-300">
                {hud?.coins ?? 0}
              </div>
            </div>
            <div className="col-span-3 flex items-center gap-2 pt-1">
              <Zap className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-transform duration-150 origin-left"
                  style={{
                    transform: `scaleX(${Math.max(0, Math.min(1, (hud?.energy ?? 100) / 100))})`,
                  }}
                />
              </div>
              <span className="w-9 text-right font-display text-xs font-bold tabular-nums text-white">
                {hud?.energy ?? 100}%
              </span>
            </div>
          </div>
        </div>

        {/* Center Game Controls / State Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 py-2">
          {!isPlaying && !isPaused && (
            <button
              type="button"
              onClick={() => sendAction(isGameOver ? 'restart' : 'play', 22)}
              className="flex h-12 min-w-[170px] items-center justify-center gap-2 rounded-2xl border-2 border-amber-100 bg-gradient-to-b from-amber-300 to-amber-500 px-5 font-display text-lg font-bold text-slate-950 shadow-lg active:scale-95"
            >
              {isGameOver ? <RotateCcw className="h-5 w-5" /> : <Play className="h-5 w-5 fill-slate-950" />}
              <span>{isGameOver ? 'Jogar de Novo' : 'PLAY na TV'}</span>
            </button>
          )}

          {isPlaying && (
            <button
              type="button"
              onClick={() => sendAction('pause', 16)}
              className="flex h-11 items-center gap-1.5 rounded-2xl border border-white/25 bg-slate-900/80 px-4 font-display text-sm font-bold text-white active:scale-95"
            >
              <Pause className="h-4 w-4" />
              <span>Pausar TV</span>
            </button>
          )}

          {isPaused && (
            <>
              <button
                type="button"
                onClick={() => sendAction('resume', 18)}
                className="flex h-11 items-center gap-1.5 rounded-2xl bg-emerald-400 px-4 font-display text-sm font-bold text-slate-950 active:scale-95"
              >
                <Play className="h-4 w-4 fill-slate-950" />
                <span>Continuar</span>
              </button>
              <button
                type="button"
                onClick={() => sendAction('restart', 18)}
                className="flex h-11 items-center gap-1.5 rounded-2xl bg-amber-400 px-4 font-display text-sm font-bold text-slate-950 active:scale-95"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reiniciar</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => sendAction('menu', 14)}
            className="flex h-11 items-center gap-1.5 rounded-2xl border border-white/20 bg-white/10 px-4 font-display text-sm font-bold text-white active:scale-95"
          >
            <Home className="h-4 w-4" />
            <span>Menu</span>
          </button>
        </div>

        {/* Bottom Tactile Gamepad (D-Pad + Giant Action Button) */}
        <div className="flex flex-col gap-4 pb-2">
          {/* Vertical extra buttons for underwater bonus stage */}
          {isBonus && (
            <div className="flex justify-center gap-3">
              <button
                type="button"
                aria-label="Nadar para cima"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDir('up', true);
                }}
                onPointerUp={() => setDir('up', false)}
                onPointerCancel={() => setDir('up', false)}
                className="flex h-14 w-24 items-center justify-center rounded-2xl border border-cyan-300/50 bg-cyan-500/25 text-cyan-100 active:scale-95 active:bg-cyan-400/45"
              >
                <ChevronUp className="h-8 w-8" />
              </button>
              <button
                type="button"
                aria-label="Nadar para baixo"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDir('down', true);
                }}
                onPointerUp={() => setDir('down', false)}
                onPointerCancel={() => setDir('down', false)}
                className="flex h-14 w-24 items-center justify-center rounded-2xl border border-cyan-300/50 bg-cyan-500/25 text-cyan-100 active:scale-95 active:bg-cyan-400/45"
              >
                <ChevronDown className="h-8 w-8" />
              </button>
            </div>
          )}

          <div className="flex items-center justify-between gap-4">
            {/* Left / Right D-Pad */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Esquerda"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDir('left', true);
                }}
                onPointerUp={() => setDir('left', false)}
                onPointerCancel={() => setDir('left', false)}
                className="flex h-20 w-20 items-center justify-center rounded-3xl border-2 border-white/35 bg-slate-900/80 text-white shadow-xl active:scale-95 active:border-amber-300 active:bg-amber-400/25"
              >
                <ChevronLeft className="h-11 w-11" />
              </button>
              <button
                type="button"
                aria-label="Direita"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDir('right', true);
                }}
                onPointerUp={() => setDir('right', false)}
                onPointerCancel={() => setDir('right', false)}
                className="flex h-20 w-20 items-center justify-center rounded-3xl border-2 border-white/35 bg-slate-900/80 text-white shadow-xl active:scale-95 active:border-amber-300 active:bg-amber-400/25"
              >
                <ChevronRight className="h-11 w-11" />
              </button>
            </div>

            {/* Giant Voar / Bolha Button */}
            <button
              type="button"
              aria-label={isBonus ? 'Soltar bolha' : 'Voar'}
              onPointerDown={() => {
                if (!isPlaying && !isPaused) sendAction(isGameOver ? 'restart' : 'play', 20);
                else sendAction('flap', 16);
              }}
              className={`flex h-28 w-28 flex-col items-center justify-center gap-1 rounded-full border-4 font-display text-sm font-extrabold text-slate-950 shadow-2xl transition-transform active:scale-95 ${
                isBonus
                  ? 'border-cyan-100 bg-gradient-to-b from-cyan-300 to-sky-500'
                  : 'border-amber-100 bg-gradient-to-b from-amber-300 to-amber-500'
              }`}
            >
              {isBonus ? (
                <>
                  <Droplets className="h-8 w-8" />
                  <span>BOLHA</span>
                </>
              ) : (
                <>
                  <Feather className="h-8 w-8" />
                  <span>VOAR</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
