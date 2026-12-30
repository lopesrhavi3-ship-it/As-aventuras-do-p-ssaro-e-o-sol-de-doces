import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Gamepad2,
  Home,
  Play,
  QrCode,
  RotateCcw,
  Smartphone,
  Tv,
  Wifi,
  X,
} from 'lucide-react';
import { GameHud } from './GameHud';
import { ZupixBadge } from './ZupixBadge';
import { gameAudio } from '../game/audio';
import { SkyBirdEngine } from '../game/engine';
import { GamepadManager } from '../game/gamepad';
import { loadSaveData, persistSaveData } from '../game/storage';
import { TvMirrorClient, TvMirrorSnapshot } from '../game/tvMirrorClient';
import { TvCommandPayload } from '../game/tvMirrorTypes';
import { getLevelConfig, HudSnapshot, SaveData } from '../game/types';

interface TvReceiverViewProps {
  code: string;
  onExit: () => void;
}

function makeInitialHud(save: SaveData): HudSnapshot {
  return {
    mode: 'TITLE',
    previousModeBeforeOverlay: 'TITLE',
    score: 0,
    runCoins: 0,
    totalCoins: save.coins,
    energy: 100,
    level: 1,
    levelName: getLevelConfig(1).name,
    levelZone: getLevelConfig(1).zoneLabel,
    levelProgress: 0,
    altitude: 0,
    highScore: save.highScore,
    highestLevel: save.highestLevel,
    powerUps: { shield: 0, superJump: 0, superSpeed: 0 },
    fps: 60,
    endless: false,
    newRecord: false,
    defeatReason: null,
    levelUpBanner: null,
    powerUpBanner: null,
    starsCollected: 0,
    starsGoal: 7,
    bonusStage: {
      active: false,
      phase: 'none',
      monstersLeft: 0,
      monstersTotal: 0,
      timer: 0,
      lives: 10,
      maxLives: 10,
      brokenStars: 0,
      mapsCollected: 0,
      robotsUnlocked: 0,
      isHiding: false,
      onVine: false,
      checkpointReached: 0,
      stageProgress: 0,
      stageLabel: '',
      puzzle: null,
    },
    achievementToast: null,
  };
}

