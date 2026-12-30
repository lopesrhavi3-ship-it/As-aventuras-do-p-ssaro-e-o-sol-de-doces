import { useState } from 'react';
import {
  Bot,
  ChevronLeft,
  ChevronRight,
  Coins,
  Droplets,
  Feather,
  FileText,
  Flame,
  Heart,
  KeyRound,
  Lock,
  Map as MapIcon,
  MoreHorizontal,
  Pause,
  Send,
  Shield,
  Snowflake,
  Sparkles,
  Star,
  Trophy,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { HudSnapshot, POWERUP_META } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  showFps: boolean;
  onPause: () => void;
  onOpenWardrobe: () => void;
  onMoveStart: (dir: -1 | 1) => void;
  onMoveEnd: () => void;
  onFlap: () => void;
  onPuzzleDigit?: (digit: number) => void;
  onPuzzleClose?: () => void;
  onToggleTwoPlayer?: () => void;
  onCelsiusSend?: (text: string) => void;
  onCelsiusClose?: () => void;
}

export function GameHud({
  hud,
  showFps,
  onPause,
  onOpenWardrobe,
  onMoveStart,
  onMoveEnd,
  onFlap,
  onPuzzleDigit,
  onPuzzleClose,
  onToggleTwoPlayer,
  onCelsiusSend,
  onCelsiusClose,
}: GameHudProps) {
  const [celsiusDraft, setCelsiusDraft] = useState('');

  const isLowEnergy = hud.energy <= 28;
  const isMidEnergy = hud.energy > 28 && hud.energy <= 55;
  const energyColor = isLowEnergy
    ? '#EF4444'
    : isMidEnergy
      ? '#F59E0B'
      : '#22C55E';

  const bonus = hud.bonusStage;
  const isSwimming = bonus.phase === 'swimming';
  const isAdventurePhase =
    bonus.phase === 'starfishEscape' ||
    bonus.phase === 'dinoIsland' ||
    bonus.phase === 'snakeIsland' ||
    bonus.phase === 'celsiusCavern' ||
    bonus.phase === 'alaskaStage' ||
    bonus.phase === 'witchSwamp' ||
    bonus.phase === 'desertStage' ||
    bonus.phase === 'cloudAscent';

  const activePowerUps = [
    hud.powerUps.shield > 0
      ? { key: 'shield' as const, left: hud.powerUps.shield, icon: Shield, color: POWERUP_META.shield.color, label: 'Barreira' }
      : null,
    hud.powerUps.superJump > 0
      ? { key: 'superJump' as const, left: hud.powerUps.superJump, icon: Sparkles, color: POWERUP_META.superJump.color, label: 'Pulo Alto' }
      : null,
    hud.powerUps.superSpeed > 0
      ? { key: 'superSpeed' as const, left: hud.powerUps.superSpeed, icon: Zap, color: POWERUP_META.superSpeed.color, label: 'Turbo' }
      : null,
  ].filter(Boolean) as Array<{
    key: 'shield' | 'superJump' | 'superSpeed';
    left: number;
    icon: typeof Shield;
    color: string;
    label: string;
  }>;

  let bonusBannerText: { title: string; sub: string; accent: string } | null = null;
  if (bonus.phase === 'diving') {
    bonusBannerText = {
      title: 'Mergulho no Mar!',
      sub: 'Indo para a Fase Bônus 3D...',
      accent: '#38BDF8',
    };
  } else if (bonus.phase === 'splash') {
    bonusBannerText = {
      title: 'SPLASH!',
      sub: 'Impacto na água!',
      accent: '#67E8F9',
    };
  } else if (bonus.phase === 'gearing') {
    bonusBannerText = {
      title: 'Óculos e Respirador!',
      sub: 'Preparando para enfrentar os monstros...',
      accent: '#FACC15',
    };
  } else if (bonus.phase === 'swimming' && bonus.timer < 2.4) {
    bonusBannerText = {
      title: 'Derrote os Monstros Marinhos!',
      sub: 'Arraste para nadar e dispare bolhas!',
      accent: '#34D399',
    };
  } else if (bonus.phase === 'victory') {
    bonusBannerText = {
      title: 'Mares Limpos!',
      sub: '60/60 monstros derrotados! Agora fuja pelas estrelas!',
      accent: '#FDE047',
    };
  } else if (bonus.phase === 'starfishEscape' && bonus.timer < 3.2) {
    bonusBannerText = {
      title: 'Estrelas-do-Mar!',
      sub: 'Pule para cima e fuja da Lula Gigante e Filhote!',
      accent: '#FB7185',
    };
  } else if (bonus.phase === 'dinoIsland' && bonus.timer < 3.2) {
    bonusBannerText = {
      title: 'Ilha dos Dinossauros!',
      sub: 'Abra o cofre do robô, use cipós e esconda-se nas árvores!',
      accent: '#4ADE80',
    };
  } else if (bonus.phase === 'snakeIsland' && bonus.timer < 3.2) {
    bonusBannerText = {
      title: 'Ilha das Cobras e Boitatá!',
      sub: 'Cuidado com as cobras gigantes e as garras de lula!',
      accent: '#F59E0B',
    };
  } else if (bonus.phase === 'celsiusCavern' && bonus.timer < 3.4) {
    bonusBannerText = {
      title: 'Caverna dos Gansos!',
      sub: 'Encontre o amigo Celsius, a raposa de fogo com 2 caudas!',
      accent: '#FB923C',
    };
  } else if (bonus.phase === 'alaskaStage' && bonus.timer < 3.4) {
    bonusBannerText = {
      title: 'Alasca Gelado!',
      sub: 'Pegue 4 cubos de gelo para criar o Boneco de Neve Vivo!',
      accent: '#67E8F9',
    };
  } else if (bonus.phase === 'witchSwamp' && bonus.timer < 3.4) {
    bonusBannerText = {
      title: 'Pântano da Bruxa!',
      sub: 'Pegue o controle remoto e ache o portão escondido!',
      accent: '#C084FC',
    };
  } else if (bonus.phase === 'desertStage' && bonus.timer < 3.2) {
    bonusBannerText = {
      title: 'Deserto Dourado!',
      sub: 'Desvie dos cactos até o oásis para voltar aos Dinossauros!',
      accent: '#FACC15',
    };
  } else if (bonus.phase === 'cloudAscent' && bonus.timer < 2.8) {
    bonusBannerText = {
      title: 'Nuvens até o Espaço!',
      sub: 'Pule de nuvem em nuvem rumo às estrelas!',
      accent: '#38BDF8',
    };
  } else if (bonus.phase === 'ascending') {
    bonusBannerText = {
      title: 'Voltando ao Céu!',
      sub: 'Saindo do fundo do mar...',
      accent: '#38BDF8',
    };
  } else if (bonus.phase === 'drying') {
    bonusBannerText = {
      title: 'Bate, bate as asas!',
      sub: 'Sacudindo as gotinhas para se secar...',
      accent: '#C084FC',
    };
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-3.5">
      {/* Top Perimeter Row */}
      <div className="flex items-start justify-between gap-1.5 sm:gap-2">
        {/* Top-Left: Pause + Level / Bonus Progress + Stars */}
        <div className="flex min-w-0 flex-col items-start gap-1.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onPause}
              aria-label="Pausar jogo"
              className="pointer-events-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/35 bg-slate-950/65 text-white shadow-md transition-transform active:scale-95 hover:bg-slate-950/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              <Pause className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>

            <div className="min-w-0 rounded-2xl border border-white/30 bg-slate-950/65 px-2.5 py-1.5 text-white shadow-md">
              {bonus.active ? (
                isAdventurePhase ? (
                  <>
                    <div className="flex items-baseline gap-1.5 leading-none">
                      <span className="font-display text-xs font-bold tracking-wide text-amber-300 sm:text-sm whitespace-nowrap truncate max-w-[125px]">
                        {bonus.stageLabel || 'Aventura Bônus'}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5">
                      <div className="h-1.5 w-14 overflow-hidden rounded-full bg-white/20 sm:w-20">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-300 via-emerald-300 to-cyan-300 transition-transform duration-150 origin-left"
                          style={{ transform: `scaleX(${bonus.stageProgress})` }}
                        />
                      </div>
                      <span className="flex items-center gap-0.5 text-[10px] font-bold text-rose-300 tabular-nums whitespace-nowrap">
                        <Heart className="h-3 w-3 fill-rose-400 text-rose-400" />
                        {bonus.lives}/{bonus.maxLives}
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-baseline gap-1.5 leading-none">
                      <span className="font-display text-xs font-bold tracking-wide text-cyan-300 sm:text-sm whitespace-nowrap">
                        Fase Bônus
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5">
                      <div className="h-1.5 w-12 overflow-hidden rounded-full bg-white/20 sm:w-16">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-300 via-cyan-300 to-amber-300 transition-transform duration-150 origin-left"
                          style={{
                            transform: `scaleX(${
                              bonus.monstersTotal > 0
                                ? Math.max(0, 1 - bonus.monstersLeft / bonus.monstersTotal)
                                : 1
                            })`,
                          }}
                        />
                      </div>
                      <span className="text-[10px] font-bold text-amber-200 tabular-nums whitespace-nowrap">
                        {bonus.monstersLeft}/{bonus.monstersTotal}
                      </span>
                    </div>
                  </>
                )
              ) : (
                <>
                  <div className="flex items-baseline gap-1.5 leading-none">
                    <span className="font-display text-xs font-bold tracking-wide sm:text-sm tabular-nums whitespace-nowrap">
                      Nível {hud.level}
                    </span>
                    <span className="text-[10px] font-bold text-amber-200/90" aria-label="Níveis infinitos">
                      ∞
                    </span>
                    {showFps && (
                      <span className="text-[10px] font-bold text-sky-200 tabular-nums">
                        {hud.fps}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-1.5">
                    <div className="h-1.5 w-12 shrink-0 overflow-hidden rounded-full bg-white/20 sm:w-16">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-300 via-sky-300 to-emerald-300 transition-transform duration-150 origin-left"
                        style={{ transform: `scaleX(${hud.levelProgress})` }}
                      />
                    </div>
                    <span className="text-[10px] font-semibold text-white/90 truncate max-w-[74px] sm:max-w-[96px]">
                      {hud.levelName}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Adventure collectibles & status badges */}
          {isAdventurePhase && (
            <div className="flex flex-wrap items-center gap-1">
              <div className="flex items-center gap-1 rounded-xl border border-amber-300/45 bg-slate-950/65 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
                {bonus.brokenStars}
              </div>
              <div className="flex items-center gap-1 rounded-xl border border-emerald-300/45 bg-slate-950/65 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                <MapIcon className="h-3 w-3 text-emerald-300" />
                {bonus.mapsCollected}
              </div>
              <div className="flex items-center gap-1 rounded-xl border border-sky-300/45 bg-slate-950/65 px-2 py-0.5 text-[10px] font-bold text-sky-200">
                <Bot className="h-3 w-3 text-sky-300" />
                {bonus.robotsUnlocked}
              </div>
              {typeof bonus.cluePapersGoal === 'number' && bonus.cluePapersGoal > 0 && (
                <div className="flex items-center gap-1 rounded-xl border border-yellow-300/65 bg-amber-950/80 px-2 py-0.5 text-[10px] font-bold text-yellow-200">
                  <FileText className="h-3 w-3 text-yellow-300" />
                  Papéis {bonus.cluePapers ?? 0}/{bonus.cluePapersGoal}
                </div>
              )}
              {bonus.phase === 'celsiusCavern' && bonus.celsiusJoined && (
                <div className="flex items-center gap-1 rounded-xl border border-orange-300/65 bg-orange-950/80 px-2 py-0.5 text-[10px] font-bold text-orange-200">
                  <Flame className="h-3 w-3 text-orange-300" />
                  Celsius!
                </div>
              )}
              {bonus.phase === 'alaskaStage' && (
                <div className="flex items-center gap-1 rounded-xl border border-cyan-300/65 bg-cyan-950/80 px-2 py-0.5 text-[10px] font-bold text-cyan-200">
                  <Snowflake className="h-3 w-3 text-cyan-300" />
                  {bonus.snowmanBuilt
                    ? 'Boneco Vivo!'
                    : `Gelo ${bonus.iceCubes ?? 0}/${bonus.iceCubesGoal ?? 4}`}
                </div>
              )}
              {bonus.phase === 'witchSwamp' && (
                <div className="flex items-center gap-1 rounded-xl border border-purple-300/65 bg-purple-950/80 px-2 py-0.5 text-[10px] font-bold text-purple-200">
                  <KeyRound className="h-3 w-3 text-purple-300" />
                  {bonus.gateOpened
                    ? 'Portão Aberto!'
                    : bonus.hasWitchRemote
                      ? bonus.gateFound
                        ? 'Portão Achado!'
                        : 'Controle OK!'
                      : 'Ache o Controle'}
                </div>
              )}
              {onToggleTwoPlayer && (
                <button
                  type="button"
                  onClick={onToggleTwoPlayer}
                  className={`pointer-events-auto flex items-center gap-1 rounded-xl border px-2 py-0.5 text-[10px] font-bold transition-transform active:scale-95 ${
                    bonus.twoPlayerCoop
                      ? 'border-emerald-300 bg-emerald-500/85 text-slate-950'
                      : 'border-white/35 bg-slate-950/65 text-white hover:bg-slate-900'
                  }`}
                >
                  <Users className="h-3 w-3" />
                  {bonus.twoPlayerCoop ? '2P ON' : '2 Jogadores'}
                </button>
              )}
              {bonus.isHiding && (
                <div className="rounded-xl border border-lime-300/70 bg-lime-950/80 px-2 py-0.5 text-[10px] font-bold text-lime-200">
                  Escondido!
                </div>
              )}
              {bonus.onVine && (
                <div className="rounded-xl border border-amber-300/70 bg-amber-950/80 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                  No cipó!
                </div>
              )}
            </div>
          )}

          {/* Golden Stars Progress toward Underwater Bonus Stage (once per run) */}
          {!bonus.active && (
            <div className="flex items-center gap-1 rounded-xl border border-amber-300/45 bg-slate-950/65 px-2 py-0.5 text-white shadow">
              <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
              {hud.bonusUsed ? (
                <span className="font-display text-[10px] font-bold text-emerald-300">
                  Bônus concluído
                </span>
              ) : (
                <>
                  <span className="font-display text-[11px] font-bold text-amber-200 tabular-nums">
                    {hud.starsCollected}/{hud.starsGoal}
                  </span>
                  <span className="text-[10px] font-semibold text-sky-200/90">
                    Fase Bônus
                  </span>
                </>
              )}
            </div>
          )}

          {/* Active Superpowers */}
          {activePowerUps.length > 0 && (
            <div className="flex flex-col gap-1.5">
              {activePowerUps.map((p) => {
                const Icon = p.icon;
                const maxDur = POWERUP_META[p.key].duration;
                const pct = Math.max(0, Math.min(1, p.left / maxDur));
                return (
                  <div
                    key={p.key}
                    className="flex items-center gap-1.5 rounded-xl border border-white/30 bg-slate-950/68 px-2 py-1 text-white shadow"
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: p.color }} />
                    <span className="font-display text-[11px] font-semibold whitespace-nowrap">
                      {p.label}
                    </span>
                    <div className="h-1.5 w-10 overflow-hidden rounded-full bg-white/20">
                      <div
                        className="h-full rounded-full origin-left"
                        style={{ backgroundColor: p.color, transform: `scaleX(${pct})` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top-Right: Points + Coins + Energy Bar + '...' Wardrobe + Achievement Toast */}
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <div className="flex items-start gap-1.5">
            <div className="flex flex-col items-end gap-1 rounded-2xl border border-white/30 bg-slate-950/65 px-2.5 py-1.5 text-white shadow-md">
              <div className="flex items-center gap-2 leading-none">
                <div className="flex items-center gap-1" title="Pontos">
                  <Trophy className="h-3 w-3 text-amber-300" />
                  <span className="font-display text-xs font-bold sm:text-sm tabular-nums">
                    {hud.score}
                  </span>
                </div>
                <div className="h-3 w-px bg-white/25" aria-hidden="true" />
                <div className="flex items-center gap-1" title="Moedas">
                  <Coins className="h-3 w-3 text-yellow-300" />
                  <span className="font-display text-xs font-bold sm:text-sm tabular-nums text-yellow-200">
                    {hud.totalCoins}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <Zap
                  className={`h-3 w-3 shrink-0 ${isLowEnergy ? 'text-red-400' : 'text-emerald-300'}`}
                />
                <div
                  className={`h-2 w-14 overflow-hidden rounded-full border sm:w-20 ${
                    isLowEnergy ? 'border-red-300/90 bg-red-950/80' : 'border-white/30 bg-slate-900/75'
                  }`}
                >
                  <div
                    className="h-full rounded-full transition-transform duration-150 origin-left"
                    style={{
                      transform: `scaleX(${Math.max(0, Math.min(1, hud.energy / 100))})`,
                      backgroundColor: energyColor,
                    }}
                  />
                </div>
                <span
                  className={`w-7 text-right font-display text-[11px] font-bold tabular-nums ${
                    isLowEnergy ? 'text-red-300' : 'text-white/95'
                  }`}
                >
                  {hud.energy}%
                </span>
              </div>
              {isLowEnergy && !bonus.active && (
                <span className="text-[9px] font-extrabold tracking-wide text-red-300 leading-none">
                  Pegue doces!
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenWardrobe}
              aria-label="Abrir guarda-roupa e pássaros"
              title="Roupas e Pássaros"
              className="pointer-events-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/35 bg-slate-950/65 text-white shadow-md transition-transform active:scale-95 hover:bg-slate-950/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              <MoreHorizontal className="h-5 w-5" />
            </button>
          </div>

          {/* Corner Achievement Toast */}
          {hud.achievementToast && (
            <div
              key={`ach-${hud.achievementToast.key}`}
              className="animate-banner-drop flex items-center gap-2.5 rounded-2xl border-2 border-amber-300 bg-slate-950/90 px-3.5 py-2 text-left text-white shadow-[0_8px_24px_rgba(0,0,0,0.5)]"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
                <Trophy className="h-5 w-5" />
              </div>
              <div className="leading-tight">
                <div className="font-display text-xs font-bold text-amber-300">
                  {hud.achievementToast.title}
                </div>
                <div className="text-[11px] font-semibold text-white">
                  {hud.achievementToast.subtitle}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Center Brief Banners (Level Up / Super Power / Bonus Cutscene) */}
      <div className="pointer-events-none flex flex-col items-center gap-2 -mt-20">
        {bonusBannerText && (
          <div
            key={`bonus-${bonus.phase}`}
            className="animate-banner-drop rounded-2xl border-2 bg-slate-950/82 px-5 py-2.5 text-center text-white shadow-2xl"
            style={{ borderColor: bonusBannerText.accent }}
          >
            <div
              className="font-display text-xl font-bold leading-tight sm:text-2xl"
              style={{ color: bonusBannerText.accent }}
            >
              {bonusBannerText.title}
            </div>
            <div className="mt-0.5 text-xs font-semibold text-white/95">
              {bonusBannerText.sub}
            </div>
          </div>
        )}
        {!bonus.active && hud.levelUpBanner && (
          <div
            key={`lvl-${hud.levelUpBanner.key}`}
            className="animate-banner-drop rounded-2xl border border-amber-200/60 bg-slate-950/80 px-5 py-2.5 text-center text-white shadow-xl"
          >
            <div className="text-[11px] font-bold text-amber-300">
              {hud.levelUpBanner.zone}
            </div>
            <div className="font-display text-xl font-bold leading-tight">
              Nível {hud.levelUpBanner.level} · {hud.levelUpBanner.name}
            </div>
          </div>
        )}
        {!bonus.active && hud.powerUpBanner && (
          <div
            key={`pwr-${hud.powerUpBanner.key}`}
            className="animate-banner-drop rounded-2xl border border-white/40 bg-slate-950/78 px-4 py-1.5 text-center shadow-lg"
          >
            <span
              className="font-display text-base font-bold"
              style={{ color: hud.powerUpBanner.color }}
            >
              Superpoder: {hud.powerUpBanner.label}
            </span>
          </div>
        )}
      </div>

      {/* Bottom Compact Touch Controls */}
      <div className="flex items-end justify-between gap-4 pb-1">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            aria-label="Mover para esquerda"
            onPointerDown={(e) => {
              e.stopPropagation();
              onMoveStart(-1);
            }}
            onPointerUp={onMoveEnd}
            onPointerLeave={onMoveEnd}
            onPointerCancel={onMoveEnd}
            className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full border border-white/35 bg-slate-950/45 text-white shadow-md active:scale-95 active:bg-slate-950/70"
          >
            <ChevronLeft className="h-7 w-7" />
          </button>
          <button
            type="button"
            aria-label="Mover para direita"
            onPointerDown={(e) => {
              e.stopPropagation();
              onMoveStart(1);
            }}
            onPointerUp={onMoveEnd}
            onPointerLeave={onMoveEnd}
            onPointerCancel={onMoveEnd}
            className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full border border-white/35 bg-slate-950/45 text-white shadow-md active:scale-95 active:bg-slate-950/70"
          >
            <ChevronRight className="h-7 w-7" />
          </button>
        </div>

        <button
          type="button"
          aria-label={isSwimming ? 'Disparar bolha' : 'Bater asas'}
          onPointerDown={(e) => {
            e.stopPropagation();
            onFlap();
          }}
          className={`pointer-events-auto flex h-14 items-center gap-2 rounded-full border px-5 font-display text-sm font-bold text-slate-950 shadow-lg transition-transform active:scale-95 ${
            isSwimming
              ? 'border-cyan-200/80 bg-cyan-300 hover:bg-cyan-200'
              : 'border-amber-200/60 bg-amber-400/95 hover:bg-amber-300'
          }`}
        >
          {isSwimming ? (
            <>
              <Droplets className="h-5 w-5" />
              <span>Bolha</span>
            </>
          ) : (
            <>
              <Feather className="h-5 w-5" />
              <span>Voar</span>
            </>
          )}
        </button>
      </div>

      {/* Interactive Robot Safe Hard 4-Digit Clue-Paper Puzzle Modal */}
      {bonus.puzzle?.active && (
        <div className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4">
          <div className="w-full max-w-[320px] rounded-3xl border-2 border-amber-300 bg-slate-900 p-5 text-center text-white shadow-2xl">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-amber-300 font-display text-sm font-bold">
                <Lock className="h-4 w-4" />
                <span>Cofre: {bonus.puzzle.robotName}</span>
              </div>
              <button
                type="button"
                aria-label="Fechar cofre"
                onClick={onPuzzleClose}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-xl border border-yellow-300/50 bg-amber-950/70 px-2.5 py-1 text-[11px] font-bold text-yellow-200">
              <FileText className="h-3.5 w-3.5 text-yellow-300" />
              <span>
                Papéis achados: {bonus.puzzle.papersFound ?? 0}/{bonus.puzzle.papersTotal ?? bonus.puzzle.sequence.length}
              </span>
            </div>
            <p className="text-xs text-slate-200 mb-3">
              {(bonus.puzzle.papersFound ?? 0) < (bonus.puzzle.papersTotal ?? bonus.puzzle.sequence.length)
                ? 'Suba nos cipós e no alto das árvores para achar os papéis com os números (?)'
                : 'Todos os papéis achados! Digite o código secreto na ordem:'}
            </p>
            <div className="mb-4 flex items-center justify-center gap-2">
              {bonus.puzzle.sequence.map((num, idx) => {
                const done = idx < bonus.puzzle!.entered.length;
                const revealed = bonus.puzzle!.revealedMask?.[idx] ?? true;
                return (
                  <div
                    key={idx}
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl border-2 font-display text-lg font-bold ${
                      done
                        ? 'border-emerald-300 bg-emerald-500 text-slate-950'
                        : revealed
                          ? 'border-amber-300/80 bg-slate-800 text-amber-200'
                          : 'border-rose-400/70 bg-rose-950/60 text-rose-200'
                    }`}
                  >
                    {done || revealed ? num : '?'}
                  </div>
                );
              })}
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[1, 2, 3, 4].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onPuzzleDigit?.(d)}
                  className="flex h-13 items-center justify-center rounded-2xl border border-white/30 bg-sky-500 font-display text-2xl font-bold text-slate-950 shadow-lg active:scale-95 hover:bg-sky-400"
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      {/* Interactive Celsius the Fire Fox Text-Bubble Chat Modal */}
      {bonus.celsiusChat?.active && (
        <div className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="flex w-full max-w-[330px] flex-col gap-3 rounded-3xl border-2 border-orange-300 bg-slate-900 p-4 text-white shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-orange-500/25 text-orange-300">
                  <Flame className="h-5 w-5" />
                </div>
                <div className="leading-tight">
                  <div className="font-display text-sm font-bold text-orange-300">
                    Celsius (Raposa de Fogo)
                  </div>
                  <div className="text-[10px] font-semibold text-amber-200/90">
                    2 caudas que voam · Amigo do bem
                  </div>
                </div>
              </div>
              <button
                type="button"
                aria-label="Fechar conversa com Celsius"
                onClick={onCelsiusClose}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-40 space-y-2 overflow-y-auto rounded-2xl bg-slate-950/60 p-2.5 text-xs">
              {bonus.celsiusChat.messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.from === 'player' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3 py-1.5 font-semibold leading-snug ${
                      msg.from === 'player'
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-orange-400/20 border border-orange-300/40 text-orange-100'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {bonus.celsiusChat.quickReplies.map((reply) => (
                <button
                  key={reply}
                  type="button"
                  onClick={() => onCelsiusSend?.(reply)}
                  className="rounded-xl border border-amber-300/50 bg-amber-400/15 px-2.5 py-1 text-[11px] font-bold text-amber-100 hover:bg-amber-400/25 active:scale-95"
                >
                  {reply}
                </button>
              ))}
            </div>

            <form
              className="flex items-center gap-1.5"
              onSubmit={(e) => {
                e.preventDefault();
                const trimmed = celsiusDraft.trim();
                if (!trimmed) return;
                onCelsiusSend?.(trimmed);
                setCelsiusDraft('');
              }}
            >
              <input
                type="text"
                value={celsiusDraft}
                onChange={(e) => setCelsiusDraft(e.target.value)}
                placeholder="Escreva para o Celsius..."
                maxLength={80}
                className="min-w-0 flex-1 rounded-xl border border-white/25 bg-slate-800 px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-orange-300 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Enviar mensagem para Celsius"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-400 text-slate-950 active:scale-95 hover:bg-orange-300"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>

            <button
              type="button"
              onClick={onCelsiusClose}
              className="w-full rounded-2xl border border-orange-200 bg-gradient-to-r from-orange-400 to-amber-400 py-2 font-display text-sm font-bold text-slate-950 shadow-md active:scale-95"
            >
              Fechar e Espantar Gansos!
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
