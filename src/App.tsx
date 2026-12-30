import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Coins,
  Flame,
  Gamepad2,
  Heart,
  Home,
  MessageCircle,
  Mic,
  MicOff,
  MoreHorizontal,
  PhoneOff,
  Play,
  RotateCcw,
  Shirt,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Sun,
  Trees,
  Trophy,
  Tv,
  Users,
  Waves,
  X,
} from 'lucide-react';
import { ChatModal } from './components/ChatModal';
import { GameHud } from './components/GameHud';
import { LeaderboardModal } from './components/LeaderboardModal';
import { MultiplayerModal } from './components/MultiplayerModal';
import { OptionsModal } from './components/OptionsModal';
import { PhoneControllerView } from './components/PhoneControllerView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SupportModal } from './components/SupportModal';
import { TvMirrorModal } from './components/TvMirrorModal';
import { TvReceiverView } from './components/TvReceiverView';
import { WardrobeModal } from './components/WardrobeModal';
import { ZupixBadge } from './components/ZupixBadge';
import { gameAudio } from './game/audio';
import { ChatSnapshot, GameChatClient } from './game/chatClient';
import { CHAT_GLOBAL_CHANNEL } from './game/chatTypes';
import { SkyBirdEngine } from './game/engine';
import { GamepadManager } from './game/gamepad';
import { normalizeTvCode } from './game/tvMirrorTypes';
import { getSavedPlayerName, submitLeaderboardScore } from './game/leaderboard';
import { MpLobbyState, MultiplayerClient } from './game/multiplayerClient';
import { normalizeRoomCode } from './game/mpTypes';
import { loadSaveData, persistSaveData } from './game/storage';
import { GameSettings, getLevelConfig, HudSnapshot, SaveData } from './game/types';
import { GameVoiceClient, VoiceStateSnapshot } from './game/voiceClient';

function lockPortraitOrientation(): void {
  try {
    const orientation = window.screen?.orientation as
      | (ScreenOrientation & { lock?: (mode: string) => Promise<void> })
      | undefined;
    void orientation?.lock?.('portrait')?.catch(() => {
      // Ignored on browsers that do not permit orientation lock outside fullscreen (e.g. iOS Safari)
    });
  } catch {
    // Ignore unsupported Screen Orientation API
  }
}