export function TvReceiverView({ code, onExit }: TvReceiverViewProps) {
  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const [hud, setHud] = useState<HudSnapshot>(() => makeInitialHud(loadSaveData()));
  const [tvSnap, setTvSnap] = useState<TvMirrorSnapshot>({
    connected: false,
    session: null,
    error: null,
  });
  const [showQr, setShowQr] = useState<boolean>(true);
  const [padInfo, setPadInfo] = useState<{ connected: boolean; label: string }>({
    connected: false,
    label: '',
  });

  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SkyBirdEngine | null>(null);
  const tvClientRef = useRef<TvMirrorClient | null>(null);
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const hudModeRef = useRef<string>('TITLE');
  const saveRef = useRef<SaveData>(save);
  const lastHudSyncRef = useRef<number>(0);

  hudModeRef.current = hud.mode;
  saveRef.current = save;

  const controllerUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}${window.location.pathname}?controle=${code}`;
  }, [code]);

  useEffect(() => {
    if (!showQr || !qrCanvasRef.current || !controllerUrl) return;
    void QRCode.toCanvas(qrCanvasRef.current, controllerUrl, {
      width: 148,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    });
  }, [showQr, controllerUrl]);

  const executeCommand = useCallback((cmd: TvCommandPayload) => {
    const engine = engineRef.current;
    if (!engine) return;
    const mode = hudModeRef.current;

    if (cmd.action === 'move') {
      engine.setMoveVector(cmd.moveX ?? 0, cmd.moveY ?? 0);
    } else if (cmd.action === 'flap') {
      gameAudio.unlock();
      if (mode === 'TITLE' || mode === 'GAME_OVER') {
        setShowQr(false);
        engine.startNewGame(1);
      } else if (mode === 'PAUSED') {
        engine.closeOverlay();
      } else {
        engine.triggerFlap();
      }
    } else if (cmd.action === 'play' || cmd.action === 'restart') {
      gameAudio.unlock();
      setShowQr(false);
      engine.startNewGame(1);
    } else if (cmd.action === 'pause') {
      if (mode === 'PLAYING') engine.openOverlay('PAUSED');
      else if (mode === 'PAUSED') engine.closeOverlay();
    } else if (cmd.action === 'resume') {
      if (mode === 'PAUSED' || mode === 'WARDROBE' || mode === 'OPTIONS') {
        engine.closeOverlay();
      }
    } else if (cmd.action === 'menu') {
      engine.returnToTitle();
    }
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const initialSave = loadSaveData();
    const engine = new SkyBirdEngine(
      container,
      initialSave,
      (snapshot) => {
        setHud(snapshot);
        const now = Date.now();
        if (now - lastHudSyncRef.current >= 120 || snapshot.mode !== hudModeRef.current) {
          lastHudSyncRef.current = now;
          tvClientRef.current?.syncHud({
            mode: snapshot.mode,
            score: snapshot.score,
            highScore: snapshot.highScore,
            level: snapshot.level,
            levelName: snapshot.levelName,
            energy: snapshot.energy,
            coins: snapshot.totalCoins,
            bonusActive: snapshot.bonusStage.active,
            monstersLeft: snapshot.bonusStage.monstersLeft,
            monstersTotal: snapshot.bonusStage.monstersTotal,
            equippedBird: saveRef.current.equippedBird,
            equippedOutfit: saveRef.current.equippedOutfit,
            newRecord: snapshot.newRecord,
          });
        }
      },
      (nextSave) => {
        setSave(nextSave);
        persistSaveData(nextSave);
      }
    );
    engineRef.current = engine;
    engine.start();

    const client = new TvMirrorClient('tv', code, {
      onSnapshot: (snap) => {
        setTvSnap(snap);
        if ((snap.session?.controllersCount ?? 0) > 0 && hudModeRef.current === 'PLAYING') {
          setShowQr(false);
        }
      },
      onCommand: (cmd) => executeCommand(cmd),
    });
    tvClientRef.current = client;
    client.connect();

    const gamepad = new GamepadManager({
      onStatusChange: (connected, label) => setPadInfo({ connected, label }),
      onMove: (moveX, moveY) => executeCommand({ action: 'move', moveX, moveY, source: 'gamepad' }),
      onFlap: () => executeCommand({ action: 'flap', source: 'gamepad' }),
      onPlay: () => executeCommand({ action: 'play', source: 'gamepad' }),
      onPause: () => executeCommand({ action: 'pause', source: 'gamepad' }),
      onBack: () => executeCommand({ action: 'resume', source: 'gamepad' }),
    });

    return () => {
      gamepad.destroy();
      client.destroy();
      tvClientRef.current = null;
      engine.destroy();
      engineRef.current = null;
    };
  }, [code, executeCommand]);

  const controllersCount = tvSnap.session?.controllersCount ?? 0;

  return (
    <div className="relative flex h-[100dvh] w-screen items-center justify-center overflow-hidden bg-gradient-to-b from-[#041838] via-[#072a5e] to-[#041226] select-none text-white">
      {/* Side pairing info on wide TV screens */}
      <div className="pointer-events-auto hidden lg:flex fixed left-6 top-6 z-30 flex-col gap-3 max-w-[240px]">
        <div className="rounded-3xl border border-cyan-300/40 bg-slate-950/75 p-4 shadow-2xl">
          <div className="flex items-center gap-2 font-display text-base font-bold text-cyan-300">
            <Tv className="h-5 w-5" />
            <span>Modo TV · Wi-Fi</span>
          </div>
          <div className="mt-2 font-mono text-3xl font-extrabold tracking-[0.2em] text-amber-300">
            {code}
          </div>
          <div className="mt-2.5 space-y-1.5 text-xs font-bold">
            <div className="flex items-center gap-1.5 text-emerald-300">
              <Wifi className="h-3.5 w-3.5" />
              <span>{tvSnap.connected ? 'TV online no Wi-Fi' : 'Conectando...'}</span>
            </div>
            <div className="flex items-center gap-1.5 text-sky-200">
              <Smartphone className="h-3.5 w-3.5" />
              <span>{controllersCount} celular(es) conectado(s)</span>
            </div>
            <div className="flex items-center gap-1.5 text-amber-200">
              <Gamepad2 className="h-3.5 w-3.5" />
              <span>{padInfo.connected ? padInfo.label : 'Controle console pronto'}</span>
            </div>
          </div>

          {showQr && (
            <div className="mt-3 flex flex-col items-center rounded-2xl bg-white p-2.5 text-center">
              <canvas ref={qrCanvasRef} className="h-[140px] w-[140px]" />
              <span className="mt-1 text-[10px] font-extrabold text-slate-900">
                Escaneie p/ controlar pelo celular
              </span>
            </div>
          )}

          <div className="mt-3 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setShowQr((v) => !v)}
              className="flex h-9 items-center justify-center gap-1.5 rounded-xl bg-white/10 font-display text-xs font-bold text-white hover:bg-white/20"
            >
              <QrCode className="h-3.5 w-3.5" />
              <span>{showQr ? 'Ocultar QR' : 'Mostrar QR'}</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="flex h-9 items-center justify-center gap-1.5 rounded-xl bg-rose-500/25 font-display text-xs font-bold text-rose-200 hover:bg-rose-500/40"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Sair do Modo TV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Compact Top Pairing Bar on smaller screens */}
      <div className="pointer-events-auto lg:hidden fixed left-2 right-2 top-2 z-30 flex items-center justify-between gap-2 rounded-2xl border border-cyan-300/35 bg-slate-950/75 px-3 py-1.5 shadow-lg">
        <div className="flex items-center gap-2 text-xs font-bold">
          <Tv className="h-4 w-4 text-cyan-300" />
          <span className="font-mono text-amber-300">{code}</span>
          <span className="text-sky-200">· {controllersCount} cel</span>
          {padInfo.connected && <Gamepad2 className="h-4 w-4 text-emerald-300" />}
        </div>
        <button
          type="button"
          onClick={onExit}
          aria-label="Sair do Modo TV"
          className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15 text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Center Vertical 9:16 Portrait Live Game Canvas (Smart TV & PC Gamer Windows) */}
      <div className="relative h-[100dvh] w-full max-w-[min(100vw,56.25dvh)] overflow-hidden bg-[#0b1530] shadow-[0_0_80px_rgba(0,0,0,0.85)] sm:border-x sm:border-white/25">
        <div ref={mountRef} className="absolute inset-0 h-full w-full touch-none" />

        {hud.mode === 'TITLE' && (
          <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-5">
            <div className="flex items-start justify-between">
              <ZupixBadge />
              <div className="rounded-xl border border-cyan-300/45 bg-slate-950/70 px-3 py-1 font-mono text-xs font-bold text-amber-300">
                TV {code}
              </div>
            </div>

            <div className="flex flex-col items-center text-center gap-4">
              <div>
                <h1 className="font-display text-2xl font-extrabold leading-tight text-amber-300 drop-shadow-[0_4px_12px_rgba(0,0,0,0.65)]">
                  As Aventuras do Pássaro e o Céu de Doces
                </h1>
                <p className="mt-1 text-sm font-bold text-sky-100 drop-shadow">
                  Aperte <strong>PLAY no celular</strong> ou <strong>A / Start no controle</strong>!
                </p>
              </div>
              <button
                type="button"
                onClick={() => executeCommand({ action: 'play', source: 'tv' })}
                className="pointer-events-auto flex h-13 w-full max-w-[230px] items-center justify-center gap-2 rounded-2xl border-2 border-amber-100 bg-gradient-to-b from-amber-300 to-amber-500 font-display text-xl font-bold text-slate-950 shadow-xl active:scale-95"
              >
                <Play className="h-6 w-6 fill-slate-950" />
                <span>PLAY</span>
              </button>
            </div>

            <div className="text-center text-xs font-bold text-sky-100/90 drop-shadow">
              Celulares: {controllersCount} · Controle: {padInfo.connected ? padInfo.label : 'Aguardando'}
            </div>
          </div>
        )}

        {hud.mode === 'PLAYING' && (
          <GameHud
            hud={hud}
            showFps={save.settings.showFps}
            onPause={() => engineRef.current?.openOverlay('PAUSED')}
            onOpenWardrobe={() => engineRef.current?.openOverlay('WARDROBE')}
            onMoveStart={(dir) => engineRef.current?.setMoveInput(dir)}
            onMoveEnd={() => engineRef.current?.setMoveInput(0)}
            onFlap={() => engineRef.current?.triggerFlap()}
          />
        )}

        {hud.mode === 'PAUSED' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4">
            <div className="animate-pop-in w-full max-w-xs rounded-3xl border border-white/25 bg-[#0f1d3a] p-6 text-center shadow-2xl">
              <h2 className="font-display text-2xl font-bold">Pausado na TV</h2>
              <p className="mt-1 text-sm text-sky-200 tabular-nums">
                Nível {hud.level} · {hud.score} pts
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => executeCommand({ action: 'resume', source: 'tv' })}
                  className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-amber-400 font-display text-sm font-bold text-slate-950"
                >
                  <Play className="h-4 w-4 fill-slate-950" />
                  <span>Continuar</span>
                </button>
                <button
                  type="button"
                  onClick={() => executeCommand({ action: 'menu', source: 'tv' })}
                  className="flex h-10 items-center justify-center gap-2 rounded-2xl bg-white/10 font-display text-sm font-bold text-white"
                >
                  <Home className="h-4 w-4" />
                  <span>Menu Inicial</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {hud.mode === 'GAME_OVER' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/70 p-4">
            <div className="animate-pop-in w-full max-w-xs rounded-3xl border border-sky-300/35 bg-[#0c1c38] p-6 text-center shadow-2xl">
              <h2 className="font-display text-3xl font-bold text-white">Game Over</h2>
              <p className="mt-2 font-display text-xl font-bold text-amber-300 tabular-nums">
                {hud.score} pontos · Nível {hud.level}
              </p>
              <div className="mt-5 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => executeCommand({ action: 'restart', source: 'tv' })}
                  className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-amber-400 font-display text-base font-bold text-slate-950"
                >
                  <RotateCcw className="h-5 w-5" />
                  <span>Jogar Novamente</span>
                </button>
                <button
                  type="button"
                  onClick={() => executeCommand({ action: 'menu', source: 'tv' })}
                  className="flex h-10 items-center justify-center gap-2 rounded-2xl bg-white/10 font-display text-sm font-bold text-white"
                >
                  <Home className="h-4 w-4" />
                  <span>Menu Inicial</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