function makeInitialLobby(): MpLobbyState {
  return {
    connected: false,
    roomCode: '',
    slot: null,
    status: 'waiting',
    players: [],
    error: null,
  };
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

export default function App() {
  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const [hud, setHud] = useState<HudSnapshot>(() => makeInitialHud(loadSaveData()));
  const [selectedStartLevel, setSelectedStartLevel] = useState<number>(1);
  const [showSupport, setShowSupport] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    const hash = window.location.hash.toLowerCase();
    return (
      params.has('valeu') ||
      params.has('apoiar') ||
      hash === '#valeu' ||
      hash === '#apoiar'
    );
  });

  const [initialJoinCode] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    const sala = params.get('sala') || params.get('room') || params.get('codigo') || '';
    return normalizeRoomCode(sala);
  });
  const [showMpModal, setShowMpModal] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return Boolean(params.get('sala') || params.get('room') || params.get('codigo'));
  });
  const [mpLobby, setMpLobby] = useState<MpLobbyState>(() => makeInitialLobby());
  const [mpHud, setMpHud] = useState<HudSnapshot>(() => ({
    ...makeInitialHud(loadSaveData()),
    mode: 'PLAYING',
  }));
  const [mpOverlay, setMpOverlay] = useState<'NONE' | 'MENU' | 'WARDROBE' | 'OPTIONS'>('NONE');
  const [mpLeftBanner, setMpLeftBanner] = useState<boolean>(false);
  const [showLeaderboard, setShowLeaderboard] = useState<boolean>(false);
  const [showIslandsModal, setShowIslandsModal] = useState<boolean>(false);
  const [showTvModal, setShowTvModal] = useState<boolean>(false);
  const [tvReceiverCode, setTvReceiverCode] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    return normalizeTvCode(params.get('tv') || '');
  });
  const [phoneControllerCode, setPhoneControllerCode] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    return normalizeTvCode(params.get('controle') || params.get('controller') || '');
  });
  const [padInfo, setPadInfo] = useState<{ connected: boolean; label: string }>({
    connected: false,
    label: '',
  });
  const [rankName, setRankName] = useState<string>(() => getSavedPlayerName());
  const [rankSaving, setRankSaving] = useState<boolean>(false);
  const [rankFeedback, setRankFeedback] = useState<string | null>(null);
  const [showChat, setShowChat] = useState<boolean>(false);
  const [chatChannel, setChatChannel] = useState<string>(CHAT_GLOBAL_CHANNEL);
  const [chatUnread, setChatUnread] = useState<number>(0);
  const [chatSnap, setChatSnap] = useState<ChatSnapshot>({
    connected: false,
    messages: [],
    online: 0,
    error: null,
  });
  const [voiceSnap, setVoiceSnap] = useState<VoiceStateSnapshot>({
    inCall: false,
    connecting: false,
    muted: false,
    channel: CHAT_GLOBAL_CHANNEL,
    peers: [],
    speakingPeerIds: [],
    localSpeaking: false,
    error: null,
  });

  const mpActive =
    Boolean(mpLobby.roomCode) &&
    (mpLobby.status === 'playing' || mpLobby.status === 'gameover');
  const mpSessionOpen = showMpModal || mpActive;

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SkyBirdEngine | null>(null);
  const mpCanvasRef = useRef<HTMLDivElement | null>(null);
  const mpClientRef = useRef<MultiplayerClient | null>(null);
  const mpWasPlayingRef = useRef<boolean>(false);
  const chatClientRef = useRef<GameChatClient | null>(null);
  const voiceClientRef = useRef<GameVoiceClient | null>(null);
  const showChatRef = useRef<boolean>(false);

  useEffect(() => {
    showChatRef.current = showChat;
    if (showChat) setChatUnread(0);
  }, [showChat]);

  useEffect(() => {
    lockPortraitOrientation();
  }, []);

  const hudModeRef = useRef<string>(hud.mode);
  hudModeRef.current = hud.mode;

  // Global console controller (Xbox, PlayStation, Switch, USB/Bluetooth) in normal mode
  useEffect(() => {
    if (tvReceiverCode || phoneControllerCode) return;
    const manager = new GamepadManager({
      onStatusChange: (connected, label) => setPadInfo({ connected, label }),
      onMove: (mx, my) => {
        if (!mpActive) {
          engineRef.current?.setMoveVector(mx, my);
        } else {
          const dir: -1 | 0 | 1 = mx < -0.3 ? -1 : mx > 0.3 ? 1 : 0;
          mpClientRef.current?.setMoveInput(dir);
        }
      },
      onFlap: () => {
        if (!mpActive) {
          const mode = hudModeRef.current;
          if (mode === 'PLAYING') engineRef.current?.triggerFlap();
          else if (mode === 'TITLE' || mode === 'GAME_OVER') engineRef.current?.startNewGame(1);
          else if (mode === 'PAUSED') engineRef.current?.closeOverlay();
        } else {
          mpClientRef.current?.triggerFlap();
        }
      },
      onPause: () => {
        if (mpActive) {
          setMpOverlay((cur) => (cur === 'MENU' ? 'NONE' : 'MENU'));
          return;
        }
        const mode = hudModeRef.current;
        if (mode === 'PLAYING') engineRef.current?.openOverlay('PAUSED');
        else if (mode === 'PAUSED') engineRef.current?.closeOverlay();
      },
      onBack: () => {
        if (mpActive) {
          setMpOverlay('NONE');
          return;
        }
        const mode = hudModeRef.current;
        if (mode === 'PAUSED' || mode === 'WARDROBE' || mode === 'OPTIONS') {
          engineRef.current?.closeOverlay();
        }
      },
    });
    return () => manager.destroy();
  }, [tvReceiverCode, phoneControllerCode, mpActive]);

  useEffect(() => {
    const initial = loadSaveData();
    const initialName = getSavedPlayerName() || 'Jogador';
    const client = new GameChatClient(
      {
        channel: CHAT_GLOBAL_CHANNEL,
        senderName: initialName,
        skinId: initial.equippedBird,
        outfitId: initial.equippedOutfit,
      },
      (snap) => setChatSnap(snap),
      () => {
        if (!showChatRef.current) {
          setChatUnread((c) => Math.min(99, c + 1));
        }
      }
    );
    const voiceClient = new GameVoiceClient(
      {
        name: initialName,
        skinId: initial.equippedBird,
        outfitId: initial.equippedOutfit,
      },
      (snap) => setVoiceSnap(snap)
    );
    chatClientRef.current = client;
    voiceClientRef.current = voiceClient;
    client.connect();
    return () => {
      voiceClient.destroy();
      voiceClientRef.current = null;
      client.destroy();
      chatClientRef.current = null;
    };
  }, []);

  useEffect(() => {
    chatClientRef.current?.updateProfile(
      rankName || 'Jogador',
      save.equippedBird,
      save.equippedOutfit
    );
    voiceClientRef.current?.updateProfile(
      rankName || 'Jogador',
      save.equippedBird,
      save.equippedOutfit
    );
  }, [rankName, save.equippedBird, save.equippedOutfit]);

  useEffect(() => {
    if (!mpLobby.roomCode && chatChannel.startsWith('mp:')) {
      setChatChannel(CHAT_GLOBAL_CHANNEL);
      chatClientRef.current?.switchChannel(CHAT_GLOBAL_CHANNEL);
    }
  }, [mpLobby.roomCode, chatChannel]);

  const updateAndPersistSave = useCallback((next: SaveData) => {
    setSave(next);
    persistSaveData(next);
  }, []);

  // Mount isolated single-player simulation engine when not in an active multiplayer match
  useEffect(() => {
    if (mpActive) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const initialSave = loadSaveData();
    const engine = new SkyBirdEngine(
      canvas,
      initialSave,
      (snapshot) => setHud(snapshot),
      (nextSave) => updateAndPersistSave(nextSave)
    );
    engineRef.current = engine;
    engine.start();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [mpActive, updateAndPersistSave]);

  // Mount dedicated multiplayer WebSocket client whenever lobby or match is open
  useEffect(() => {
    if (!mpSessionOpen) return;
    const canvas = mpCanvasRef.current;
    if (!canvas) return;
    const initialSave = loadSaveData();
    const client = new MultiplayerClient(
      canvas,
      initialSave,
      (nextLobby) => {
        setMpLobby(nextLobby);
        if (nextLobby.status === 'playing') {
          mpWasPlayingRef.current = true;
          setShowMpModal(false);
          setMpOverlay('NONE');
          setMpLeftBanner(false);
        } else if (nextLobby.status === 'waiting' && mpWasPlayingRef.current) {
          mpWasPlayingRef.current = false;
          setMpLeftBanner(true);
          setMpOverlay('NONE');
          setShowMpModal(true);
        }
      },
      (snapshot) => setMpHud(snapshot),
      (nextSave) => updateAndPersistSave(nextSave)
    );
    mpClientRef.current = client;
    client.startRenderLoop();

    return () => {
      client.stop();
      mpClientRef.current = null;
      mpWasPlayingRef.current = false;
    };
  }, [mpSessionOpen, updateAndPersistSave]);

  const handleCloseMpSession = useCallback(() => {
    gameAudio.click();
    mpWasPlayingRef.current = false;
    mpClientRef.current?.stop();
    mpClientRef.current = null;
    setMpLobby(makeInitialLobby());
    setMpOverlay('NONE');
    setShowMpModal(false);
    setMpLeftBanner(false);
  }, []);

  const handleSettingsChange = useCallback(
    (nextSettings: GameSettings) => {
      setSave((prev) => {
        const next: SaveData = { ...prev, settings: nextSettings };
        persistSaveData(next);
        return next;
      });
      engineRef.current?.updateSettings(nextSettings);
      mpClientRef.current?.updateSettings(nextSettings);
    },
    []
  );

  const handleSelectBird = useCallback(
    (id: string) => {
      gameAudio.click();
      const next: SaveData = { ...save, equippedBird: id };
      updateAndPersistSave(next);
      engineRef.current?.syncSave(next);
      mpClientRef.current?.syncSave(next);
    },
    [save, updateAndPersistSave]
  );

  const handleBuyBird = useCallback(
    (id: string, cost: number) => {
      if (save.coins < cost || save.unlockedBirds.includes(id)) return;
      gameAudio.powerUp();
      const next: SaveData = {
        ...save,
        coins: save.coins - cost,
        unlockedBirds: [...save.unlockedBirds, id],
        equippedBird: id,
      };
      updateAndPersistSave(next);
      engineRef.current?.syncSave(next);
      mpClientRef.current?.syncSave(next);
    },
    [save, updateAndPersistSave]
  );

  const handleSelectOutfit = useCallback(
    (id: string) => {
      gameAudio.click();
      const next: SaveData = { ...save, equippedOutfit: id };
      updateAndPersistSave(next);
      engineRef.current?.syncSave(next);
      mpClientRef.current?.syncSave(next);
    },
    [save, updateAndPersistSave]
  );

  const handleBuyOutfit = useCallback(
    (id: string, cost: number) => {
      if (save.coins < cost || save.unlockedOutfits.includes(id)) return;
      gameAudio.powerUp();
      const next: SaveData = {
        ...save,
        coins: save.coins - cost,
        unlockedOutfits: [...save.unlockedOutfits, id],
        equippedOutfit: id,
      };
      updateAndPersistSave(next);
      engineRef.current?.syncSave(next);
      mpClientRef.current?.syncSave(next);
    },
    [save, updateAndPersistSave]
  );

  const handleQuickSaveScore = useCallback(
    async (score: number, level: number, mode: 'solo' | 'duo') => {
      const clean = rankName.trim();
      if (!clean || score <= 0) {
        setRankFeedback('Digite seu nome para salvar.');
        return;
      }
      setRankSaving(true);
      setRankFeedback(null);
      try {
        const res = await submitLeaderboardScore({
          name: clean,
          score,
          level,
          skinId: save.equippedBird,
          outfitId: save.equippedOutfit,
          mode,
        });
        setRankFeedback(
          res.rank
            ? `Salvo em ${res.rank}º lugar no Ranking Top 7!`
            : 'Enviado! Continue subindo para entrar no Top 7.'
        );
      } catch (err) {
        setRankFeedback(err instanceof Error ? err.message : 'Erro ao salvar recorde.');
      } finally {
        setRankSaving(false);
      }
    },
    [rankName, save.equippedBird, save.equippedOutfit]
  );

  const startLevelChoice = Math.min(selectedStartLevel, save.highestLevel);

  // Keep selector snappy even if player climbs past Level 100
  const startLevelOptions = Array.from(
    new Set(
      [1, 6, 11, 14, 17, 21, save.highestLevel]
        .filter((lvl) => lvl <= save.highestLevel)
        .sort((a, b) => a - b)
    )
  );

  const exitSpecialTvModes = useCallback(() => {
    setTvReceiverCode('');
    setPhoneControllerCode('');
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('tv');
      url.searchParams.delete('controle');
      url.searchParams.delete('controller');
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    } catch {
      // Ignore history API restrictions
    }
  }, []);

  if (tvReceiverCode) {
    return <TvReceiverView code={tvReceiverCode} onExit={exitSpecialTvModes} />;
  }

  if (phoneControllerCode) {
    return <PhoneControllerView code={phoneControllerCode} onExit={exitSpecialTvModes} />;
  }

  return (
    <div className="flex h-[100dvh] w-screen items-center justify-center overflow-hidden bg-gradient-to-b from-[#06285a] via-[#0d4d8f] to-[#082f49] select-none">
      {/* Vertical 9:16 Portrait Game Shell (Celular, TV & PC Gamer Windows) */}
      <div className="relative h-[100dvh] w-full max-w-[min(100vw,56.25dvh)] overflow-hidden bg-[#0b1530] shadow-[0_0_80px_rgba(0,0,0,0.75)] sm:border-x sm:border-white/25">
        {/* Isolated Full-Viewport Live 3D Single-Player Mount */}
        {!mpActive && (
          <div ref={canvasRef} className="absolute inset-0 h-full w-full touch-none" />
        )}

        {/* Dedicated Full-Viewport 3D Multiplayer Mount */}
        {mpSessionOpen && (
          <div
            ref={mpCanvasRef}
            className={`absolute inset-0 h-full w-full touch-none ${
              mpActive ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
          />
        )}

        {/* TITLE SCREEN */}
        {!mpActive && hud.mode === 'TITLE' && (
          <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-4 sm:p-5">
          {/* Top row: Zupix Games profile badge + Record + Coins + '...' Wardrobe Button */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-col items-start gap-1.5">
              <ZupixBadge />
              {(save.highScore > 0 || save.highestLevel > 1) && (
                <div className="pl-1 text-xs font-bold text-white drop-shadow-[0_1px_3px_rgba(15,23,42,0.85)] tabular-nums sm:text-sm">
                  {save.highScore > 0 && (
                    <span>Recorde: {save.highScore}</span>
                  )}
                  {save.highestLevel > 1 && (
                    <span className={save.highScore > 0 ? 'ml-2 opacity-90' : ''}>
                      · Nível {save.highestLevel}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 rounded-2xl border border-white/40 bg-slate-950/55 px-3.5 py-2 font-display text-sm font-bold text-yellow-200 shadow-md tabular-nums">
                <Coins className="h-4 w-4 text-yellow-300" />
                <span>{save.coins}</span>
              </div>
              <button
                type="button"
                onClick={() => engineRef.current?.openOverlay('WARDROBE')}
                aria-label="Abrir guarda-roupa e pássaros"
                title="Roupas e Pássaros"
                className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-white/40 bg-slate-950/55 text-white shadow-md transition-transform active:scale-95 hover:bg-slate-950/75"
              >
                <MoreHorizontal className="h-6 w-6" />
              </button>
            </div>
          </div>

          {/* Center Title Lockup + PLAY + Opções */}
          <div className="flex min-h-0 flex-col items-center justify-center text-center -mt-4 sm:-mt-8">
            {/* Bespoke inline SVG Title Lockup */}
            <svg
              viewBox="0 0 460 156"
              className="animate-float-slow w-[92%] max-w-[360px] h-auto drop-shadow-[0_8px_16px_rgba(12,74,110,0.45)]"
              role="img"
              aria-label="As Aventuras do Pássaro e o Céu de Doces"
            >
              <defs>
                <linearGradient id="titleGold" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#FFFBEB" />
                  <stop offset="52%" stopColor="#FDE047" />
                  <stop offset="100%" stopColor="#F59E0B" />
                </linearGradient>
                <linearGradient id="titleSky" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="100%" stopColor="#BAE6FD" />
                </linearGradient>
              </defs>
              {/* Soft fluffy cloud crest */}
              <g fill="#FFFFFF" opacity="0.92">
                <circle cx="172" cy="24" r="14" />
                <circle cx="194" cy="18" r="18" />
                <circle cx="226" cy="15" r="21" />
                <circle cx="256" cy="18" r="17" />
                <circle cx="280" cy="24" r="13" />
              </g>
              {/* Small candy accents flanking cloud */}
              <circle cx="138" cy="28" r="8" fill="#F472B6" stroke="#FFFFFF" strokeWidth="2.5" />
              <circle cx="138" cy="28" r="2.5" fill="#FFFBEB" />
              <circle cx="316" cy="28" r="8" fill="#34D399" stroke="#FFFFFF" strokeWidth="2.5" />
              <circle cx="316" cy="28" r="2.2" fill="#FFFFFF" opacity="0.7" />
              <text
                x="230"
                y="62"
                textAnchor="middle"
                fontFamily="Fredoka, system-ui, sans-serif"
                fontWeight="700"
                fontSize="26"
                stroke="#0F2942"
                strokeWidth="7"
                strokeLinejoin="round"
                paintOrder="stroke"
                fill="url(#titleGold)"
              >
                As Aventuras do Pássaro
              </text>
              <text
                x="230"
                y="98"
                textAnchor="middle"
                fontFamily="Fredoka, system-ui, sans-serif"
                fontWeight="700"
                fontSize="36"
                stroke="#0F2942"
                strokeWidth="8"
                strokeLinejoin="round"
                paintOrder="stroke"
                fill="url(#titleSky)"
              >
                e o Céu de
              </text>
              <text
                x="230"
                y="142"
                textAnchor="middle"
                fontFamily="Fredoka, system-ui, sans-serif"
                fontWeight="700"
                fontSize="50"
                stroke="#0F2942"
                strokeWidth="10"
                strokeLinejoin="round"
                paintOrder="stroke"
                fill="url(#titleGold)"
              >
                Doces
              </text>
            </svg>

            {/* Primary CTA Buttons */}
            <div className="pointer-events-auto mt-2 flex w-full max-w-[260px] flex-col gap-1.5">
              <button
                type="button"
                onClick={() => {
                  lockPortraitOrientation();
                  engineRef.current?.startNewGame(startLevelChoice);
                }}
                className="flex h-12 w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-amber-100 bg-gradient-to-b from-amber-300 to-amber-500 font-display text-2xl font-bold tracking-wide text-slate-950 shadow-[0_5px_0_#b45309,0_12px_20px_rgba(15,23,42,0.3)] transition-transform active:translate-y-1 active:shadow-[0_2px_0_#b45309] hover:brightness-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/80"
              >
                <Play className="h-6 w-6 fill-slate-950" />
                <span>PLAY</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  lockPortraitOrientation();
                  gameAudio.unlock();
                  gameAudio.click();
                  setShowIslandsModal(true);
                }}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-emerald-100/80 bg-gradient-to-b from-emerald-400 to-amber-500 font-display text-base font-bold text-slate-950 shadow-[0_4px_0_#065f46,0_10px_18px_rgba(15,23,42,0.3)] transition-transform active:translate-y-0.5 hover:brightness-105"
              >
                <Trees className="h-5 w-5 text-emerald-950" />
                <span>Ilhas Gigantes 3D</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  lockPortraitOrientation();
                  gameAudio.unlock();
                  gameAudio.click();
                  setMpLeftBanner(false);
                  setShowMpModal(true);
                }}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-sky-200/55 bg-gradient-to-b from-sky-400 to-indigo-500 font-display text-base font-bold text-white shadow-[0_4px_0_#312e81,0_10px_18px_rgba(15,23,42,0.3)] transition-transform active:translate-y-0.5 hover:brightness-105"
              >
                <Users className="h-5 w-5" />
                <span>Multiplayer (Corda)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.unlock();
                  gameAudio.click();
                  setShowLeaderboard(true);
                }}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-2xl border border-amber-200/60 bg-slate-950/75 font-display text-sm font-bold text-amber-300 shadow-lg transition-transform active:scale-97 hover:bg-slate-950/90"
              >
                <Trophy className="h-4 w-4 text-amber-300" />
                <span>Ranking Top 7</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.unlock();
                  gameAudio.click();
                  setShowChat(true);
                }}
                className="relative flex h-10 w-full items-center justify-center gap-2 rounded-2xl border border-emerald-200/60 bg-emerald-600/85 font-display text-sm font-bold text-white shadow-lg transition-transform active:scale-97 hover:bg-emerald-500"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Bate-Papo (Amigos)</span>
                {chatUnread > 0 && (
                  <span className="absolute right-2.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-amber-400 px-1.5 font-display text-[11px] font-bold text-slate-950 tabular-nums">
                    {chatUnread}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.unlock();
                  gameAudio.click();
                  setShowTvModal(true);
                }}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-2xl border border-cyan-200/60 bg-cyan-500/85 font-display text-sm font-bold text-slate-950 shadow-lg transition-transform active:scale-97 hover:bg-cyan-400"
              >
                <Tv className="h-4 w-4" />
                <span>Espelhar na TV (Wi-Fi)</span>
                {padInfo.connected && <Gamepad2 className="h-4 w-4 text-emerald-950" />}
              </button>

              <button
                type="button"
                onClick={() => engineRef.current?.openOverlay('OPTIONS')}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-2xl border border-white/45 bg-slate-950/60 font-display text-sm font-bold text-white shadow-lg transition-transform active:scale-97 hover:bg-slate-950/75"
              >
                <SlidersHorizontal className="h-4 w-4 text-sky-300" />
                <span>Opções</span>
              </button>

              <PWAInstallButton />

              <button
                type="button"
                onClick={() => {
                  gameAudio.click();
                  setShowSupport(true);
                }}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-2xl border border-rose-200/45 bg-rose-500/85 font-display text-sm font-bold text-white shadow-md transition-transform active:scale-97 hover:bg-rose-400"
              >
                <Heart className="h-4 w-4 fill-white" />
                <span>Valeu Demais</span>
              </button>

              {/* Unlocked Level Selector */}
              {save.highestLevel > 1 && (
                <div className="mt-1 flex items-center justify-center gap-2 text-xs font-bold text-white drop-shadow-[0_1px_2px_rgba(15,23,42,0.85)]">
                  <span>Começar no:</span>
                  <select
                    aria-label="Escolher nível inicial"
                    value={startLevelChoice}
                    onChange={(e) => setSelectedStartLevel(Number(e.target.value))}
                    className="rounded-lg border border-white/35 bg-slate-950/70 px-2 py-1 font-display text-xs font-bold text-amber-300 outline-none"
                  >
                    {startLevelOptions.map((lvl) => (
                      <option key={lvl} value={lvl} className="bg-slate-900 text-white">
                        Nível {lvl} · {getLevelConfig(lvl).zoneLabel}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Single flat control-hint line */}
          <div className="text-center text-xs font-bold text-white drop-shadow-[0_1px_3px_rgba(15,23,42,0.85)] sm:text-sm">
            Arraste ou use ← → · Espaço para voar · Esc pausa
          </div>
        </div>
      )}

      {/* ACTIVE SINGLE-PLAYER GAMEPLAY HUD */}
      {!mpActive && hud.mode === 'PLAYING' && (
        <GameHud
          hud={hud}
          showFps={save.settings.showFps}
          onPause={() => engineRef.current?.openOverlay('PAUSED')}
          onOpenWardrobe={() => engineRef.current?.openOverlay('WARDROBE')}
          onMoveStart={(dir) => engineRef.current?.setMoveInput(dir)}
          onMoveEnd={() => engineRef.current?.setMoveInput(0)}
          onFlap={() => engineRef.current?.triggerFlap()}
          onPuzzleDigit={(d) => engineRef.current?.submitPuzzleDigit(d)}
          onPuzzleClose={() => engineRef.current?.closePuzzle()}
          onToggleTwoPlayer={() => engineRef.current?.toggleTwoPlayerCoop()}
          onCelsiusSend={(t) => engineRef.current?.sendCelsiusMessage(t)}
          onCelsiusClose={() => engineRef.current?.closeCelsiusChat()}
        />
      )}

      {/* ACTIVE MULTIPLAYER GAMEPLAY HUD */}
      {mpActive && mpLobby.status === 'playing' && (
        <>
          <div className="pointer-events-none absolute left-3 top-[68px] z-20 rounded-xl border border-amber-300/40 bg-slate-950/60 px-2.5 py-1 font-mono text-[11px] font-bold tracking-wider text-amber-300 shadow-md">
            SALA {mpLobby.roomCode} · P{(mpLobby.slot ?? 0) + 1}
          </div>
          <GameHud
            hud={mpHud}
            showFps={false}
            onPause={() => setMpOverlay('MENU')}
            onOpenWardrobe={() => setMpOverlay('WARDROBE')}
            onMoveStart={(dir) => mpClientRef.current?.setMoveInput(dir)}
            onMoveEnd={() => mpClientRef.current?.setMoveInput(0)}
            onFlap={() => mpClientRef.current?.triggerFlap()}
          />
        </>
      )}

      {/* Floating Chat Button during active solo or multiplayer gameplay */}
      {((!mpActive && hud.mode === 'PLAYING') || (mpActive && mpLobby.status === 'playing')) && !showChat && (
        <button
          type="button"
          onClick={() => {
            gameAudio.unlock();
            gameAudio.click();
            if (mpActive && mpLobby.roomCode) {
              const roomCh = `mp:${mpLobby.roomCode}`;
              setChatChannel(roomCh);
              chatClientRef.current?.switchChannel(roomCh);
            }
            setShowChat(true);
          }}
          aria-label="Abrir bate-papo"
          title="Bate-Papo com amigos"
          className="absolute right-3 top-[104px] z-30 flex h-10 w-10 items-center justify-center rounded-2xl border border-emerald-200/60 bg-emerald-600/85 text-white shadow-lg transition-transform active:scale-95 hover:bg-emerald-500"
        >
          <MessageCircle className="h-5 w-5" />
          {chatUnread > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-400 px-1 font-display text-[10px] font-bold text-slate-950 tabular-nums">
              {chatUnread}
            </span>
          )}
        </button>
      )}

      {/* Floating mini Voice Call pill when call stays active outside ChatModal */}
      {voiceSnap.inCall && !showChat && (
        <div className="absolute left-3 top-[104px] z-30 flex items-center gap-1.5 rounded-2xl border border-emerald-300/60 bg-slate-950/85 px-2.5 py-1.5 text-white shadow-lg">
          <span
            className={`h-2 w-2 rounded-full ${
              voiceSnap.localSpeaking || voiceSnap.speakingPeerIds.length > 0
                ? 'bg-emerald-400 animate-pulse'
                : 'bg-emerald-500/70'
            }`}
          />
          <span className="font-display text-[11px] font-bold tabular-nums text-emerald-200">
            Voz ({voiceSnap.peers.length + 1})
          </span>
          <button
            type="button"
            onClick={() => voiceClientRef.current?.toggleMute()}
            aria-label={voiceSnap.muted ? 'Ativar microfone' : 'Mutar microfone'}
            className={`flex h-6 w-6 items-center justify-center rounded-lg ${
              voiceSnap.muted ? 'bg-amber-400 text-slate-950' : 'bg-white/15 text-emerald-200'
            }`}
          >
            {voiceSnap.muted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => voiceClientRef.current?.leaveCall()}
            aria-label="Desligar chamada"
            className="flex h-6 w-6 items-center justify-center rounded-lg bg-rose-500 text-white"
          >
            <PhoneOff className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* MULTIPLAYER IN-GAME MENU */}
      {mpActive && mpLobby.status === 'playing' && mpOverlay === 'MENU' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="animate-pop-in w-full max-w-xs rounded-3xl border border-amber-300/35 bg-[#0f1d3a] p-6 text-center text-white shadow-2xl">
            <h2 className="font-display text-2xl font-bold">Sala {mpLobby.roomCode}</h2>
            <p className="mt-1 text-xs text-sky-200">
              Partida online em andamento · Nível {mpHud.level} · {mpHud.score} pts
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setMpOverlay('NONE')}
                className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-amber-400 font-display text-base font-bold text-slate-950 transition-transform active:scale-97 hover:bg-amber-300"
              >
                <Play className="h-5 w-5 fill-slate-950" />
                <span>Voltar ao Jogo</span>
              </button>
              <button
                type="button"
                onClick={() => setMpOverlay('WARDROBE')}
                className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-white/12 font-display text-sm font-bold text-white transition-colors hover:bg-white/20"
              >
                <Shirt className="h-4 w-4 text-pink-300" />
                <span>Roupas e Pássaros</span>
              </button>
              <button
                type="button"
                onClick={() => setMpOverlay('OPTIONS')}
                className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-white/12 font-display text-sm font-bold text-white transition-colors hover:bg-white/20"
              >
                <SlidersHorizontal className="h-4 w-4 text-sky-300" />
                <span>Opções</span>
              </button>
              <button
                type="button"
                onClick={handleCloseMpSession}
                className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-red-500/25 font-display text-sm font-bold text-red-200 transition-colors hover:bg-red-500/35"
              >
                <Home className="h-4 w-4" />
                <span>Sair da Sala</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MULTIPLAYER GAME OVER MODAL */}
      {mpActive && mpLobby.status === 'gameover' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4">
          <div className="animate-pop-in w-full max-w-sm rounded-3xl border border-amber-300/40 bg-[#0c1c38] p-6 text-center text-white shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-500/25 text-sky-300">
              <Waves className="h-8 w-8" />
            </div>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-wide text-white">
              A Corda Puxou!
            </h2>
            <p className="mt-1 text-sm text-sky-200">
              Um pássaro caiu no mar e puxou o outro junto! Sala{' '}
              <span className="font-mono font-bold text-amber-300">{mpLobby.roomCode}</span>
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2.5 text-left">
              <div className="rounded-2xl bg-slate-900/70 p-3">
                <div className="text-[11px] font-bold text-slate-300">Pontos da dupla</div>
                <div className="font-display text-xl font-bold text-white tabular-nums">
                  {mpHud.score}
                </div>
              </div>
              <div className="rounded-2xl bg-slate-900/70 p-3">
                <div className="text-[11px] font-bold text-slate-300">Recorde</div>
                <div className="flex items-center gap-1 font-display text-xl font-bold text-amber-300 tabular-nums">
                  <Trophy className="h-4 w-4" />
                  <span>{save.highScore}</span>
                </div>
              </div>
              <div className="rounded-2xl bg-slate-900/70 p-3">
                <div className="text-[11px] font-bold text-slate-300">Nível alcançado</div>
                <div className="font-display text-lg font-bold text-sky-200 tabular-nums">
                  Nível {mpHud.level}
                </div>
              </div>
              <div className="rounded-2xl bg-slate-900/70 p-3">
                <div className="text-[11px] font-bold text-slate-300">Moedas ganhas</div>
                <div className="flex items-center gap-1 font-display text-lg font-bold text-yellow-300 tabular-nums">
                  <Coins className="h-4 w-4" />
                  <span>+{mpHud.runCoins}</span>
                </div>
              </div>
            </div>

            {mpHud.score > 0 && (
              <div className="mt-4 rounded-2xl border border-amber-300/30 bg-slate-950/55 p-2.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={18}
                    value={rankName}
                    onChange={(e) => setRankName(e.target.value)}
                    placeholder="Nome da dupla..."
                    className="min-w-0 flex-1 rounded-xl border border-white/25 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white placeholder-slate-400 outline-none focus:border-amber-300"
                  />
                  <button
                    type="button"
                    disabled={rankSaving}
                    onClick={() => void handleQuickSaveScore(mpHud.score, mpHud.level, 'duo')}
                    className="shrink-0 rounded-xl bg-amber-400 px-3 py-1.5 font-display text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-60"
                  >
                    {rankSaving ? '...' : 'Salvar'}
                  </button>
                </div>
                {rankFeedback && (
                  <p className="mt-1 text-[11px] font-bold text-emerald-300">{rankFeedback}</p>
                )}
              </div>
            )}

            <div className="mt-4 flex flex-col gap-2.5">
              <button
                type="button"
                disabled={mpLobby.players.length < 2}
                onClick={() => {
                  setRankFeedback(null);
                  mpClientRef.current?.startMatch();
                }}
                className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-emerald-400 font-display text-base font-bold text-slate-950 transition-transform active:scale-97 hover:bg-emerald-300 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-300"
              >
                <RotateCcw className="h-5 w-5" />
                <span>
                  {mpLobby.players.length === 2
                    ? 'Jogar Novamente Juntos'
                    : 'Aguardando 2º pássaro...'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.click();
                  setShowLeaderboard(true);
                }}
                className="flex h-11 items-center justify-center gap-2 rounded-2xl border border-amber-300/40 bg-amber-500/20 font-display text-sm font-bold text-amber-200 transition-colors hover:bg-amber-500/30"
              >
                <Trophy className="h-4 w-4 text-amber-300" />
                <span>Ver Ranking Top 7</span>
              </button>
              <button
                type="button"
                onClick={handleCloseMpSession}
                className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-slate-800/80 font-display text-sm font-bold text-slate-200 transition-colors hover:bg-slate-700"
              >
                <Home className="h-4 w-4" />
                <span>Voltar ao Menu</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PAUSE MODAL */}
      {!mpActive && hud.mode === 'PAUSED' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="animate-pop-in w-full max-w-xs rounded-3xl border border-white/25 bg-[#0f1d3a] p-6 text-center text-white shadow-2xl">
            <h2 className="font-display text-2xl font-bold">Jogo Pausado</h2>
            <p className="mt-1 text-sm text-sky-200 tabular-nums">
              Nível {hud.level} · {hud.score} pontos
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.closeOverlay()}
                className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-amber-400 font-display text-base font-bold text-slate-950 transition-transform active:scale-97 hover:bg-amber-300"
              >
                <Play className="h-5 w-5 fill-slate-950" />
                <span>Continuar</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.openOverlay('WARDROBE')}
                className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-white/12 font-display text-sm font-bold text-white transition-colors hover:bg-white/20"
              >
                <Shirt className="h-4 w-4 text-pink-300" />
                <span>Roupas e Pássaros</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.openOverlay('OPTIONS')}
                className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-white/12 font-display text-sm font-bold text-white transition-colors hover:bg-white/20"
              >
                <SlidersHorizontal className="h-4 w-4 text-sky-300" />
                <span>Opções</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.click();
                  setShowSupport(true);
                }}
                className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-rose-500/25 font-display text-sm font-bold text-rose-200 transition-colors hover:bg-rose-500/35"
              >
                <Heart className="h-4 w-4 fill-rose-300 text-rose-300" />
                <span>Valeu Demais</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.returnToTitle()}
                className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-slate-800/80 font-display text-sm font-bold text-slate-200 transition-colors hover:bg-slate-700"
              >
                <Home className="h-4 w-4" />
                <span>Menu Inicial</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER MODAL (Falling into the Ocean) */}
      {!mpActive && hud.mode === 'GAME_OVER' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4">
          <div className="animate-pop-in w-full max-w-sm rounded-3xl border border-sky-300/35 bg-[#0c1c38] p-6 text-center text-white shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-500/25 text-sky-300">
              <Waves className="h-8 w-8" />
            </div>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-wide text-white">
              Game Over
            </h2>
            <p className="mt-1 text-sm text-sky-200">
              Você caiu no mar! Tente apoiar nas nuvens e comer doces para subir mais alto.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2.5 text-left">
              <div className="rounded-2xl bg-slate-900/70 p-3">
                <div className="text-[11px] font-bold text-slate-300">Pontos</div>
                <div className="font-display text-xl font-bold text-white tabular-nums">
                  {hud.score}
                </div>
              </div>
              <div className="rounded-2xl bg-slate-900/70 p-3">
                <div className="text-[11px] font-bold text-slate-300">Recorde</div>
                <div className="flex items-center gap-1 font-display text-xl font-bold text-amber-300 tabular-nums">
                  <Trophy className="h-4 w-4" />
                  <span>{hud.highScore}</span>
                </div>
              </div>
              <div className="rounded-2xl bg-slate-900/70 p-3">
                <div className="text-[11px] font-bold text-slate-300">Nível alcançado</div>
                <div className="font-display text-lg font-bold text-sky-200 tabular-nums">
                  Nível {hud.level}
                </div>
              </div>
              <div className="rounded-2xl bg-slate-900/70 p-3">
                <div className="text-[11px] font-bold text-slate-300">Moedas ganhas</div>
                <div className="flex items-center gap-1 font-display text-lg font-bold text-yellow-300 tabular-nums">
                  <Coins className="h-4 w-4" />
                  <span>+{hud.runCoins}</span>
                </div>
              </div>
            </div>

            {hud.newRecord && (
              <div className="mt-3 font-display text-sm font-bold text-amber-300">
                Novo recorde alcançado!
              </div>
            )}

            {hud.score > 0 && (
              <div className="mt-3 rounded-2xl border border-amber-300/30 bg-slate-950/55 p-2.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={18}
                    value={rankName}
                    onChange={(e) => setRankName(e.target.value)}
                    placeholder="Seu nome no Ranking Top 7..."
                    className="min-w-0 flex-1 rounded-xl border border-white/25 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white placeholder-slate-400 outline-none focus:border-amber-300"
                  />
                  <button
                    type="button"
                    disabled={rankSaving}
                    onClick={() => void handleQuickSaveScore(hud.score, hud.level, 'solo')}
                    className="shrink-0 rounded-xl bg-amber-400 px-3 py-1.5 font-display text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-60"
                  >
                    {rankSaving ? '...' : 'Salvar'}
                  </button>
                </div>
                {rankFeedback && (
                  <p className="mt-1 text-[11px] font-bold text-emerald-300">{rankFeedback}</p>
                )}
              </div>
            )}

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setRankFeedback(null);
                  engineRef.current?.startNewGame(1);
                }}
                className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-amber-400 font-display text-base font-bold text-slate-950 transition-transform active:scale-97 hover:bg-amber-300"
              >
                <RotateCcw className="h-5 w-5" />
                <span>Jogar Novamente</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.click();
                  setShowLeaderboard(true);
                }}
                className="flex h-10 items-center justify-center gap-2 rounded-2xl border border-amber-300/40 bg-amber-500/20 font-display text-sm font-bold text-amber-200 transition-colors hover:bg-amber-500/30"
              >
                <Trophy className="h-4 w-4 text-amber-300" />
                <span>Ver Ranking Top 7</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.openOverlay('WARDROBE')}
                className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-white/12 font-display text-sm font-bold text-white transition-colors hover:bg-white/20"
              >
                <Shirt className="h-4 w-4 text-pink-300" />
                <span>Roupas e Pássaros ({save.coins} moedas)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.click();
                  setShowSupport(true);
                }}
                className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-rose-500/25 font-display text-sm font-bold text-rose-200 transition-colors hover:bg-rose-500/35"
              >
                <Heart className="h-4 w-4 fill-rose-300 text-rose-300" />
                <span>Valeu Demais</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.returnToTitle()}
                className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-slate-800/80 font-display text-sm font-bold text-slate-200 transition-colors hover:bg-slate-700"
              >
                <Home className="h-4 w-4" />
                <span>Menu Inicial</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WARDROBE & BIRDS MODAL */}
      {((!mpActive && hud.mode === 'WARDROBE') || (mpActive && mpOverlay === 'WARDROBE')) && (
        <WardrobeModal
          save={save}
          onSelectBird={handleSelectBird}
          onBuyBird={handleBuyBird}
          onSelectOutfit={handleSelectOutfit}
          onBuyOutfit={handleBuyOutfit}
          onClose={() => {
            if (mpActive) setMpOverlay('NONE');
            else engineRef.current?.closeOverlay();
          }}
        />
      )}

      {/* OPTIONS MODAL */}
      {((!mpActive && hud.mode === 'OPTIONS') || (mpActive && mpOverlay === 'OPTIONS')) && (
        <OptionsModal
          settings={save.settings}
          onChange={handleSettingsChange}
          onClose={() => {
            if (mpActive) setMpOverlay('NONE');
            else engineRef.current?.closeOverlay();
          }}
        />
      )}

      {/* MULTIPLAYER LOBBY MODAL */}
      {showMpModal && (
        <MultiplayerModal
          save={save}
          lobby={
            mpLeftBanner && !mpLobby.error
              ? { ...mpLobby, error: 'O outro pássaro saiu da sala. Aguardando alguém entrar!' }
              : mpLobby
          }
          initialJoinCode={initialJoinCode}
          onCreateRoom={(code) => {
            setMpLeftBanner(false);
            mpClientRef.current?.createRoom(code);
          }}
          onJoinRoom={(code) => {
            setMpLeftBanner(false);
            mpClientRef.current?.joinRoom(code);
          }}
          onStartMatch={() => mpClientRef.current?.startMatch()}
          onClose={handleCloseMpSession}
        />
      )}

      {/* RANKING TOP 7 MODAL */}
      {showLeaderboard && (
        <LeaderboardModal
          save={save}
          onClose={() => {
            gameAudio.click();
            setShowLeaderboard(false);
          }}
        />
      )}

      {/* FRIENDS CHAT & VOICE CALL MODAL */}
      {showChat && (
        <ChatModal
          save={save}
          snapshot={chatSnap}
          voice={voiceSnap}
          senderId={chatClientRef.current?.getSenderId() || ''}
          playerName={rankName}
          activeChannel={chatChannel}
          mpRoomCode={mpLobby.roomCode}
          onNameChange={(name) => setRankName(name)}
          onSwitchChannel={(channel) => {
            setChatChannel(channel);
            chatClientRef.current?.switchChannel(channel, {
              senderName: rankName || 'Jogador',
              skinId: save.equippedBird,
              outfitId: save.equippedOutfit,
            });
          }}
          onSendMessage={(text) => chatClientRef.current?.sendMessage(text) ?? false}
          onJoinVoice={() => {
            gameAudio.unlock();
            void voiceClientRef.current?.joinCall(chatChannel);
          }}
          onToggleMute={() => voiceClientRef.current?.toggleMute()}
          onLeaveVoice={() => voiceClientRef.current?.leaveCall()}
          onClose={() => {
            gameAudio.click();
            setShowChat(false);
          }}
        />
      )}

      {/* WI-FI TV MIRROR & CONTROLLER MODAL */}
      {showTvModal && (
        <TvMirrorModal
          gamepadConnected={padInfo.connected}
          gamepadLabel={padInfo.label}
          onOpenTvMode={(code) => {
            setShowTvModal(false);
            setPhoneControllerCode('');
            setTvReceiverCode(code);
            try {
              const url = new URL(window.location.href);
              url.searchParams.set('tv', code);
              url.searchParams.delete('controle');
              window.history.replaceState({}, '', url.pathname + url.search + url.hash);
            } catch {
              // Ignore history API restrictions
            }
          }}
          onOpenControllerMode={(code) => {
            setShowTvModal(false);
            setTvReceiverCode('');
            setPhoneControllerCode(code);
            try {
              const url = new URL(window.location.href);
              url.searchParams.set('controle', code);
              url.searchParams.delete('tv');
              window.history.replaceState({}, '', url.pathname + url.search + url.hash);
            } catch {
              // Ignore history API restrictions
            }
          }}
          onClose={() => {
            gameAudio.click();
            setShowTvModal(false);
          }}
        />
      )}

      {/* GIANT 3D ISLANDS PICKER MODAL */}
      {showIslandsModal && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="animate-pop-in flex w-full max-w-sm flex-col rounded-3xl border-2 border-emerald-300/60 bg-[#0b1f2e] p-5 text-white shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-bold leading-tight text-emerald-300">
                  Ilhas Gigantes 3D
                </h2>
                <p className="mt-0.5 text-xs font-semibold text-sky-100/85">
                  Árvores enormes com cipós e todos os personagens — sem nuvens de doces!
                </p>
              </div>
              <button
                type="button"
                aria-label="Fechar ilhas gigantes"
                onClick={() => {
                  gameAudio.click();
                  setShowIslandsModal(false);
                }}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-2">
              {[
                {
                  id: 'dinoIsland' as const,
                  title: 'Dinossauros e Lilian',
                  sub: '2 T-Rexes, 3 dinos filhotes, árvores e cipós',
                  cls: 'border-emerald-300/60 from-emerald-500/25 to-lime-500/20 text-emerald-200',
                  icon: Trees,
                },
                {
                  id: 'snakeIsland' as const,
                  title: 'Cobras e Boitatá',
                  sub: 'Boitatás, cobras gigantes, T-Rex e cipós',
                  cls: 'border-amber-300/60 from-amber-500/25 to-orange-500/20 text-amber-200',
                  icon: Flame,
                },
                {
                  id: 'celsiusCavern' as const,
                  title: 'Caverna do Celsius',
                  sub: 'Raposa de fogo com 2 caudas e gansos',
                  cls: 'border-orange-300/60 from-orange-500/25 to-rose-500/20 text-orange-200',
                  icon: Flame,
                },
                {
                  id: 'alaskaStage' as const,
                  title: 'Alasca Gelado',
                  sub: 'Boneco de neve vivo, ursos e árvores 3D',
                  cls: 'border-cyan-300/60 from-cyan-500/25 to-sky-500/20 text-cyan-200',
                  icon: Snowflake,
                },
                {
                  id: 'witchSwamp' as const,
                  title: 'Pântano da Bruxa',
                  sub: 'Controle remoto, jacarés e portão escondido',
                  cls: 'border-purple-300/60 from-purple-500/25 to-fuchsia-500/20 text-purple-200',
                  icon: Sparkles,
                },
                {
                  id: 'desertStage' as const,
                  title: 'Deserto Dourado',
                  sub: 'Cactos, dinos, oásis e volta aos Dinossauros',
                  cls: 'border-yellow-300/60 from-yellow-500/25 to-amber-500/20 text-yellow-200',
                  icon: Sun,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      lockPortraitOrientation();
                      gameAudio.unlock();
                      gameAudio.click();
                      setShowIslandsModal(false);
                      engineRef.current?.startGiantIsland(item.id);
                    }}
                    className={`flex items-center gap-3 rounded-2xl border bg-gradient-to-r px-3 py-2.5 text-left transition-transform active:scale-97 hover:brightness-115 ${item.cls}`}
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-950/45">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 leading-tight">
                      <div className="font-display text-sm font-bold text-white truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] font-semibold text-white/80 truncate">
                        {item.sub}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* VALEU DEMAIS SUPPORT MODAL */}
      {showSupport && (
        <SupportModal
          onClose={() => {
            gameAudio.click();
            setShowSupport(false);
          }}
        />
      )}
      </div>
    </div>
  );
}
